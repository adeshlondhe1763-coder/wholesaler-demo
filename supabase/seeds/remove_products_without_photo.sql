-- ============================================================================
-- Removes all products that do not have a real product photo
-- (image_url IS NULL or blank).
-- Leaves all 921 photo-backed products intact:
--   Adven (109), Dr. Reckeweg & Co. GmbH (268), New Life (223), SBL (110), Wheezal (211).
-- ============================================================================

begin;

delete from public.products
where image_url is null or btrim(image_url) = '';

commit;
