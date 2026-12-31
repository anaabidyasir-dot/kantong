begin;

-- Receipts live in a private bucket. Every object is stored below its owner's UUID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  4194304,
  array['image/jpeg', 'image/png', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 4194304,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Kantong users upload own receipts" on storage.objects;
create policy "Kantong users upload own receipts"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Kantong users read own receipts" on storage.objects;
create policy "Kantong users read own receipts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Supabase Storage upsert requires SELECT and UPDATE privileges as well as INSERT.
drop policy if exists "Kantong users update own receipts" on storage.objects;
create policy "Kantong users update own receipts"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Kantong users delete own receipts" on storage.objects;
create policy "Kantong users delete own receipts"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Keep public.receipts (bytea) and the legacy save_receipt_entry RPC untouched
-- until every old attachment has been copied, checked, and manually verified.
create or replace function public.save_receipt_entry_v2(entry jsonb, previous_entry jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner uuid := auth.uid();
  attachment uuid;
  mime_type text;
  extension text;
  object_name text;
  finance jsonb;
  current_entry jsonb;
  entries jsonb;
  saved_at timestamptz;
begin
  if owner is null
     or coalesce(length(entry->>'id'), 0) not between 1 and 40
     or coalesce(entry->>'receipt', '') = ''
     or entry->>'receiptMime' not in ('image/jpeg', 'image/png', 'application/pdf')
  then
    raise exception 'Invalid receipt entry';
  end if;

  attachment := (entry->>'receipt')::uuid;
  mime_type := entry->>'receiptMime';
  extension := case mime_type
    when 'image/jpeg' then 'jpg'
    when 'image/png' then 'png'
    when 'application/pdf' then 'pdf'
    else null
  end;
  object_name := owner::text || '/' || attachment::text || '.' || extension;

  -- Verify that the object exists in the private bucket and belongs to this caller.
  -- storage.objects RLS is evaluated because this function is SECURITY INVOKER.
  if not exists (
    select 1
    from storage.objects as stored
    where stored.bucket_id = 'receipts'
      and stored.name = object_name
  ) then
    raise exception 'Receipt object was not uploaded';
  end if;

  select data into strict finance
  from public.user_data
  where user_id = owner
  for update;

  entries := coalesce(finance->'tx', '[]'::jsonb);
  select item into current_entry
  from jsonb_array_elements(entries) as rows(item)
  where item->>'id' = entry->>'id';

  if current_entry = entry then
    select updated_at into saved_at
    from public.user_data
    where user_id = owner;
    return jsonb_build_object('finance', finance, 'updated_at', saved_at);
  end if;

  -- Reject stale edits instead of silently overwriting a newer transaction.
  if (current_entry is null) <> (previous_entry is null)
     or (current_entry is not null and not (previous_entry @> current_entry))
  then
    raise exception 'Transaction changed' using errcode = '40001';
  end if;

  if current_entry is null and jsonb_array_length(entries) >= 5000 then
    raise exception 'Transaction limit';
  end if;

  if current_entry is null then
    entries := entries || jsonb_build_array(entry);
  else
    select jsonb_agg(
      case when item->>'id' = entry->>'id' then entry else item end
      order by position
    )
    into entries
    from jsonb_array_elements(entries) with ordinality as rows(item, position);
  end if;

  finance := jsonb_set(finance, '{tx}', entries);
  update public.user_data
  set data = finance, updated_at = clock_timestamp()
  where user_id = owner
  returning updated_at into saved_at;

  return jsonb_build_object('finance', finance, 'updated_at', saved_at);
end;
$$;

revoke all on function public.save_receipt_entry_v2(jsonb, jsonb) from public, anon;
grant execute on function public.save_receipt_entry_v2(jsonb, jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
