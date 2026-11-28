-- ============================================================================
-- AI-companion chat app — schema v1 (2026-11-28)
-- Postgres on Supabase. RLS on every user-owned table.
-- Conventions: uuid PKs, timestamptz UTC, enums as checks, FK indexes.
-- ============================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------- profiles --
-- extends Supabase auth.users; auth.users delete cascades here (GDPR)
create table profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  birthdate     date not null,                     -- age gate: >= 18 enforced in app + check
  timezone      text not null default 'UTC',       -- IANA name, for daily openers
  locale        text not null default 'en',
  content_prefs jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint adult check (birthdate <= current_date - interval '18 years')
);

-- ---------------------------------------------------------------- personas --
create table personas (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  tagline       text not null,
  bio           text not null,
  vibe_tags     text[] not null default '{}',
  category      text not null,
  avatar_url    text,
  system_prompt text not null,                     -- her tone/attitude/vibe spec (data, not code)
  voice_id      text,                              -- TTS voice mapping
  intro_message text not null,
  model_override text,                             -- per-persona gateway override
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on personas (is_active, category);
create index on personas using gin (vibe_tags);
create index on personas using gin (name gin_trgm_ops, tagline gin_trgm_ops, bio gin_trgm_ops);

create table persona_media (                       -- curated gallery previews (S05)
  id           uuid primary key default gen_random_uuid(),
  persona_id   uuid not null references personas(id) on delete cascade,
  storage_path text not null,
  prompt       text,
  sort         int not null default 0,
  created_at   timestamptz not null default now()
);
create index on persona_media (persona_id, sort);

-- ------------------------------------------------------------ conversations --
create table conversations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles(id) on delete cascade,
  persona_id      uuid not null references personas(id) on delete cascade,
  archived        boolean not null default false,
  last_message_at timestamptz,
  created_at      timestamptz not null default now()
);
create unique index one_active_per_pair on conversations (user_id, persona_id) where archived = false;
create index on conversations (user_id, archived, last_message_at desc);

create table messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references conversations(id) on delete cascade,
  user_id          uuid not null references profiles(id) on delete cascade,  -- denorm for RLS
  client_uuid      uuid not null,                    -- offline-send dedupe
  role             text not null check (role in ('user','assistant','system')),
  type             text not null default 'text' check (type in ('text','voice','photo')),
  text             text,
  audio_url        text,
  image_url        text,
  model            text,                             -- gateway: which model answered
  tokens_in        int,
  tokens_out       int,
  ai_cost_micros   bigint,                           -- micro-USD, from provider usage (not estimates)
  moderation_status text not null default 'ok' check (moderation_status in ('ok','filtered','flagged')),
  created_at       timestamptz not null default now(),
  unique (client_uuid)
);
create index on messages (conversation_id, created_at);
create index on messages (user_id, created_at desc);

-- ---------------------------------------------------------------- memories --
create table memories (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references profiles(id) on delete cascade,
  persona_id        uuid not null references personas(id) on delete cascade,
  content           text not null,
  pinned            boolean not null default false,
  source_message_id uuid references messages(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on memories (user_id, persona_id, pinned desc, updated_at desc);

-- ------------------------------------------------- billing & entitlements --
create table subscriptions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references profiles(id) on delete cascade,
  store              text not null check (store in ('stripe','appstore','play')),
  status             text not null check (status in ('trialing','active','past_due','cancelled','expired')),
  tier               text not null default 'premium',
  product_id         text not null,
  external_id        text not null,                  -- stripe sub id / original transaction id
  current_period_end timestamptz,
  auto_renew         boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (store, external_id)
);
create index on subscriptions (user_id);

create table entitlements (                          -- webhook-maintained, checked at send time
  user_id    uuid primary key references profiles(id) on delete cascade,
  tier       text not null default 'free' check (tier in ('free','premium')),
  source     text check (source in ('stripe','appstore','play')),
  expires_at timestamptz,                            -- null = no active entitlement
  updated_at timestamptz not null default now()
);

create table webhook_events (                        -- idempotency: providers retry
  source      text not null check (source in ('stripe','appstore','play')),
  event_id    text not null,
  processed_at timestamptz not null default now(),
  primary key (source, event_id)
);

-- ------------------------------------------------------ usage & moderation --
create table usage_counters (
  user_id    uuid not null references profiles(id) on delete cascade,
  day        date not null default current_date,      -- UTC day
  msgs_sent  int not null default 0,
  voice_secs int not null default 0,
  images_gen int not null default 0,
  primary key (user_id, day)
);

create table generated_media (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references profiles(id) on delete cascade,
  persona_id       uuid not null references personas(id) on delete cascade,
  kind             text not null default 'selfie' check (kind in ('selfie','avatar','other')),
  storage_path     text not null,
  prompt           text not null,
  moderation_status text not null default 'pending' check (moderation_status in ('pending','approved','rejected')),
  created_at       timestamptz not null default now()
);
create index on generated_media (user_id, persona_id, created_at desc);

create table moderation_events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references profiles(id) on delete set null,
  message_id uuid references messages(id) on delete set null,
  category   text not null,                          -- e.g. minors, self_harm, harassment
  action     text not null check (action in ('filter','flag','ban')),
  detail     jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on moderation_events (created_at desc);

create table push_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  token      text not null unique,
  platform   text not null check (platform in ('ios','android','web')),
  created_at timestamptz not null default now()
);
create index on push_tokens (user_id);

-- ------------------------------------------------------------------- RLS --
alter table profiles           enable row level security;
alter table personas           enable row level security;
alter table persona_media      enable row level security;
alter table conversations      enable row level security;
alter table messages           enable row level security;
alter table memories           enable row level security;
alter table subscriptions      enable row level security;
alter table entitlements       enable row level security;
alter table usage_counters     enable row level security;
alter table generated_media    enable row level security;
alter table moderation_events  enable row level security;
alter table push_tokens        enable row level security;
alter table webhook_events     enable row level security;  -- service role only, no policies

create policy own_profile on profiles      for all using (id = auth.uid()) with check (id = auth.uid());
create policy read_active_personas on personas for select using (is_active = true);
create policy read_persona_media on persona_media for select using (true);
create policy own_convs on conversations   for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_msgs on messages         for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_memories on memories     for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_subs on subscriptions    for select using (user_id = auth.uid());   -- writes via service role
create policy own_entitlement on entitlements for select using (user_id = auth.uid());
create policy own_usage on usage_counters  for select using (user_id = auth.uid());
create policy own_media on generated_media for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_mod_events on moderation_events for select using (user_id = auth.uid());
create policy insert_own_mod_events on moderation_events for insert with check (user_id = auth.uid());
create policy own_push on push_tokens      for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ----------------------------------------------------- atomic free limit --
-- Returns rows left today after the increment; enforces the daily cap in one
-- round-trip (no read-then-write race). limit from app config, passed in.
create or replace function increment_usage(
  p_limit int,
  p_voice_secs int default 0,
  p_images int default 0
) returns table (msgs_today int, remaining int) language sql security definer as $$
  insert into usage_counters as u (user_id, day, msgs_sent, voice_secs, images_gen)
  values (auth.uid(), current_date, 1, p_voice_secs, p_images)
  on conflict (user_id, day) do update
    set msgs_sent  = u.msgs_sent + 1,
        voice_secs = u.voice_secs + excluded.voice_secs,
        images_gen = u.images_gen + excluded.images_gen
  returning u.msgs_sent,
            greatest(p_limit - u.msgs_sent, 0);
$$;
