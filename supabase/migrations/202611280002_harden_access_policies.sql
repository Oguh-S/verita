-- Harden trust boundaries from the initial schema migration.
-- Apply after 202611280001_verita_core.sql.

-- Public signup may choose between the ordinary account roles, but it cannot
-- grant reviewer or administrator privileges through user supplied metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    case when requested_role = 'creator' then 'creator'::public.user_role else 'donor'::public.user_role end
  );
  return new;
end;
$$;

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and auth.role() <> 'service_role' then
    raise exception 'Account roles can only be changed by a trusted administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
before update of role on public.profiles
for each row execute function public.prevent_profile_role_escalation();

drop policy if exists "users create their own profile" on public.profiles;

-- A creator may edit a draft or resubmitted proposal, but cannot publish it
-- by changing its status through the browser API.
drop policy if exists "creators submit projects" on public.projects;
create policy "creators submit unapproved projects"
on public.projects for insert to authenticated
with check (
  creator_id = auth.uid()
  and status in ('draft', 'under_review')
  and on_chain_project_id is null
  and on_chain_address is null
);

drop policy if exists "creators manage pre-approved projects" on public.projects;
create policy "creators edit unapproved projects"
on public.projects for update to authenticated
using (creator_id = auth.uid() and status in ('draft', 'under_review'))
with check (creator_id = auth.uid() and status in ('draft', 'under_review'));

create policy "reviewers update project decisions"
on public.projects for update to authenticated
using (public.is_reviewer_or_admin())
with check (public.is_reviewer_or_admin());

-- Milestone state changes that release funds belong to the reviewer flow.
create policy "creators edit unapproved milestones"
on public.milestones for update to authenticated
using (
  status in ('planned', 'submitted', 'changes_requested')
  and exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid())
)
with check (
  status in ('planned', 'submitted', 'changes_requested')
  and exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid())
);

create policy "reviewers update milestone decisions"
on public.milestones for update to authenticated
using (public.is_reviewer_or_admin())
with check (public.is_reviewer_or_admin());

drop policy if exists "creators create milestones" on public.milestones;
create policy "creators create planned milestones"
on public.milestones for insert to authenticated
with check (
  status = 'planned'
  and exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid())
);

drop policy if exists "creators submit evidence" on public.evidence;
create policy "creators submit matching project evidence"
on public.evidence for insert to authenticated
with check (
  submitted_by = auth.uid()
  and exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid())
  and (
    milestone_id is null
    or exists (
      select 1 from public.milestones m
      where m.id = public.evidence.milestone_id
        and m.project_id = public.evidence.project_id
    )
  )
);

drop policy if exists "reviewers record decisions" on public.reviewer_decisions;
create policy "reviewers record matching decisions"
on public.reviewer_decisions for all to authenticated
using (reviewer_id = auth.uid() and public.is_reviewer_or_admin())
with check (
  reviewer_id = auth.uid()
  and public.is_reviewer_or_admin()
  and (
    milestone_id is null
    or exists (
      select 1 from public.milestones m
      where m.id = reviewer_decisions.milestone_id
        and m.project_id = reviewer_decisions.project_id
    )
  )
);

-- Keep private evidence readable only by its uploader, its project creator,
-- or an authorized reviewer/admin. The prior bucket-wide policy exposed every
-- private object to every signed-in user.
drop policy if exists "project participants read evidence files" on storage.objects;
create policy "authorized users read evidence files"
on storage.objects for select to authenticated
using (
  bucket_id = 'evidence'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_reviewer_or_admin()
    or exists (
      select 1
      from public.evidence e
      join public.projects p on p.id = e.project_id
      where e.storage_path = storage.objects.name
        and p.creator_id = auth.uid()
    )
  )
);

-- The client cannot truthfully label a transaction verified. Until the app's
-- server-side Solana verifier is deployed, only trusted server operations may
-- insert contribution records.
drop policy if exists "contributors record their verified transaction" on public.contributions;

drop policy if exists "project owners and reviewers create assessments" on public.assessments;

alter table public.assessments
  add column if not exists requested_by uuid references public.profiles(id) on delete set null;
create index if not exists assessments_requester_created_at_idx
  on public.assessments (requested_by, created_at desc);
