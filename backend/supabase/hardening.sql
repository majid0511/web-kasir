-- ============================================================================
-- Wahidiyah Store - Hardening (jalankan SETELAH manual_full_migration.sql)
-- Cara pakai: Supabase Dashboard -> SQL Editor -> New Query -> paste -> Run.
-- Aman dijalankan berulang (idempotent).
--
-- Yang diperbaiki:
--   1. RLS "USING (true)" diganti policy per organisasi + role.
--   2. Harga, kasir, dan user tidak lagi dipercaya dari browser.
--   3. Fungsi RPC mengecek siapa pemanggilnya (tidak lagi bebas lewat SECURITY DEFINER).
--   4. Akses role anon dicabut.
--
-- PENTING sebelum menjalankan: setiap user Auth harus punya baris di public.profiles
-- dengan id = id user Auth. Tanpa itu user tidak akan melihat data apa pun.
-- Contoh membuat super admin pertama:
--   insert into public.profiles (id, email, role)
--   select id, email, 'super_admin' from auth.users where email = 'emailmu@contoh.com'
--   on conflict (id) do update set role = 'super_admin';
-- ============================================================================

begin;

-- ── 1. Hapus semua policy lama (dari manual_full_migration & migrations/20231121) ──
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('organizations','profiles','categories','products',
                        'stock_movements','transactions','transaction_items')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- ── 2. Fungsi bantu (membaca profiles tanpa terkena RLS-nya sendiri) ──
create or replace function public.current_org_id() returns uuid
language sql stable security definer set search_path = public as
$$ select organization_id from public.profiles where id = auth.uid() $$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.can_read_org(org uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select public.is_super_admin() or coalesce(public.current_org_id() = org, false) $$;

create or replace function public.can_manage_org(org uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select public.is_super_admin()
       or coalesce((select role = 'admin' and organization_id = org
                    from public.profiles where id = auth.uid()), false) $$;

-- ── 3. Policy baru ──
alter table public.organizations    enable row level security;
alter table public.profiles         enable row level security;
alter table public.categories       enable row level security;
alter table public.products         enable row level security;
alter table public.stock_movements  enable row level security;
alter table public.transactions     enable row level security;
alter table public.transaction_items enable row level security;

-- profiles: lihat diri sendiri; hanya super admin yang boleh menulis (mencegah naik role sendiri)
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_super_admin());
create policy profiles_write on public.profiles for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- organizations: baca organisasi sendiri; tulis hanya super admin
create policy orgs_select on public.organizations for select to authenticated
  using (public.can_read_org(id));
create policy orgs_write on public.organizations for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- categories & products: baca anggota organisasi; tulis admin organisasi / super admin (kasir read-only)
create policy cats_select on public.categories for select to authenticated
  using (public.can_read_org(organization_id));
create policy cats_write on public.categories for all to authenticated
  using (public.can_manage_org(organization_id)) with check (public.can_manage_org(organization_id));

create policy prods_select on public.products for select to authenticated
  using (public.can_read_org(organization_id));
create policy prods_write on public.products for all to authenticated
  using (public.can_manage_org(organization_id)) with check (public.can_manage_org(organization_id));

-- riwayat stok & transaksi: hanya baca; penulisan lewat fungsi RPC di bawah
create policy sm_select on public.stock_movements for select to authenticated
  using (public.can_read_org(organization_id));
create policy tx_select on public.transactions for select to authenticated
  using (public.can_read_org(organization_id));
create policy ti_select on public.transaction_items for select to authenticated
  using (exists (select 1 from public.transactions t
                 where t.id = transaction_id and public.can_read_org(t.organization_id)));

-- ── 4. Cabut hak berlebih ──
revoke all on all tables in schema public from anon;
revoke insert, update, delete on public.stock_movements, public.transactions, public.transaction_items from authenticated;

-- ── 5. Fungsi RPC baru (parameter yang bisa dipalsukan dihapus) ──
drop function if exists public.adjust_stock(uuid, integer, text, uuid);
drop function if exists public.create_transaction(uuid, jsonb, numeric);
drop function if exists public.create_organization(text);

-- Internal: tanpa cek akses, TIDAK bisa dipanggil langsung oleh client.
create or replace function public._adjust_stock_internal(
  p_product_id uuid, p_change integer, p_notes text, p_user_id uuid
) returns void
language plpgsql security definer set search_path = public as $$
declare v_org uuid;
begin
  update public.products
     set stock = stock + p_change, updated_at = now()
   where id = p_product_id and stock + p_change >= 0
  returning organization_id into v_org;
  if not found then
    raise exception 'Stok tidak cukup atau produk tidak ditemukan';
  end if;

  insert into public.stock_movements (product_id, organization_id, "change", notes, performed_by)
  values (p_product_id, v_org, p_change, p_notes, p_user_id);
end $$;

-- Penyesuaian stok manual: hanya admin organisasi pemilik produk / super admin.
create or replace function public.adjust_stock(
  p_product_id uuid, p_change integer, p_notes text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare v_org uuid;
begin
  if auth.uid() is null then raise exception 'Tidak terautentikasi'; end if;
  if p_change is null or p_change = 0 then raise exception 'Perubahan stok tidak boleh 0'; end if;

  select organization_id into v_org from public.products where id = p_product_id;
  if not found then raise exception 'Produk tidak ditemukan'; end if;
  if not public.can_manage_org(v_org) then raise exception 'Tidak berwenang mengubah stok ini'; end if;

  perform public._adjust_stock_internal(p_product_id, p_change, p_notes, auth.uid());
end $$;

-- Transaksi POS: harga dari tabel products, kasir = pemanggil, satu organisasi per transaksi.
-- p_items: [{"product_id": "...", "quantity": 2}, ...]
create or replace function public.create_transaction(
  p_items jsonb, p_payment_amount numeric
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid;
  v_total numeric := 0;
  v_change numeric;
  v_tx uuid;
  r record;
  v_prod record;
begin
  if v_uid is null then raise exception 'Tidak terautentikasi'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Item transaksi kosong';
  end if;

  -- Pass 1: validasi, kunci baris produk, hitung total dari harga database.
  for r in
    select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::integer) as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if r.product_id is null or r.qty is null or r.qty <= 0 then
      raise exception 'Item atau jumlah tidak valid';
    end if;

    select id, organization_id, price, active into v_prod
      from public.products where id = r.product_id for update;
    if not found then raise exception 'Produk tidak ditemukan'; end if;
    if not v_prod.active then raise exception 'Produk tidak aktif'; end if;

    if v_org is null then v_org := v_prod.organization_id;
    elsif v_org <> v_prod.organization_id then
      raise exception 'Semua item dalam satu transaksi harus dari organisasi yang sama';
    end if;

    v_total := v_total + v_prod.price * r.qty;
  end loop;

  if not public.can_read_org(v_org) then raise exception 'Tidak berwenang bertransaksi untuk organisasi ini'; end if;
  if p_payment_amount is null or p_payment_amount < v_total then
    raise exception 'Pembayaran kurang dari total';
  end if;
  v_change := p_payment_amount - v_total;

  insert into public.transactions (organization_id, cashier_id, total_amount, payment_amount, change_given, status)
  values (v_org, v_uid, v_total, p_payment_amount, v_change, 'completed')
  returning id into v_tx;

  -- Pass 2: simpan item (harga dari database) dan kurangi stok.
  for r in
    select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::integer) as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    insert into public.transaction_items (transaction_id, product_id, quantity, unit_price)
    select v_tx, id, r.qty, price from public.products where id = r.product_id;

    perform public._adjust_stock_internal(r.product_id, -r.qty::integer, 'POS sale', v_uid);
  end loop;

  return v_tx;
end $$;

-- ── 6. Hak eksekusi: default Postgres memberi EXECUTE ke PUBLIC, jadi cabut eksplisit ──
revoke all on function public._adjust_stock_internal(uuid, integer, text, uuid) from public, anon, authenticated;
revoke all on function public.adjust_stock(uuid, integer, text)       from public, anon;
revoke all on function public.create_transaction(jsonb, numeric)      from public, anon;
revoke all on function public.current_org_id()                        from public, anon;
revoke all on function public.is_super_admin()                        from public, anon;
revoke all on function public.can_read_org(uuid)                      from public, anon;
revoke all on function public.can_manage_org(uuid)                    from public, anon;

grant execute on function public.adjust_stock(uuid, integer, text)    to authenticated;
grant execute on function public.create_transaction(jsonb, numeric)   to authenticated;
grant execute on function public.current_org_id()                     to authenticated;
grant execute on function public.is_super_admin()                     to authenticated;
grant execute on function public.can_read_org(uuid)                   to authenticated;
grant execute on function public.can_manage_org(uuid)                 to authenticated;

-- ── 7. Peringatan: user Auth tanpa profil akan terkunci ──
do $$
declare n integer;
begin
  select count(*) into n from auth.users u
   where not exists (select 1 from public.profiles p where p.id = u.id);
  if n > 0 then
    raise notice '% user Auth belum punya baris di public.profiles dan tidak akan melihat data. Lihat contoh insert di bagian atas file ini.', n;
  end if;
end $$;

commit;
