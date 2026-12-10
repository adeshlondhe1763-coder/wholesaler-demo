-- Migration: add optional description_en and description_mr columns to public.products
-- Review and run manually in the Supabase SQL Editor.

alter table public.products
  add column if not exists description_en text,
  add column if not exists description_mr text;
