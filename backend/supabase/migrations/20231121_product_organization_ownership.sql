-- Migration: Add product description and enforce organization-based ownership with RLS
-- Reuses existing organizations, categories, products tables. No data is deleted or reset.

-- 1. Add description column to products (if not exists)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description TEXT;

-- 2. Enable Row Level Security on ownership-related tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;

-- 3. Remove prior broad policies if present (idempotent)
DROP POLICY IF EXISTS "authenticated_all_organizations" ON public.organizations;
DROP POLICY IF EXISTS "authenticated_all_categories" ON public.categories;
DROP POLICY IF EXISTS "authenticated_all_products" ON public.products;
DROP POLICY IF EXISTS "authenticated_all_stock_movements" ON public.stock_movements;
DROP POLICY IF EXISTS "authenticated_all_transactions" ON public.transactions;
DROP POLICY IF EXISTS "authenticated_all_transaction_items" ON public.transaction_items;

-- 4. Organizations: authenticated can read; only super_admin can manage
CREATE POLICY "orgs_select_authenticated" ON public.organizations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "orgs_manage_super_admin" ON public.organizations
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'));

-- 5. Categories: authenticated can read; org members and super_admin can manage
CREATE POLICY "cats_select_authenticated" ON public.categories
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "cats_manage_org_members" ON public.categories
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND (role = 'super_admin' OR organization_id = categories.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND (role = 'super_admin' OR organization_id = categories.organization_id)
    )
  );

-- 6. Products: authenticated can read; org members and super_admin can manage
CREATE POLICY "prods_select_authenticated" ON public.products
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "prods_manage_org_members" ON public.products
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND (role = 'super_admin' OR organization_id = products.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND (role = 'super_admin' OR organization_id = products.organization_id)
    )
  );

-- 7. Stock movements: org-scoped
CREATE POLICY "sm_select_authenticated" ON public.stock_movements
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "sm_manage_org_members" ON public.stock_movements
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND (role = 'super_admin' OR organization_id = stock_movements.organization_id)
    )
  );

-- 8. Transactions: org-scoped
CREATE POLICY "tx_select_authenticated" ON public.transactions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "tx_manage_org_members" ON public.transactions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND (role = 'super_admin' OR organization_id = transactions.organization_id)
    )
  );

-- 9. Transaction items: org-scoped via parent transaction
CREATE POLICY "ti_select_authenticated" ON public.transaction_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "ti_manage_org_members" ON public.transaction_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      JOIN public.transactions t ON t.id = transaction_items.transaction_id
      WHERE p.id = auth.uid()
      AND (p.role = 'super_admin' OR p.organization_id = t.organization_id)
    )
  );