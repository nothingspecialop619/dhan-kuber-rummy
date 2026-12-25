-- ============================================================================
-- DHAN KUBER RUMMY - Atomic Server-Side RPC Functions (SECURITY DEFINER)
-- Uses row-level locking (FOR UPDATE) & idempotency keys to prevent races,
-- double-claims, and balance tampering.
-- ============================================================================

-- 1. Rate-limit helper (sliding fixed-window bucket)
create or replace function public.check_rate_limit(
  p_key text,
  p_max_requests integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.rate_limits;
begin
  select * into v_row from public.rate_limits where key = p_key for update;
  if not found or v_row.window_start + make_interval(secs => p_window_seconds) < now() then
    insert into public.rate_limits (key, window_start, count)
    values (p_key, now(), 1)
    on conflict (key) do update set window_start = now(), count = 1;
    return true;
  end if;

  if v_row.count >= p_max_requests then
    return false;
  end if;

  update public.rate_limits set count = count + 1 where key = p_key;
  return true;
end;
$$;

-- 2. Claim Daily Free Virtual Entertainment Points (7-day streak)
create or replace function public.claim_daily_reward()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_rewards integer[] := array[250, 350, 500, 700, 900, 1200, 2000];
  v_new_streak integer;
  v_amount integer;
  v_new_balance bigint;
  v_idem_key text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.check_rate_limit('daily_claim:' || v_uid::text, 5, 60) then
    raise exception 'Too many requests. Please slow down.';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found or v_profile.is_suspended then
    raise exception 'Account unavailable';
  end if;

  if v_profile.last_daily_claim_at is not null
     and v_profile.last_daily_claim_at > now() - interval '20 hours' then
    raise exception 'Daily reward already claimed today';
  end if;

  if v_profile.last_daily_claim_at is not null
     and v_profile.last_daily_claim_at > now() - interval '48 hours' then
    v_new_streak := (v_profile.login_streak % 7) + 1;
  else
    v_new_streak := 1;
  end if;

  v_amount := v_rewards[v_new_streak];
  v_new_balance := v_profile.virtual_chips + v_amount;
  v_idem_key := 'daily_' || v_uid::text || '_' || to_char(now() at time zone 'UTC', 'YYYYMMDD');

  update public.profiles
  set virtual_chips = v_new_balance,
      login_streak = v_new_streak,
      last_daily_claim_at = now(),
      updated_at = now()
  where id = v_uid;

  insert into public.wallet_transactions (user_id, tx_type, amount, balance_after, description, idempotency_key)
  values (v_uid, 'daily_bonus', v_amount, v_new_balance, 'Day ' || v_new_streak || ' Daily Royal Bonus', v_idem_key);

  return jsonb_build_object(
    'amount', v_amount,
    'streak', v_new_streak,
    'balance', v_new_balance
  );
end;
$$;

-- 3. Redeem Promotional Reward Code
create or replace function public.redeem_promo_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_code text := upper(trim(p_code));
  v_promo public.promotional_rewards;
  v_profile public.profiles;
  v_new_balance bigint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.check_rate_limit('promo:' || v_uid::text, 8, 300) then
    raise exception 'Rate limit exceeded';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found or v_profile.is_suspended then raise exception 'Account unavailable'; end if;

  select * into v_promo from public.promotional_rewards where code = v_clean_code for update;
  if not found or not v_promo.is_active then raise exception 'Invalid or inactive promo code'; end if;
  if v_promo.expires_at is not null and v_promo.expires_at < now() then raise exception 'Promo code expired'; end if;
  if v_promo.redemption_count >= v_promo.max_redemptions then raise exception 'Promo code redemption limit reached'; end if;
  if exists (select 1 from public.promo_redemptions where promo_id = v_promo.id and user_id = v_uid) then
    raise exception 'Promo code already redeemed';
  end if;

  v_new_balance := v_profile.virtual_chips + v_promo.reward_chips;

  update public.profiles set virtual_chips = v_new_balance, updated_at = now() where id = v_uid;
  update public.promotional_rewards set redemption_count = redemption_count + 1 where id = v_promo.id;
  insert into public.promo_redemptions (promo_id, user_id) values (v_promo.id, v_uid);
  insert into public.wallet_transactions (user_id, tx_type, amount, balance_after, description, reference_id, idempotency_key)
  values (v_uid, 'promo_reward', v_promo.reward_chips, v_new_balance, 'Promo Code: ' || v_clean_code, v_promo.id::text, 'promo_' || v_promo.id::text || '_' || v_uid::text);

  return jsonb_build_object('code', v_clean_code, 'amount', v_promo.reward_chips, 'balance', v_new_balance);
end;
$$;

-- 4. Unlock Cosmetic Item (Visual Only - Zero Gameplay Advantage)
create or replace function public.unlock_cosmetic(p_cosmetic_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.cosmetics_catalog;
  v_profile public.profiles;
  v_new_balance bigint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  select * into v_item from public.cosmetics_catalog where id = p_cosmetic_id and is_active = true;
  if not found then raise exception 'Cosmetic item not found'; end if;

  if exists (select 1 from public.user_cosmetics where user_id = v_uid and cosmetic_id = p_cosmetic_id) then
    return jsonb_build_object('already_owned', true, 'cosmetic_id', p_cosmetic_id);
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found or v_profile.is_suspended then raise exception 'Account unavailable'; end if;
  if v_profile.virtual_chips < v_item.virtual_cost then
    raise exception 'Insufficient virtual entertainment points';
  end if;

  v_new_balance := v_profile.virtual_chips - v_item.virtual_cost;
  update public.profiles set virtual_chips = v_new_balance, updated_at = now() where id = v_uid;
  insert into public.user_cosmetics (user_id, cosmetic_id) values (v_uid, p_cosmetic_id);

  if v_item.virtual_cost > 0 then
    insert into public.wallet_transactions (user_id, tx_type, amount, balance_after, description, reference_id)
    values (v_uid, 'cosmetic_unlock', -v_item.virtual_cost, v_new_balance, 'Cosmetic unlocked: ' || v_item.name_en, p_cosmetic_id);
  end if;

  return jsonb_build_object('cosmetic_id', p_cosmetic_id, 'balance', v_new_balance);
end;
$$;

-- 5. Admin Suspension Control (RBAC Enforced Server-Side)
create or replace function public.admin_set_suspension(
  p_target_user_id uuid,
  p_suspend boolean,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Unauthorized: Admin role required';
  end if;
  if p_target_user_id = auth.uid() then
    raise exception 'Cannot suspend your own administrator account';
  end if;

  update public.profiles
  set is_suspended = p_suspend,
      suspended_reason = case when p_suspend then coalesce(p_reason, 'Policy violation') else null end,
      suspended_at = case when p_suspend then now() else null end,
      updated_at = now()
  where id = p_target_user_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(),
    case when p_suspend then 'user_suspended' else 'user_unsuspended' end,
    'profile',
    p_target_user_id::text,
    jsonb_build_object('reason', p_reason)
  );

  return jsonb_build_object('success', true, 'user_id', p_target_user_id, 'is_suspended', p_suspend);
end;
$$;
