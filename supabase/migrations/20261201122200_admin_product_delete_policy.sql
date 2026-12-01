CREATE OR REPLACE FUNCTION public.is_product_delete_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins AS admin_user
    WHERE lower(admin_user.email) = lower(auth.jwt() ->> 'email')
      AND lower(admin_user.role) IN ('admin', 'superadmin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_product_delete_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_product_delete_admin() TO authenticated;

DROP POLICY IF EXISTS admin_can_delete_cards ON public.cards;
CREATE POLICY admin_can_delete_cards
ON public.cards
FOR DELETE
TO authenticated
USING (public.is_product_delete_admin());

DROP POLICY IF EXISTS admin_can_delete_templates ON public."templetDesign";
CREATE POLICY admin_can_delete_templates
ON public."templetDesign"
FOR DELETE
TO authenticated
USING (public.is_product_delete_admin());
