create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url text,
  country_code char(2),
  total_xp bigint not null default 0 check (total_xp >= 0),
  games_played integer not null default 0 check (games_played >= 0),
  games_won integer not null default 0 check (games_won >= 0),
  daily_streak integer not null default 0 check (daily_streak >= 0),
  last_daily_play date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.game_modes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.game_modes (name, slug, description) values
  ('Logic Rush', 'logic', 'Number patterns and reasoning'),
  ('Memory Flash', 'memory', 'Visual sequence recall'),
  ('Math Attack', 'math', 'Timed arithmetic');

create table public.puzzles (
  id uuid primary key default gen_random_uuid(),
  game_mode_id uuid not null references public.game_modes (id),
  question jsonb not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  time_limit_seconds integer not null check (time_limit_seconds between 1 and 600),
  scoring_config jsonb not null default '{"basePoints":100,"speedBonus":30}'::jsonb,
  explanation text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.puzzle_answer_keys (
  puzzle_id uuid primary key references public.puzzles (id) on delete cascade,
  answer_data jsonb not null,
  validation_config jsonb not null default '{}'::jsonb
);

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  game_mode_id uuid not null references public.game_modes (id),
  status text not null default 'started'
    check (status in ('started', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  final_score integer not null default 0 check (final_score >= 0),
  accuracy numeric(5, 2) not null default 0 check (accuracy between 0 and 100),
  duration_ms bigint not null default 0 check (duration_ms >= 0)
);

create table public.player_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  puzzle_id uuid not null references public.puzzles (id),
  submitted_answer jsonb not null,
  is_correct boolean not null,
  response_time_ms integer not null check (response_time_ms >= 0),
  points_awarded integer not null check (points_awarded >= 0),
  submitted_at timestamptz not null default now(),
  unique (session_id, puzzle_id)
);

create table public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge_date date not null unique,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.daily_challenge_puzzles (
  daily_challenge_id uuid not null references public.daily_challenges (id) on delete cascade,
  puzzle_id uuid not null references public.puzzles (id),
  position smallint not null check (position between 1 and 5),
  primary key (daily_challenge_id, position),
  unique (daily_challenge_id, puzzle_id)
);

create table public.daily_challenge_results (
  id uuid primary key default gen_random_uuid(),
  daily_challenge_id uuid not null references public.daily_challenges (id),
  player_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null check (score >= 0),
  accuracy numeric(5, 2) not null check (accuracy between 0 and 100),
  duration_ms bigint not null check (duration_ms >= 0),
  completed_at timestamptz not null default now(),
  unique (daily_challenge_id, player_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  match_type text not null check (match_type in ('ranked', 'private')),
  status text not null default 'waiting'
    check (status in ('waiting', 'countdown', 'in_progress', 'completed', 'cancelled')),
  configuration jsonb not null default '{}'::jsonb,
  winner_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

create table public.match_players (
  match_id uuid not null references public.matches (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  final_score integer not null default 0 check (final_score >= 0),
  correct_answers integer not null default 0 check (correct_answers >= 0),
  result text check (result in ('win', 'loss', 'draw', 'forfeit')),
  connected_at timestamptz not null default now(),
  disconnected_at timestamptz,
  primary key (match_id, player_id)
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  xp_reward integer not null default 0 check (xp_reward >= 0),
  criteria jsonb not null default '{}'::jsonb
);

create table public.player_achievements (
  player_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id),
  unlocked_at timestamptz not null default now(),
  primary key (player_id, achievement_id)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  puzzle_set jsonb not null,
  share_code_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.challenge_attempts (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null check (score >= 0),
  duration_ms bigint not null check (duration_ms >= 0),
  completed_at timestamptz not null default now()
);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  check (requester_id <> receiver_id),
  unique (requester_id, receiver_id)
);

create index game_sessions_player_completed_idx
  on public.game_sessions (player_id, completed_at desc);
create index daily_results_leaderboard_idx
  on public.daily_challenge_results (daily_challenge_id, score desc, duration_ms);
create index matches_status_created_idx
  on public.matches (status, created_at);
create index match_players_player_idx
  on public.match_players (player_id, match_id);
create index challenge_attempts_challenge_idx
  on public.challenge_attempts (challenge_id, score desc, duration_ms);
create index friendships_receiver_status_idx
  on public.friendships (receiver_id, status);

create or replace function public.initialize_player_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  selected_name text;
begin
  selected_name := coalesce(
    nullif(left(new.raw_user_meta_data ->> 'display_name', 40), ''),
    'Player'
  );

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    'player_' || replace(left(new.id::text, 12), '-', ''),
    selected_name
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created_initialize_profile
  after insert on auth.users
  for each row execute function public.initialize_player_profile();

create or replace function public.is_match_participant(target_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.match_players mp
    where mp.match_id = target_match_id
      and mp.player_id = (select auth.uid())
  );
$$;

grant execute on function public.is_match_participant(uuid) to authenticated;

create or replace function public.get_daily_leaderboard(
  target_challenge_id uuid,
  requested_limit integer default 50
)
returns table (
  player_id uuid,
  username text,
  score integer,
  duration_ms bigint,
  rank bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if requested_limit < 1 or requested_limit > 100 then
    raise exception 'requested_limit must be between 1 and 100';
  end if;

  if not exists (
    select 1 from public.daily_challenges dc
    where dc.id = target_challenge_id and dc.status = 'published'
  ) then
    raise exception 'daily challenge is not published';
  end if;

  return query
    select
      dcr.player_id,
      p.username,
      dcr.score,
      dcr.duration_ms,
      dense_rank() over (order by dcr.score desc, dcr.duration_ms asc)
    from public.daily_challenge_results dcr
    join public.profiles p on p.id = dcr.player_id
    where dcr.daily_challenge_id = target_challenge_id
    order by dcr.score desc, dcr.duration_ms asc
    limit requested_limit;
end;
$$;

grant execute on function public.get_daily_leaderboard(uuid, integer)
  to anon, authenticated;

create or replace function public.record_daily_challenge_result(
  target_challenge_id uuid,
  target_player_id uuid,
  validated_score integer,
  validated_accuracy numeric,
  validated_duration_ms bigint
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  challenge public.daily_challenges%rowtype;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service role required';
  end if;

  if validated_score is null or validated_score < 0
     or validated_accuracy is null
     or validated_accuracy < 0 or validated_accuracy > 100
     or validated_duration_ms is null or validated_duration_ms < 0 then
    raise exception 'daily result values are out of range';
  end if;

  select * into challenge
  from public.daily_challenges
  where id = target_challenge_id and status = 'published'
  for update;

  if not found or now() < challenge.starts_at or now() >= challenge.ends_at then
    raise exception 'daily challenge is not currently available';
  end if;

  if (select count(*) from public.daily_challenge_puzzles dcp
      where dcp.daily_challenge_id = target_challenge_id) <> 5 then
    raise exception 'daily challenge must contain exactly five puzzles';
  end if;

  insert into public.daily_challenge_results
    (daily_challenge_id, player_id, score, accuracy, duration_ms)
  values
    (target_challenge_id, target_player_id, validated_score,
     validated_accuracy, validated_duration_ms);

  update public.profiles
  set total_xp = total_xp + greatest(0, least(validated_score / 10, 100)),
      games_played = games_played + 1,
      updated_at = now()
  where id = target_player_id;
end;
$$;

revoke all on function public.record_daily_challenge_result(uuid, uuid, integer, numeric, bigint)
  from public, anon, authenticated;
grant execute on function public.record_daily_challenge_result(uuid, uuid, integer, numeric, bigint)
  to service_role;

create or replace function public.complete_brain_duel(
  target_match_id uuid,
  validated_results jsonb,
  validated_winner_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_match public.matches%rowtype;
  result_count integer;
  participant_count integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service role required';
  end if;

  select * into current_match
  from public.matches
  where id = target_match_id
  for update;

  if not found then
    raise exception 'match not found';
  end if;
  if current_match.status = 'completed' then
    return;
  end if;
  if current_match.status not in ('in_progress', 'countdown') then
    raise exception 'match cannot be completed from its current state';
  end if;
  if jsonb_typeof(validated_results) <> 'array'
     or jsonb_array_length(validated_results) <> 2 then
    raise exception 'exactly two player results are required';
  end if;

  select count(*) into participant_count
  from public.match_players mp
  where mp.match_id = target_match_id;

  if participant_count <> 2 then
    raise exception 'match must have exactly two players';
  end if;

  select count(distinct r.player_id) into result_count
  from jsonb_to_recordset(validated_results) as r(
    player_id uuid,
    final_score integer,
    correct_answers integer,
    result text
  )
  join public.match_players mp
    on mp.match_id = target_match_id and mp.player_id = r.player_id;

  if result_count <> 2 then
    raise exception 'results must match the two players in this match';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(validated_results) as r(
      player_id uuid,
      final_score integer,
      correct_answers integer,
      result text
    )
    where r.player_id is null
       or r.final_score is null
       or r.correct_answers is null
       or r.result is null
       or r.final_score < 0
       or r.correct_answers < 0
       or r.correct_answers > 5
       or r.result not in ('win', 'loss', 'draw', 'forfeit')
  ) then
    raise exception 'match result values are out of range';
  end if;
  if validated_winner_id is not null and not exists (
    select 1 from public.match_players mp
    where mp.match_id = target_match_id and mp.player_id = validated_winner_id
  ) then
    raise exception 'winner must be a player in this match';
  end if;
  if (validated_winner_id is null and exists (
        select 1
        from jsonb_to_recordset(validated_results) as r(
          player_id uuid,
          final_score integer,
          correct_answers integer,
          result text
        )
        where r.result is distinct from 'draw'
      ))
     or (validated_winner_id is not null and exists (
        select 1
        from jsonb_to_recordset(validated_results) as r(
          player_id uuid,
          final_score integer,
          correct_answers integer,
          result text
        )
        where (r.player_id = validated_winner_id and r.result is distinct from 'win')
           or (r.player_id <> validated_winner_id and r.result not in ('loss', 'forfeit'))
      )) then
    raise exception 'match results do not agree with the declared winner';
  end if;

  update public.match_players mp
  set final_score = r.final_score,
      correct_answers = r.correct_answers,
      result = r.result
  from jsonb_to_recordset(validated_results) as r(
    player_id uuid,
    final_score integer,
    correct_answers integer,
    result text
  )
  where mp.match_id = target_match_id and mp.player_id = r.player_id;

  update public.matches
  set status = 'completed',
      winner_id = validated_winner_id,
      completed_at = now()
  where id = target_match_id;

  update public.profiles p
  set games_played = games_played + 1,
      games_won = games_won + case
        when p.id = validated_winner_id then 1 else 0 end,
      total_xp = total_xp + case
        when p.id = validated_winner_id then 50 else 20 end,
      updated_at = now()
  where p.id in (
    select mp.player_id from public.match_players mp
    where mp.match_id = target_match_id
  );
end;
$$;

revoke all on function public.complete_brain_duel(uuid, jsonb, uuid)
  from public, anon, authenticated;
grant execute on function public.complete_brain_duel(uuid, jsonb, uuid)
  to service_role;

alter table public.profiles enable row level security;
alter table public.game_modes enable row level security;
alter table public.puzzles enable row level security;
alter table public.puzzle_answer_keys enable row level security;
alter table public.game_sessions enable row level security;
alter table public.player_answers enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.daily_challenge_puzzles enable row level security;
alter table public.daily_challenge_results enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.achievements enable row level security;
alter table public.player_achievements enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_attempts enable row level security;
alter table public.friendships enable row level security;

create policy "Profiles are publicly readable"
  on public.profiles for select
  to anon, authenticated
  using (true);

grant select on public.profiles to anon, authenticated;
revoke update on public.profiles from anon, authenticated;
grant update (username, display_name, avatar_url, country_code)
  on public.profiles to authenticated;

create policy "Players update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Active game modes are readable"
  on public.game_modes for select
  to anon, authenticated
  using (is_active);

create policy "Published puzzle prompts are readable"
  on public.puzzles for select
  to anon, authenticated
  using (is_published);

create policy "Published daily challenges are readable"
  on public.daily_challenges for select
  to anon, authenticated
  using (status = 'published');

create policy "Puzzles in published daily challenges are readable"
  on public.daily_challenge_puzzles for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.daily_challenges dc
      where dc.id = daily_challenge_id and dc.status = 'published'
    )
  );

create policy "Achievements are readable"
  on public.achievements for select
  to anon, authenticated
  using (true);

create policy "Players read their own game sessions"
  on public.game_sessions for select
  to authenticated
  using ((select auth.uid()) = player_id);

create policy "Players read their own answers"
  on public.player_answers for select
  to authenticated
  using (
    exists (
      select 1 from public.game_sessions gs
      where gs.id = session_id and gs.player_id = (select auth.uid())
    )
  );

create policy "Players read their own daily results"
  on public.daily_challenge_results for select
  to authenticated
  using ((select auth.uid()) = player_id);

create policy "Players read matches they joined"
  on public.matches for select
  to authenticated
  using (public.is_match_participant(id));

create policy "Players read match participants"
  on public.match_players for select
  to authenticated
  using (public.is_match_participant(match_id));

create policy "Players read their unlocked achievements"
  on public.player_achievements for select
  to authenticated
  using ((select auth.uid()) = player_id);

create policy "Players read challenges they created"
  on public.challenges for select
  to authenticated
  using ((select auth.uid()) = creator_id);

create policy "Players read their own challenge attempts"
  on public.challenge_attempts for select
  to authenticated
  using ((select auth.uid()) = player_id);

create policy "Friend participants can read friendship requests"
  on public.friendships for select
  to authenticated
  using ((select auth.uid()) in (requester_id, receiver_id));

revoke all on public.puzzle_answer_keys from anon, authenticated;
revoke insert, update, delete on public.game_sessions from anon, authenticated;
revoke insert, update, delete on public.player_answers from anon, authenticated;
revoke insert, update, delete on public.daily_challenge_results from anon, authenticated;
revoke insert, update, delete on public.matches from anon, authenticated;
revoke insert, update, delete on public.match_players from anon, authenticated;
revoke insert, update, delete on public.player_achievements from anon, authenticated;
revoke insert, update, delete on public.challenge_attempts from anon, authenticated;
