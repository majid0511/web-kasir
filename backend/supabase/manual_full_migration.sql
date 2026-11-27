-- ============================================================================
-- Wahidiyah Store - Full Manual Migration for Supabase Web SQL Editor
-- Cara pakai:
-- 1. Buka Dashboard Supabase -> SQL Editor -> New Query
-- 2. Copy-paste seluruh isi file ini, lalu klik Run
-- 3. (Opsional) Jalankan seed_test_data.sql jika butuh data contoh
-- ============================================================================

-- 1. Organizations
CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Profiles (metadata role & organisasi user)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'cashier')),
    organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Categories
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Products
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    sku TEXT,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    active BOOLEAN NOT NULL DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Stock Movements
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    "change" INTEGER NOT NULL,
    notes TEXT,
    performed_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. Transactions
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    cashier_id UUID NOT NULL REFERENCES auth.users(id),
    total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    payment_amount NUMERIC(12,2) NOT NULL CHECK (payment_amount >= 0),
    change_given NUMERIC(12,2) NOT NULL CHECK (change_given >= 0),
    status TEXT NOT NULL CHECK (status IN ('completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. Transaction Items
CREATE TABLE IF NOT EXISTS public.transaction_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    total_price NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_categories_org ON public.categories(organization_id);
CREATE INDEX IF NOT EXISTS idx_products_org ON public.products(organization_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON public.stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_transactions_org ON public.transactions(organization_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_tx ON public.transaction_items(transaction_id);

-- ============================================================================
-- RPC Functions
-- ============================================================================

DROP FUNCTION IF EXISTS public.create_organization(TEXT);
CREATE OR REPLACE FUNCTION public.create_organization(p_name TEXT)
RETURNS TABLE (
    id UUID,
    name TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    INSERT INTO public.organizations (name)
    VALUES (create_organization.name)
    RETURNING organizations.id, organizations.name, organizations.created_at, organizations.updated_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.adjust_stock(
    p_product_id UUID,
    p_change INTEGER,
    p_notes TEXT,
    p_user_id UUID
) RETURNS VOID AS $$
DECLARE
    v_org_id UUID;
BEGIN
    SELECT organization_id INTO v_org_id
    FROM public.products
    WHERE id = p_product_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product not found';
    END IF;

    UPDATE public.products
    SET stock = stock + p_change,
        updated_at = now()
    WHERE id = p_product_id AND (stock + p_change) >= 0;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient stock or product not found';
    END IF;

    INSERT INTO public.stock_movements (
        product_id, organization_id, "change", notes, performed_by, created_at
    ) VALUES (
        p_product_id, v_org_id, p_change, p_notes, p_user_id, now()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.create_transaction(
    p_cashier_id UUID,
    p_items JSONB,
    p_payment_amount NUMERIC
) RETURNS VOID AS $$
DECLARE
    v_total NUMERIC := 0;
    v_change NUMERIC;
    v_org_id UUID;
    v_transaction_id UUID;
    item RECORD;
BEGIN
    IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Transaction items cannot be empty';
    END IF;

    FOR item IN SELECT * FROM jsonb_to_recordset(p_items) AS (
        product_id UUID,
        quantity INTEGER,
        unit_price NUMERIC
    ) LOOP
        v_total := v_total + (item.unit_price * item.quantity);
    END LOOP;

    IF p_payment_amount < v_total THEN
        RAISE EXCEPTION 'Payment amount less than total';
    END IF;
    v_change := p_payment_amount - v_total;

    SELECT organization_id INTO v_org_id
    FROM public.products
    WHERE id = (p_items->0->>'product_id')::UUID;

    IF v_org_id IS NULL THEN
        RAISE EXCEPTION 'Unable to determine organization for transaction';
    END IF;

    INSERT INTO public.transactions (
        organization_id, cashier_id, total_amount, payment_amount, change_given, status
    ) VALUES (
        v_org_id, p_cashier_id, v_total, p_payment_amount, v_change, 'completed'
    )
    RETURNING id INTO v_transaction_id;

    FOR item IN SELECT * FROM jsonb_to_recordset(p_items) AS (
        product_id UUID,
        quantity INTEGER,
        unit_price NUMERIC
    ) LOOP
        INSERT INTO public.transaction_items (
            transaction_id, product_id, quantity, unit_price
        ) VALUES (
            v_transaction_id, item.product_id, item.quantity, item.unit_price
        );

        PERFORM public.adjust_stock(item.product_id, -item.quantity, 'POS sale', p_cashier_id);
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Permissions & Row Level Security (RLS)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT, INSERT ON public.stock_movements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transaction_items TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_stock(UUID, INTEGER, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transaction(UUID, JSONB, NUMERIC) TO authenticated;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;

-- shortcut: broad authenticated access, tighten per-organization/role policies before multi-tenant production
DROP POLICY IF EXISTS "authenticated_all_organizations" ON public.organizations;
CREATE POLICY "authenticated_all_organizations" ON public.organizations FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_all_profiles" ON public.profiles;
CREATE POLICY "authenticated_all_profiles" ON public.profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_all_categories" ON public.categories;
CREATE POLICY "authenticated_all_categories" ON public.categories FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_all_products" ON public.products;
CREATE POLICY "authenticated_all_products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_all_stock_movements" ON public.stock_movements;
CREATE POLICY "authenticated_all_stock_movements" ON public.stock_movements FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_all_transactions" ON public.transactions;
CREATE POLICY "authenticated_all_transactions" ON public.transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_all_transaction_items" ON public.transaction_items;
CREATE POLICY "authenticated_all_transaction_items" ON public.transaction_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
