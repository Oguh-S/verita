create extension if not exists "pgcrypto";

create type public.user_role as enum ('creator', 'donor', 'reviewer', 'admin');
create type public.project_status as enum ('draft', 'under_review', 'approved', 'funding', 'funded', 'cancelled', 'completed');
create type public.milestone_status as enum ('planned', 'submitted', 'changes_requested', 'approved', 'released');
create type public.review_decision as enum ('approved', 'rejected', 'changes_requested');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.user_role not null default 'donor',
  wallet_address text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data ->> 'full_name', coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'donor'));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 160),
  category text not null,
  short_description text not null,
  description text not null,
  location text not null,
  image_url text,
  funding_goal_lamports bigint not null check (funding_goal_lamports > 0),
  recipient_wallet text not null,
  status public.project_status not null default 'under_review',
  on_chain_project_id bigint,
  on_chain_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (creator_id, on_chain_project_id)
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sequence integer not null check (sequence > 0),
  title text not null,
  description text not null,
  amount_lamports bigint not null check (amount_lamports > 0),
  status public.milestone_status not null default 'planned',
  on_chain_address text,
  created_at timestamptz not null default now(),
  unique (project_id, sequence)
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  milestone_id uuid references public.milestones(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete restrict,
  kind text not null check (kind in ('url', 'document', 'image', 'note')),
  title text,
  source_url text,
  storage_path text,
  created_at timestamptz not null default now(),
  check ((source_url is not null) or (storage_path is not null))
);

create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  contributor_id uuid not null references public.profiles(id) on delete restrict,
  amount_lamports bigint not null check (amount_lamports > 0),
  transaction_signature text not null unique,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null,
  status text not null check (status in ('pending', 'completed', 'failed')),
  report jsonb,
  created_at timestamptz not null default now()
);

create table public.reviewer_decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  milestone_id uuid references public.milestones(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  decision public.review_decision not null,
  comments text,
  transaction_signature text unique,
  created_at timestamptz not null default now(),
  unique (milestone_id, reviewer_id)
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.milestones enable row level security;
alter table public.evidence enable row level security;
alter table public.contributions enable row level security;
alter table public.assessments enable row level security;
alter table public.reviewer_decisions enable row level security;

create or replace function public.is_reviewer_or_admin() returns boolean language sql stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('reviewer', 'admin'));
$$;

create policy "profiles are visible to signed-in users" on public.profiles for select to authenticated using (true);
create policy "users update their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "users create their own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "published projects are public" on public.projects for select using (status in ('approved', 'funding', 'funded', 'completed') or creator_id = auth.uid() or public.is_reviewer_or_admin());
create policy "creators submit projects" on public.projects for insert to authenticated with check (creator_id = auth.uid());
create policy "creators manage pre-approved projects" on public.projects for update to authenticated using (creator_id = auth.uid() and status in ('draft', 'under_review')) with check (creator_id = auth.uid());
create policy "milestones follow project access" on public.milestones for select using (exists (select 1 from public.projects p where p.id = project_id and (p.creator_id = auth.uid() or p.status in ('approved', 'funding', 'funded', 'completed') or public.is_reviewer_or_admin())));
create policy "creators create milestones" on public.milestones for insert to authenticated with check (exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()));
create policy "evidence follows project access" on public.evidence for select using (exists (select 1 from public.projects p where p.id = project_id and (p.creator_id = auth.uid() or public.is_reviewer_or_admin())));
create policy "creators submit evidence" on public.evidence for insert to authenticated with check (submitted_by = auth.uid() and exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()));
create policy "contributions are visible to project participants" on public.contributions for select to authenticated using (contributor_id = auth.uid() or exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()) or public.is_reviewer_or_admin());
create policy "contributors record their verified transaction" on public.contributions for insert to authenticated with check (contributor_id = auth.uid());
create policy "assessments visible to creators and reviewers" on public.assessments for select to authenticated using (public.is_reviewer_or_admin() or exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()));
create policy "reviewers record decisions" on public.reviewer_decisions for all to authenticated using (reviewer_id = auth.uid() and public.is_reviewer_or_admin()) with check (reviewer_id = auth.uid() and public.is_reviewer_or_admin());

insert into storage.buckets (id, name, public) values ('evidence', 'evidence', false) on conflict (id) do nothing;
create policy "authors upload evidence files" on storage.objects for insert to authenticated with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "project participants read evidence files" on storage.objects for select to authenticated using (bucket_id = 'evidence');
