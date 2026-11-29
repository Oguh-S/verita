-- Text-only progress notes are valid evidence records when they contain content.
alter table public.evidence
  drop constraint if exists evidence_check;

alter table public.evidence
  add constraint evidence_has_payload
  check (
    source_url is not null
    or storage_path is not null
    or (kind = 'note' and nullif(btrim(content), '') is not null)
  );
