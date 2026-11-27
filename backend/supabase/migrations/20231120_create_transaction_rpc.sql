-- Migration: create_transaction RPC (PostgreSQL function)
-- Handles POS transaction creation, stock deduction, and audit.

CREATE OR REPLACE FUNCTION public.create_transaction(
    p_cashier_id UUID,
    p_items JSONB, -- array of objects {product_id, quantity, unit_price}
    p_payment_amount NUMERIC
) RETURNS VOID AS $$
DECLARE
    v_total NUMERIC := 0;
    v_change NUMERIC;
    v_org_id UUID;
    v_transaction_id UUID;
    item RECORD;
BEGIN
    -- Calculate total amount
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

    -- Assume all items belong to the same organization; fetch from first product
    SELECT organization_id INTO v_org_id FROM public.products WHERE id = (p_items->0->>'product_id')::UUID;
    IF v_org_id IS NULL THEN
        RAISE EXCEPTION 'Unable to determine organization for transaction';
    END IF;

    -- Insert transaction
    INSERT INTO public.transactions (
        organization_id, cashier_id, total_amount, payment_amount, change_given, status
    ) VALUES (v_org_id, p_cashier_id, v_total, p_payment_amount, v_change, 'completed')
    RETURNING id INTO v_transaction_id;

    -- Insert items and adjust stock
    FOR item IN SELECT * FROM jsonb_to_recordset(p_items) AS (
        product_id UUID,
        quantity INTEGER,
        unit_price NUMERIC
    ) LOOP
        INSERT INTO public.transaction_items (
            transaction_id, product_id, quantity, unit_price
        ) VALUES (v_transaction_id, item.product_id, item.quantity, item.unit_price);

        -- Deduct stock (negative change)
        PERFORM public.adjust_stock(item.product_id, -item.quantity, 'POS sale', p_cashier_id);
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.create_transaction(UUID, JSONB, NUMERIC) TO anon, authenticated;
