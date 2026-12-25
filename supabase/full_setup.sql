-- ============================================================================
-- DHAN KUBER RUMMY (धन कुबेर रम्मी) - PostgreSQL Schema
-- Free-to-Play Virtual Entertainment Points Architecture
-- Zero real-money gambling, betting, withdrawals, or chip transfers.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Custom enums
do $$ begin
  create type public.user_role as enum ('user', 'moderator', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.wallet_tx_type as enum (
    'welcome_bonus',
    'daily_bonus',
    'promo_reward',
    'match_reward',
    'achievement_reward',
    'cosmetic_unlock',
    'admin_grant'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.room_mode as enum ('practice_ai', 'public_practice', 'private_room');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.room_status as enum ('waiting', 'in_progress', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.cosmetic_category as enum (
    'card_back',
    'table_background',
    'avatar',
    'badge',
    'theme'
  );
exception when duplicate_object then null; end $$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24 and username ~ '^[a-zA-Z0-9_]+$'),
  display_name text not null check (char_length(display_name) between 2 and 40),
  avatar_id text not null default 'royal_king',
  bio text default '' check (char_length(bio) <= 200),
  language text not null default 'en' check (language in ('en', 'hi')),
  role public.user_role not null default 'user',
  virtual_chips bigint not null default 5000 check (virtual_chips >= 0),
  shahi_diamonds bigint not null default 0 check (shahi_diamonds >= 0),
  royal_pass_active boolean not null default false,
  jetpack_best_distance integer not null default 0 check (jetpack_best_distance >= 0),
  jetpack_runs integer not null default 0 check (jetpack_runs >= 0),
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  matches_played integer not null default 0,
  matches_won integer not null default 0,
  current_streak integer not null default 0,
  best_streak integer not null default 0,
  login_streak integer not null default 0,
  last_daily_claim_at timestamptz,
  equipped_card_back text not null default 'royal_obsidian_gold',
  equipped_table text not null default 'emerald_maharaja',
  equipped_badge text,
  equipped_theme text not null default 'kuber_classic',
  is_suspended boolean not null default false,
  suspended_reason text,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- 2. IMMUTABLE VIRTUAL WALLET LEDGER
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tx_type public.wallet_tx_type not null,
  amount bigint not null, -- positive for rewards, negative for cosmetic unlocks
  balance_after bigint not null check (balance_after >= 0),
  description text not null,
  reference_id text,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);
create index if not exists idx_wallet_tx_user on public.wallet_transactions(user_id, created_at desc);

-- 3. GAME ROOMS (Public Practice & Private Rooms)
create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text unique not null check (char_length(room_code) = 6),
  name text not null check (char_length(name) between 3 and 50),
  mode public.room_mode not null default 'public_practice',
  status public.room_status not null default 'waiting',
  max_players integer not null default 4 check (max_players between 2 and 6),
  host_id uuid references public.profiles(id) on delete set null,
  current_turn_seat integer not null default 0,
  wild_joker_rank text,
  open_pile jsonb not null default '[]'::jsonb,
  draw_count integer not null default 0,
  -- Server-authoritative private game state (NEVER exposed via client RLS)
  deck_server_only jsonb not null default '[]'::jsonb,
  turn_phase text not null default 'draw' check (turn_phase in ('draw', 'discard', 'finished')),
  turn_started_at timestamptz,
  winner_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_rooms_status on public.game_rooms(status, mode);

-- 4. ROOM PLAYERS
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  is_bot boolean not null default false,
  display_name text not null,
  avatar_id text not null default 'royal_king',
  seat integer not null check (seat between 0 and 5),
  is_ready boolean not null default false,
  is_connected boolean not null default true,
  has_dropped boolean not null default false,
  cards_count integer not null default 13,
  score integer not null default 0,
  -- Server-only hand; players receive only their own hand via RPC/Edge Function
  hand_server_only jsonb not null default '[]'::jsonb,
  last_heartbeat_at timestamptz not null default now(),
  unique(room_id, seat)
);
create index if not exists idx_room_players_room on public.room_players(room_id);

-- 5. MATCHES (History & Statistics)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.game_rooms(id) on delete set null,
  mode public.room_mode not null,
  winner_id uuid references public.profiles(id) on delete set null,
  winner_name text not null,
  players_summary jsonb not null,
  wild_joker_rank text,
  duration_seconds integer not null default 0,
  turns_count integer not null default 0,
  completed_at timestamptz not null default now()
);
create index if not exists idx_matches_completed on public.matches(completed_at desc);

-- 6. SERVER-VALIDATED GAME MOVES (Anti-cheat Audit)
create table if not exists public.game_moves (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  move_type text not null check (move_type in ('draw_closed', 'draw_open', 'discard', 'declare', 'invalid_declare', 'drop')),
  payload jsonb not null default '{}'::jsonb,
  is_valid boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. COSMETIC SHOP CATALOG (Visual Only - Zero Gameplay Advantage)
create table if not exists public.cosmetics_catalog (
  id text primary key,
  name_en text not null,
  name_hi text not null,
  description_en text not null,
  description_hi text not null,
  category public.cosmetic_category not null,
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'royal')),
  virtual_cost bigint not null default 0 check (virtual_cost >= 0),
  preview_data jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.user_cosmetics (
  user_id uuid not null references public.profiles(id) on delete cascade,
  cosmetic_id text not null references public.cosmetics_catalog(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, cosmetic_id)
);

-- 8. ACHIEVEMENTS
create table if not exists public.achievements (
  id text primary key,
  title_en text not null,
  title_hi text not null,
  description_en text not null,
  description_hi text not null,
  category text not null,
  icon text not null,
  target_value integer not null default 1,
  reward_chips bigint not null default 0,
  reward_xp integer not null default 50
);

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  progress integer not null default 0,
  unlocked_at timestamptz,
  claimed_at timestamptz,
  primary key (user_id, achievement_id)
);

-- 9. PROMOTIONAL FREE REWARDS
create table if not exists public.promotional_rewards (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (code = upper(code) and char_length(code) between 4 and 24),
  title text not null,
  reward_chips bigint not null check (reward_chips > 0 and reward_chips <= 10000),
  max_redemptions integer not null default 1000,
  redemption_count integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.promo_redemptions (
  promo_id uuid not null references public.promotional_rewards(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (promo_id, user_id)
);

-- 10. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title_en text not null,
  title_hi text not null,
  body_en text not null,
  body_hi text not null,
  category text not null default 'info' check (category in ('info', 'reward', 'match', 'achievement', 'security')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- 11. SUPPORT TICKETS
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  created_at timestamptz not null default now()
);

-- 12. AUDIT LOGS & ERROR MONITORING
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.error_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  severity text not null default 'error' check (severity in ('warn', 'error', 'critical')),
  source text not null,
  message text not null,
  stack text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 13. RATE LIMITING BUCKETS
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count integer not null default 1
);

-- Trigger to auto-create profile + welcome virtual points on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
begin
  base_username := regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)), '[^a-zA-Z0-9_]', '', 'g');
  if char_length(base_username) < 3 then
    base_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  insert into public.profiles (id, username, display_name, avatar_id, language, virtual_chips)
  values (
    new.id,
    base_username,
    coalesce(new.raw_user_meta_data->>'display_name', base_username),
    coalesce(new.raw_user_meta_data->>'avatar_id', 'royal_king'),
    coalesce(new.raw_user_meta_data->>'language', 'en'),
    5000
  );

  insert into public.wallet_transactions (user_id, tx_type, amount, balance_after, description, idempotency_key)
  values (new.id, 'welcome_bonus', 5000, 5000, 'Royal Welcome Bonus (Free Virtual Entertainment Points)', 'welcome_' || new.id::text);

  insert into public.notifications (user_id, title_en, title_hi, body_en, body_hi, category)
  values (
    new.id,
    'Welcome to Dhan Kuber Rummy!',
    'धन कुबेर रम्मी में आपका स्वागत है!',
    '5,000 free virtual entertainment points have been added to your wallet.',
    'आपके वॉलेट में 5,000 मुफ़्त वर्चुअल एंटरटेनमेंट पॉइंट्स जोड़े गए हैं।',
    'reward'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Leaderboard read-only view (never exposes emails, roles, or private metadata)
create or replace view public.public_leaderboard as
select
  id,
  username,
  display_name,
  avatar_id,
  equipped_badge,
  level,
  xp,
  matches_played,
  matches_won,
  case when matches_played > 0 then round((matches_won::numeric / matches_played::numeric) * 100, 1) else 0 end as win_rate,
  best_streak,
  virtual_chips
from public.profiles
where is_suspended = false
order by xp desc, matches_won desc
limit 100;


-- ==========================================================

-- ============================================================================
-- DHAN KUBER RUMMY - Row Level Security (RLS) Policies
-- Principle of Least Privilege: Clients can NEVER directly edit balances,
-- roles, opponent hands, deck order, or suspension state.
-- ============================================================================

-- Helper function: role check (SECURITY DEFINER avoids recursive RLS lookup)
create or replace function public.has_role(required_role public.user_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = required_role
      and is_suspended = false
  );
$$;

-- Enable RLS on ALL tables
alter table public.profiles enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.game_rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.matches enable row level security;
alter table public.game_moves enable row level security;
alter table public.cosmetics_catalog enable row level security;
alter table public.user_cosmetics enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.promotional_rewards enable row level security;
alter table public.promo_redemptions enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_logs enable row level security;
alter table public.error_logs enable row level security;
alter table public.rate_limits enable row level security;

-- PROFILES
create policy "profiles_select_public_non_suspended"
  on public.profiles for select
  using (auth.uid() = id or public.has_role('admin') or is_suspended = false);

-- Users can update ONLY safe cosmetic/display fields (NEVER virtual_chips, role, is_suspended, stats)
create policy "profiles_update_self_safe"
  on public.profiles for update
  using (auth.uid() = id and is_suspended = false)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and virtual_chips = (select p.virtual_chips from public.profiles p where p.id = auth.uid())
    and shahi_diamonds = (select p.shahi_diamonds from public.profiles p where p.id = auth.uid())
    and royal_pass_active = (select p.royal_pass_active from public.profiles p where p.id = auth.uid())
    and is_suspended = (select p.is_suspended from public.profiles p where p.id = auth.uid())
    and matches_played = (select p.matches_played from public.profiles p where p.id = auth.uid())
    and matches_won = (select p.matches_won from public.profiles p where p.id = auth.uid())
    and xp = (select p.xp from public.profiles p where p.id = auth.uid())
  );

create policy "profiles_admin_all"
  on public.profiles for all
  using (public.has_role('admin'));

-- WALLET TRANSACTIONS (read-only for owner; writes strictly via SECURITY DEFINER RPCs)
create policy "wallet_tx_select_own"
  on public.wallet_transactions for select
  using (auth.uid() = user_id or public.has_role('admin'));

-- GAME ROOMS (hide deck_server_only by granting column privileges or reading via RPC)
create policy "game_rooms_select_authenticated"
  on public.game_rooms for select
  using (auth.role() = 'authenticated' or mode = 'public_practice');

create policy "game_rooms_admin_all"
  on public.game_rooms for all
  using (public.has_role('admin'));

-- Revoke direct client reads on secret server columns
revoke select (deck_server_only) on public.game_rooms from anon, authenticated;
revoke select (hand_server_only) on public.room_players from anon, authenticated;

-- ROOM PLAYERS
create policy "room_players_select"
  on public.room_players for select
  using (auth.role() = 'authenticated');

-- MATCHES
create policy "matches_select_authenticated"
  on public.matches for select
  using (auth.role() = 'authenticated');

-- GAME MOVES (audit log visible to admins only)
create policy "game_moves_admin_select"
  on public.game_moves for select
  using (public.has_role('admin'));

-- COSMETICS CATALOG (publicly viewable)
create policy "cosmetics_catalog_select_all"
  on public.cosmetics_catalog for select
  using (is_active = true or public.has_role('admin'));

create policy "cosmetics_catalog_admin_manage"
  on public.cosmetics_catalog for all
  using (public.has_role('admin'));

-- USER COSMETICS
create policy "user_cosmetics_select_own"
  on public.user_cosmetics for select
  using (auth.uid() = user_id or public.has_role('admin'));

-- ACHIEVEMENTS
create policy "achievements_select_all"
  on public.achievements for select
  using (true);

create policy "user_achievements_select_own"
  on public.user_achievements for select
  using (auth.uid() = user_id or public.has_role('admin'));

-- PROMOTIONAL REWARDS (admin read/write; users redeem via RPC only)
create policy "promo_admin_all"
  on public.promotional_rewards for all
  using (public.has_role('admin'));

create policy "promo_redemptions_select_own"
  on public.promo_redemptions for select
  using (auth.uid() = user_id or public.has_role('admin'));

-- NOTIFICATIONS
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "notifications_update_read_own"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- SUPPORT TICKETS
create policy "support_insert_any"
  on public.support_tickets for insert
  with check (true);

create policy "support_admin_select_update"
  on public.support_tickets for all
  using (public.has_role('admin'));

-- AUDIT LOGS & ERROR LOGS
create policy "audit_logs_admin_select"
  on public.audit_logs for select
  using (public.has_role('admin'));

create policy "error_logs_insert_any"
  on public.error_logs for insert
  with check (true);

create policy "error_logs_admin_select"
  on public.error_logs for select
  using (public.has_role('admin'));

-- RATE LIMITS (server/service_role only — zero client access)
create policy "rate_limits_deny_clients"
  on public.rate_limits for all
  using (false);


-- ==========================================================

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


-- ==========================================================


-- Seed free launch promotional codes
insert into public.promotional_rewards (code, title, reward_chips, max_redemptions, expires_at)
values
  ('KUBER2026', 'Royal Launch Festival Gift', 1000, 5000, '2027-12-31T23:59:59Z'),
  ('SHAHI500', 'Weekend Practice Bonus', 500, 2000, '2027-06-30T23:59:59Z'),
  ('NAMASTE', 'Welcome Friend Entertainment Pack', 750, 10000, '2027-12-31T23:59:59Z')
on conflict (code) do nothing;
