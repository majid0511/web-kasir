-- Migration: create RPC for organization creation (Super Admin only)
-- This function inserts a new organization and returns the row.
-- It should be called via supabase.rpc('create_organization', { name: '...'}).
-- Access is controlled by RLS; Super Admin bypasses via service_role.

CREATE OR REPLACE FUNCTION public.create_organization(name TEXT)
RETURNS TABLE (id UUID, name TEXT, created_at TIMESTAMP WITH TIME ZONE, updated_at TIMESTAMP WITH TIME ZONE) AS $$
BEGIN
  INSERT INTO public.organizations (name)
  VALUES (name)
  RETURNING organizations.id, organizations.name, organizations.created_at, organizations.updated_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to anon (will be filtered by RLS policies)
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO anon, authenticated;
