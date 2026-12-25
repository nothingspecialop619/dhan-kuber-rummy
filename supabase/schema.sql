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
