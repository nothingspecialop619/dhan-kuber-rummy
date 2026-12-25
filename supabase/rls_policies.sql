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
