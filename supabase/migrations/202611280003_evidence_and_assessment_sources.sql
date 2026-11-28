-- Store reviewer-facing creator notes and the exact sources used by an AI report.
alter table public.evidence
  add column if not exists content text;

alter table public.assessments
  add column if not exists supporting_sources jsonb not null default '[]'::jsonb;

alter table public.assessments
  add constraint assessments_supporting_sources_is_array
  check (jsonb_typeof(supporting_sources) = 'array');

alter table public.projects
  add column if not exists on_chain_init_signature text unique;

alter table public.milestones
  add column if not exists release_signature text unique;

alter type public.project_status add value if not exists 'changes_requested';
alter type public.project_status add value if not exists 'rejected';

create unique index if not exists reviewer_decisions_project_reviewer_once
  on public.reviewer_decisions (project_id, reviewer_id)
  where milestone_id is null;

create policy "reviewers read milestone decisions"
on public.reviewer_decisions for select to authenticated
using (milestone_id is not null and public.is_reviewer_or_admin());

create or replace function public.prevent_unverified_wallet_changes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.wallet_address is distinct from old.wallet_address
     and auth.uid() is not null
     and auth.role() <> 'service_role' then
    raise exception 'Wallet links must be verified by the server';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_wallet on public.profiles;
create trigger protect_profile_wallet
before update of wallet_address on public.profiles
for each row execute function public.prevent_unverified_wallet_changes();

-- Remove the broad first-migration policy if this project was migrated before
-- the hardening migration, then keep file reads tied to evidence rows and roles.
drop policy if exists "project participants read evidence files" on storage.objects;
drop policy if exists "authorized users read evidence files" on storage.objects;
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
