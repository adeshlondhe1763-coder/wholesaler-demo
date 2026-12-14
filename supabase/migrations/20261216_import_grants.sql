-- Grant table, sequence, and function privileges required by authenticated admins
-- for the Excel/CSV import and undo flow created in 20261213_import_readiness.sql.
-- Safe to re-run; RLS (public.is_admin()) still enforces admin-only access.

grant select, insert, update on table public.import_batches to authenticated;
grant select, insert on table public.import_batch_items to authenticated;

grant usage, select on sequence public.import_batches_id_seq to authenticated;
grant usage, select on sequence public.import_batch_items_id_seq to authenticated;

grant execute on function public.start_import_batch(text, text, text[], jsonb) to authenticated;
grant execute on function public.import_products_batch(bigint, jsonb, text[]) to authenticated;
grant execute on function public.import_stock_batch(bigint, jsonb) to authenticated;
grant execute on function public.undo_import_batch(bigint) to authenticated;

notify pgrst, 'reload schema';
