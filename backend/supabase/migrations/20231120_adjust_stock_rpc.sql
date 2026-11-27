-- Migration: create adjust_stock RPC (PostgreSQL function)
-- Adjusts product stock atomically and logs the movement.

CREATE OR REPLACE FUNCTION public.adjust_stock(
    p_product_id UUID,
    p_change INTEGER,
    p_notes TEXT,
    p_user_id UUID
) RETURNS VOID AS $$
DECLARE
    v_org_id UUID;
BEGIN
    -- Get organization_id from product
    SELECT organization_id INTO v_org_id FROM public.products WHERE id = p_product_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product not found';
    END IF;

    -- Update stock (prevent negative stock)
    UPDATE public.products
    SET stock = stock + p_change,
        updated_at = now()
    WHERE id = p_product_id AND (stock + p_change) >= 0;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient stock or product not found';
    END IF;

    -- Insert into stock_movements
    INSERT INTO public.stock_movements (
        product_id,
        organization_id,
        "change",
        notes,
        performed_by,
        created_at
    ) VALUES (
        p_product_id,
        v_org_id,
        p_change,
        p_notes,
        p_user_id,
        now()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.adjust_stock(UUID, INTEGER, TEXT, UUID) TO anon, authenticated;
