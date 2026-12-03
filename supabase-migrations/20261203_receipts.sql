begin;

create table if not exists public.receipts (
  owner_id uuid not null references auth.users on delete cascade,
  id uuid not null,
  mime text not null,
  body bytea not null check (octet_length(body) between 4 and 4194304),
  primary key (owner_id, id),
  check ((mime = 'application/pdf' and substring(body for 5) = decode('255044462d','hex'))
      or (mime = 'image/jpeg' and substring(body for 3) = decode('ffd8ff','hex'))
      or (mime = 'image/png' and substring(body for 8) = decode('89504e470d0a1a0a','hex')))
);
alter table public.receipts enable row level security;
revoke all on public.receipts from public, anon, authenticated;
grant select, insert, delete on public.receipts to authenticated;
drop policy if exists own_receipts on public.receipts;
create policy own_receipts on public.receipts to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Lock the owner's finance row. A retry with the same attachment ID is idempotent.
create or replace function public.save_receipt_entry(entry jsonb, previous_entry jsonb, mime_type text, encoded text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  owner uuid := auth.uid();
  attachment uuid := (entry->>'receipt')::uuid;
  finance jsonb;
  current_entry jsonb;
  entries jsonb;
begin
  if owner is null or attachment is null or coalesce(length(entry->>'id'),0) not between 1 and 40
     or length(encoded) > 5592408 then raise exception 'Invalid receipt'; end if;
  select data into strict finance from public.user_data where user_id = owner for update;
  entries := coalesce(finance->'tx','[]'::jsonb);
  select t into current_entry from jsonb_array_elements(entries) t where t->>'id' = entry->>'id';
  if current_entry = entry then return finance; end if;
  -- Older entries can lack optional title and note fields added by the client.
  if (current_entry is null) <> (previous_entry is null)
    or (current_entry is not null and not (previous_entry @> current_entry))
    then raise exception 'Transaction changed' using errcode='40001'; end if;
  if current_entry is null and jsonb_array_length(entries) >= 5000 then raise exception 'Transaction limit'; end if;
  insert into public.receipts values (owner, attachment, mime_type, decode(encoded,'base64'));
  if current_entry is null then entries := entries || jsonb_build_array(entry);
  else
    select jsonb_agg(case when t->>'id' = entry->>'id' then entry else t end order by n)
    into entries from jsonb_array_elements(entries) with ordinality as x(t,n);
  end if;
  finance := jsonb_set(finance,'{tx}',entries);
  update public.user_data set data=finance, updated_at=clock_timestamp() where user_id=owner;
  return finance;
end $$;
revoke all on function public.save_receipt_entry(jsonb,jsonb,text,text) from public, anon;
grant execute on function public.save_receipt_entry(jsonb,jsonb,text,text) to authenticated;

-- Remove attachments when the transaction is replaced, deleted, or cleared.
create or replace function public.release_removed_receipts() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  delete from public.receipts r where r.owner_id=old.user_id
    and r.id::text in (select t->>'receipt' from jsonb_array_elements(old.data->'tx') t where t ? 'receipt'
                       except select t->>'receipt' from jsonb_array_elements(new.data->'tx') t where t ? 'receipt');
  return null;
end $$;
drop trigger if exists release_removed_receipts on public.user_data;
create trigger release_removed_receipts after update of data or delete on public.user_data
  for each row execute function public.release_removed_receipts();

notify pgrst, 'reload schema';
commit;
