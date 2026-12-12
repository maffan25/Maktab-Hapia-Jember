-- Jalankan di Supabase → SQL Editor (sekali saja).
create table profiles(id uuid primary key references auth.users on delete cascade,name text not null,dept text,
 role text not null default 'kadep' check(role in('kadep','sekretaris','ketua','bendahara','pembina','pdd')));
create table requests(id uuid primary key default gen_random_uuid(),type text not null check(type in('surat','anggaran','media','proker')),
 template text,title text not null,nomor text,data jsonb not null default '{}',files jsonb default '[]',history jsonb default '[]',
 step int default 0,status text default 'proses' check(status in('proses','selesai','ditolak')),signed boolean default false,signed_at timestamptz,
 created_by uuid not null references profiles(id),by_name text,dept text,created_at timestamptz default now(),updated_at timestamptz default now());

create function my_role() returns text language sql stable security definer set search_path=public as $$select role from profiles where id=auth.uid()$$;
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,name,dept) values(new.id,coalesce(new.raw_user_meta_data->>'name',split_part(new.email,'@',1)),new.raw_user_meta_data->>'dept');return new;end$$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

alter table profiles enable row level security;alter table requests enable row level security;
revoke update on profiles from authenticated;grant update(name,dept) on profiles to authenticated;
create policy p_read on profiles for select to authenticated using(true);
create policy p_edit on profiles for update to authenticated using(id=auth.uid());
-- Kepala departemen hanya melihat pengajuannya sendiri; pengurus inti melihat semua.
create policy r_read on requests for select to authenticated using(created_by=auth.uid() or my_role()<>'kadep');
create policy r_add on requests for insert to authenticated with check(created_by=auth.uid());
create policy r_upd on requests for update to authenticated using(my_role()<>'kadep');

alter publication supabase_realtime add table requests;
insert into storage.buckets(id,name,public) values('bukti','bukti',true);
create policy s_add on storage.objects for insert to authenticated with check(bucket_id='bukti');
