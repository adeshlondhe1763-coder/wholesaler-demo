-- ============================================================================
-- Update 1: Add 6 new products from Hair.pdf (Triple O Massage Oil + 5 Baby Care)
-- Update 2: Apply pack sizes & exact MRP prices from uploaded SBL price sheets
-- Supports both single-pack products and multi-pack pack_prices JSONB array.
-- Safe to re-run (idempotent).
-- ============================================================================

begin;

-- Ensure pack_prices column exists even if 20261217_pack_prices.sql was not yet run
alter table public.products
  add column if not exists pack_prices jsonb not null default '[]'::jsonb;

-- 1. Insert / update the 6 new products from Hair.pdf
insert into public.products
  (marg_code, name, brand, category, pack_size, potency, regular_price, pack_prices, in_stock, stock_status, image_url, description_en, description_mr)
values
  (E'SBL-PC-TRIPLE-O', E'Triple O Massage Oil', E'SBL', E'Ointments & Oils', E'100 ml / 300 ml', NULL, 0, '[]'::jsonb, true, 'in_stock', E'/products/triple-o-massage-oil.webp', E'Overview: SBL Triple O Massage Oil — Enriched herbal oil blend for body and muscle massage with Olive Oil, Sandalwood Oil, Basil Oil, Almond Oil, and herbal extracts.\nIndications: Skin nourishment, soothing muscles, nerves and circulation, dry skin complaints like eczema and psoriasis.\nDirections: Massage gently over skin and muscles as needed.\nPresentation: 100 ml / 300 ml\nComposition: Olive Oil, Sandalwood Oil, Basil Oil, Almond Oil, Vitamins A, B & E, Daru haldi, Haridra, Manjistha, Arjun, Kapoor', E'माहिती: SBL Triple O Massage Oil — ऑलिव्ह ऑइल, चंदन तेल, तुळस तेल, बदाम तेल आणि आयुर्वेदिक अर्कांनी समृद्ध मसाज ऑइल.\nउपयोग: त्वचेचे पोषण, स्नायूंना आराम, रक्ताभिसरण सुधारण्यासाठी आणि कोरड्या त्वचेसाठी उपयुक्त.\nवापरण्याची पद्धत: त्वचेवर आणि स्नायूंवर हलक्या हाताने मसाज करा.\nपॅकिंग: 100 ml / 300 ml\nघटक: Olive Oil, Sandalwood Oil, Basil Oil, Almond Oil, Vitamins A, B & E, Daru haldi, Haridra, Manjistha, Arjun, Kapoor'),
  (E'SBL-PC-BABY-SHAMPOO', E'Baby Care Shampoo', E'SBL', E'Personal Care', E'100 ml', NULL, 0, '[]'::jsonb, true, 'in_stock', E'/products/baby-care-shampoo.webp', E'Overview: SBL Baby Care Shampoo — Tearless, mild, dermatologically tested herbal baby shampoo with Tulsi and Shikakai (no parabens, no phthalates, no phenoxyethanol).\nIndications: Gentle daily cleansing for baby''s scalp and soft hair nourishment.\nDirections: Apply gently onto baby''s wet hair, lather softly, and rinse thoroughly with water.\nPresentation: 100 ml\nComposition: Tulsi, Shikakai herbal extracts', E'माहिती: SBL Baby Care Shampoo — तुळस आणि शिकाकाईयुक्त सौम्य, डोळ्यांत न झोंबणारे बेबी केअर शॅम्पू (पॅराबेन व थॅलेट्स-मुक्त).\nउपयोग: बाळाचे केस मऊ ठेवण्यासाठी आणि सौम्य स्वच्छतेसाठी.\nवापरण्याची पद्धत: बाळाच्या ओल्या केसांवर हलके लावून पाण्याने स्वच्छ धुवा.\nपॅकिंग: 100 ml\nघटक: Tulsi, Shikakai herbal extracts'),
  (E'SBL-PC-BABY-SOAP', E'Baby Care Soap', E'SBL', E'Personal Care', E'75 g', NULL, 0, '[]'::jsonb, true, 'in_stock', E'/products/baby-care-soap.webp', E'Overview: SBL Baby Care Soap — Hypoallergenic, clinically tested mild herbal baby bathing soap formulated with Tulsi, Neem, Turmeric, Sandalwood, and Aloe Vera.\nIndications: Keeps baby''s delicate skin cool, clean, and protected from irritation.\nDirections: Use gently during baby''s bath and rinse cleanly with water.\nPresentation: 75 g\nComposition: Tulsi, Neem, Turmeric, Sandalwood, Aloe Vera', E'माहिती: SBL Baby Care Soap — तुळस, कडुलिंब, हळद, चंदन आणि कोरफडयुक्त सौम्य बेबी केअर साबण.\nउपयोग: बाळाची नाजूक त्वचा थंड, स्वच्छ आणि निरोगी ठेवते.\nवापरण्याची पद्धत: बाळाला आंघोळ घालताना सौम्यपणे वापरा.\nपॅकिंग: 75 g\nघटक: Tulsi, Neem, Turmeric, Sandalwood, Aloe Vera'),
  (E'SBL-PC-BABY-OIL', E'Baby Care Massage Oil', E'SBL', E'Personal Care', E'100 ml', NULL, 0, '[]'::jsonb, true, 'in_stock', E'/products/baby-care-massage-oil.webp', E'Overview: SBL Baby Care Massage Oil — 100% natural herbal oil blend formulated with Calendula, Jojoba, Olive, Almond, Aloe Vera, Neem, and Rosemary oils (paraben, mineral-oil & silicone free).\nIndications: Nourishes baby''s delicate skin and supports healthy muscle & bone strength during massage.\nDirections: Warm a small amount in palms and massage baby''s skin gently before bath or rest.\nPresentation: 100 ml\nComposition: Calendula, Jojoba, Olive, Almond, Aloe Vera, Neem, Rosemary oils', E'माहिती: SBL Baby Care Massage Oil — कॅलेंडुला, जोजोबा, ऑलिव्ह, बदाम, कोरफड, कडुलिंब व रोझमेरी तेलांपासून बनवलेले १००% नैसर्गिक बेबी मसाज ऑइल.\nउपयोग: बाळाच्या नाजूक त्वचेचे पोषण करणे आणि हाडे व स्नायू मजबूत ठेवण्यास मदत.\nवापरण्याची पद्धत: हातावर थोडे तेल घेऊन बाळाला हलक्या हाताने मसाज करा.\nपॅकिंग: 100 ml\nघटक: Calendula, Jojoba, Olive, Almond, Aloe Vera, Neem, Rosemary oils'),
  (E'SBL-PC-BABY-LOTION', E'Baby Care Lotion', E'SBL', E'Personal Care', E'100 ml', NULL, 0, '[]'::jsonb, true, 'in_stock', E'/products/baby-care-lotion.webp', E'Overview: SBL Baby Care Lotion — Non-greasy herbal baby moisturizing lotion made with Almond, Olive, Wheat germ, Neem, Sunflower & Sesame oils, Aloe Vera, and Tulsi (no mineral oil, parabens, or silicones).\nIndications: Daily moisturization, soothing dry or sensitive baby skin, and barrier protection against dryness.\nDirections: Apply gently over baby''s clean skin after bath.\nPresentation: 100 ml\nComposition: Almond oil, Olive oil, Wheat germ oil, Neem oil, Sunflower oil, Sesame oil, Aloe Vera, Tulsi', E'माहिती: SBL Baby Care Lotion — बदाम, ऑलिव्ह, कडुलिंब, सूर्यफूल, तीळ तेल, कोरफड व तुळसयुक्त न चिकटणारे बेबी केअर लोशन.\nउपयोग: बाळाची त्वचा मऊ व ओलसर ठेवते आणि कोरडेपणापासून संरक्षण करते.\nवापरण्याची पद्धत: आंघोळीनंतर बाळाच्या स्वच्छ त्वचेवर हलके लावा.\nपॅकिंग: 100 ml\nघटक: Almond oil, Olive oil, Wheat germ oil, Neem oil, Sunflower oil, Sesame oil, Aloe Vera, Tulsi'),
  (E'SBL-PC-BABY-POWDER', E'Baby Care Dusting Powder', E'SBL', E'Personal Care', E'100 g', NULL, 0, '[]'::jsonb, true, 'in_stock', E'/products/baby-care-dusting-powder.webp', E'Overview: SBL Baby Care Dusting Powder — Talc-free, paraben-free herbal baby powder enriched with Neem, Calendula, and natural Vitamin E.\nIndications: Keeps baby''s skin soft, dry, and comfortable while helping soothe nappy rash.\nDirections: Sprinkle lightly onto dry hands and apply gently to baby''s clean skin, avoiding face.\nPresentation: 100 g\nComposition: Neem, Calendula, Natural Vitamin E (Talc-free base)', E'माहिती: SBL Baby Care Dusting Powder — कडुलिंब, कॅलेंडुला आणि नैसर्गिक व्हिटॅमिन E युक्त टाल्क-मुक्त बेबी डस्टिंग पावडर.\nउपयोग: बाळाची त्वचा कोरडी, मऊ ठेवते आणि नॅपी रॅशपासून आराम देते.\nवापरण्याची पद्धत: स्वच्छ व कोरड्या त्वचेवर थोडी पावडर हलक्या हाताने लावा.\nपॅकिंग: 100 g\nघटक: Neem, Calendula, Natural Vitamin E (Talc-free base)')
on conflict (marg_code) where marg_code is not null do update set
  name = excluded.name,
  brand = excluded.brand,
  category = excluded.category,
  pack_size = excluded.pack_size,
  potency = null,
  image_url = coalesce(public.products.image_url, excluded.image_url),
  description_en = coalesce(public.products.description_en, excluded.description_en),
  description_mr = coalesce(public.products.description_mr, excluded.description_mr);

-- 2. Apply MRP prices and per-pack pricing for all 77 matched products
with price_data(marg_code, pack_size, regular_price, pack_prices) as (
  values
    (E'SBL-SPEC-BTRIM', E'30 ml', 225, '[]'::jsonb),
    (E'SBL-SPEC-CLEARSTONE-DROPS', E'30 ml', 180, '[]'::jsonb),
    (E'SBL-SPEC-DAMIAGRA', E'30 ml', 455, '[]'::jsonb),
    (E'SBL-SPEC-DIBONIL-DROPS', E'30 ml', 145, '[]'::jsonb),
    (E'SBL-SPEC-KALMEGH-DROPS', E'30 ml', 105, '[]'::jsonb),
    (E'SBL-SPEC-PROSTONUM', E'30 ml', 190, '[]'::jsonb),
    (E'SBL-SPEC-RELAXHED-DROPS', E'30 ml', 140, '[]'::jsonb),
    (E'SBL-SPEC-CONSTINIL', E'30 ml', 140, '[]'::jsonb),
    (E'SBL-SPEC-ACHENIL', E'30 ml', 115, '[]'::jsonb),
    (E'SBL-SPEC-VERTEFINE', E'30 ml', 165, '[]'::jsonb),
    (E'SBL-SPEC-WORMORID', E'30 ml', 145, '[]'::jsonb),
    (E'SBL-SPEC-ZEROGRYPE', E'30 ml', 85, '[]'::jsonb),
    (E'SBL-SPEC-RINSOUT', E'30 ml', 120, '[]'::jsonb),
    (E'SBL-SPEC-TONICARD', E'30 ml / 100 ml', 225, '[{"pack": "30 ml", "price": 225}, {"pack": "100 ml", "price": 460}]'::jsonb),
    (E'SBL-SPEC-DROPS-01', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-02', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-03', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-04', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-05', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-06', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-07', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-08', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-09', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-DROPS-10', E'30 ml', 195, '[]'::jsonb),
    (E'SBL-SPEC-ALFALFA-MALT', E'250 g / 450 g', 250, '[{"pack": "250 g", "price": 250}, {"pack": "450 g", "price": 390}]'::jsonb),
    (E'SBL-SPEC-ALFALFA-TONIC', E'115 ml / 180 ml / 500 ml', 140, '[{"pack": "115 ml", "price": 140}, {"pack": "180 ml", "price": 190}, {"pack": "500 ml", "price": 370}]'::jsonb),
    (E'SBL-SPEC-ALFALFA-SF', E'180 ml / 500 ml', 210, '[{"pack": "180 ml", "price": 210}, {"pack": "500 ml", "price": 395}]'::jsonb),
    (E'SBL-SPEC-ALFALFA-PAED', E'115 ml / 180 ml / 500 ml', 140, '[{"pack": "115 ml", "price": 140}, {"pack": "180 ml", "price": 190}, {"pack": "500 ml", "price": 410}]'::jsonb),
    (E'SBL-SPEC-CLEARSTONE-SYRUP', E'180 ml / 500 ml', 200, '[{"pack": "180 ml", "price": 200}, {"pack": "500 ml", "price": 375}]'::jsonb),
    (E'SBL-SPEC-FIVE-PHOS-SYRUP', E'115 ml / 500 ml', 140, '[{"pack": "115 ml", "price": 140}, {"pack": "500 ml", "price": 355}]'::jsonb),
    (E'SBL-SPEC-FERRUMSIP', E'115 ml / 180 ml / 500 ml', 135, '[{"pack": "115 ml", "price": 135}, {"pack": "180 ml", "price": 210}, {"pack": "500 ml", "price": 455}]'::jsonb),
    (E'SBL-SPEC-KALMEGH-SYRUP', E'115 ml / 180 ml / 500 ml', 125, '[{"pack": "115 ml", "price": 125}, {"pack": "180 ml", "price": 180}, {"pack": "500 ml", "price": 410}]'::jsonb),
    (E'SBL-SPEC-NIXOCID-SYRUP', E'115 ml / 180 ml / 500 ml', 130, '[{"pack": "115 ml", "price": 130}, {"pack": "180 ml", "price": 180}, {"pack": "500 ml", "price": 335}]'::jsonb),
    (E'SBL-SPEC-NIXOCID-SYRUP-SF', E'115 ml', 125, '[]'::jsonb),
    (E'SBL-SPEC-ORTHOMUV-SYRUP', E'180 ml / 500 ml', 185, '[{"pack": "180 ml", "price": 185}, {"pack": "500 ml", "price": 375}]'::jsonb),
    (E'SBL-SPEC-ORTHOMUV-SYRUP-SF', E'180 ml / 500 ml', 185, '[{"pack": "180 ml", "price": 185}, {"pack": "500 ml", "price": 375}]'::jsonb),
    (E'SBL-SPEC-STOBAL-PLUS', E'60 ml / 115 ml / 180 ml / 500 ml', 75, '[{"pack": "60 ml", "price": 75}, {"pack": "115 ml", "price": 125}, {"pack": "180 ml", "price": 190}, {"pack": "500 ml", "price": 330}]'::jsonb),
    (E'SBL-SPEC-LIV-T', E'115 ml / 180 ml / 500 ml', 125, '[{"pack": "115 ml", "price": 125}, {"pack": "180 ml", "price": 185}, {"pack": "500 ml", "price": 350}]'::jsonb),
    (E'SBL-SPEC-LIV-T-PAED', E'115 ml / 180 ml', 125, '[{"pack": "115 ml", "price": 125}, {"pack": "180 ml", "price": 190}]'::jsonb),
    (E'SBL-SPEC-UTROFYNE', E'115 ml / 180 ml / 500 ml', 125, '[{"pack": "115 ml", "price": 125}, {"pack": "180 ml", "price": 180}, {"pack": "500 ml", "price": 335}]'::jsonb),
    (E'SBL-SPEC-AFTABS', E'15 g / 25 g / 450 g', 95, '[{"pack": "15 g", "price": 95}, {"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-AT-TABS', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-DENTON', E'25 g', 155, '[]'::jsonb),
    (E'SBL-SPEC-DIBONIL-TAB', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-DYSMIN', E'25 g', 155, '[]'::jsonb),
    (E'SBL-SPEC-FP-TABS', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-FEMIN', E'25 g', 155, '[]'::jsonb),
    (E'SBL-SPEC-HOMEOCAL', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-NIXOCID-TAB', E'15 g / 25 g / 450 g', 95, '[{"pack": "15 g", "price": 95}, {"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 853}]'::jsonb),
    (E'SBL-SPEC-PELVORIN', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-PIMPLEX', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-PHYTOLACCA-TAB', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 1040}]'::jsonb),
    (E'SBL-SPEC-SCALPTONE', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-TONSILAT', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-RITEHITE', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-RELAXHED-TAB', E'15 g / 25 g / 450 g', 95, '[{"pack": "15 g", "price": 95}, {"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-SPEC-SLEEPTITE', E'25 g / 450 g', 155, '[{"pack": "25 g", "price": 155}, {"pack": "450 g", "price": 811}]'::jsonb),
    (E'SBL-PC-SNS-DRY', E'50 g / 100 g', 90, '[{"pack": "50 g", "price": 90}, {"pack": "100 g", "price": 145}]'::jsonb),
    (E'SBL-PC-NEEM-FW', E'50 ml / 100 ml', 100, '[{"pack": "50 ml", "price": 100}, {"pack": "100 ml", "price": 185}]'::jsonb),
    (E'SBL-PC-TALCUM', E'100 g', 90, '[]'::jsonb),
    (E'SBL-PC-CLEANFEEL', E'100 ml / 8 ml Sachet', 11, '[{"pack": "100 ml", "price": 175}, {"pack": "8 ml Sachet", "price": 11}]'::jsonb),
    (E'SBL-PC-GB-CREAM', E'30 g / 50 g', 80, '[{"pack": "30 g", "price": 80}, {"pack": "50 g", "price": 115}]'::jsonb),
    (E'SBL-PC-SUNSCREEN', E'50 ml', 230, '[]'::jsonb),
    (E'SBL-PC-GB-FACEWASH', E'100 ml / 200 ml', 145, '[{"pack": "100 ml", "price": 145}, {"pack": "200 ml", "price": 290}]'::jsonb),
    (E'SBL-SPEC-CINERARIA-10', E'5 ml / 10 ml', 80, '[{"pack": "5 ml", "price": 80}, {"pack": "10 ml", "price": 155}]'::jsonb),
    (E'SBL-SPEC-CINERARIA-EUPH', E'5 ml / 10 ml', 75, '[{"pack": "5 ml", "price": 75}, {"pack": "10 ml", "price": 135}]'::jsonb),
    (E'SBL-SPEC-EUPHRASIA-10', E'5 ml / 10 ml', 65, '[{"pack": "5 ml", "price": 65}, {"pack": "10 ml", "price": 105}]'::jsonb),
    (E'SBL-SPEC-MULLEIN-EAR', E'10 ml', 75, '[]'::jsonb),
    (E'SBL-PC-COCCONICA', E'100 ml', 215, '[]'::jsonb),
    (E'SBL-PC-JABORANDI-OIL', E'100 ml / 200 ml', 170, '[{"pack": "100 ml", "price": 170}, {"pack": "200 ml", "price": 290}]'::jsonb),
    (E'SBL-PC-JABORANDI-PLUS', E'100 ml / 200 ml', 210, '[{"pack": "100 ml", "price": 210}, {"pack": "200 ml", "price": 340}]'::jsonb),
    (E'SBL-PC-ARNICA-OIL', E'100 ml / 200 ml', 100, '[{"pack": "100 ml", "price": 100}, {"pack": "200 ml", "price": 175}]'::jsonb),
    (E'SBL-PC-ARNICA-FORT-OIL', E'100 ml / 200 ml', 160, '[{"pack": "100 ml", "price": 160}, {"pack": "200 ml", "price": 270}]'::jsonb),
    (E'SBL-PC-ARNICA-SHAMPOO', E'100 ml / 200 ml / 400 ml / 8 ml Sachet', 5, '[{"pack": "100 ml", "price": 120}, {"pack": "200 ml", "price": 185}, {"pack": "400 ml", "price": 270}, {"pack": "8 ml Sachet", "price": 5}]'::jsonb),
    (E'SBL-PC-ARNICA-SHAMP-COND', E'100 ml / 200 ml / 400 ml / 8 ml Sachet', 5, '[{"pack": "100 ml", "price": 120}, {"pack": "200 ml", "price": 195}, {"pack": "400 ml", "price": 300}, {"pack": "8 ml Sachet", "price": 5}]'::jsonb),
    (E'SBL-PC-JAB-SHAMPOO', E'100 ml / 200 ml / 400 ml / 8 ml Sachet', 5, '[{"pack": "100 ml", "price": 130}, {"pack": "200 ml", "price": 215}, {"pack": "400 ml", "price": 340}, {"pack": "8 ml Sachet", "price": 5}]'::jsonb),
    (E'SBL-PC-HAIR-COLOUR', E'8 g x 2', 55, '[]'::jsonb)
)
update public.products as p
set
  pack_size = d.pack_size,
  regular_price = d.regular_price,
  pack_prices = d.pack_prices,
  description_en = case
    when p.description_en ~ 'Presentation:[^\n]*'
      then regexp_replace(p.description_en, 'Presentation:[^\n]*', 'Presentation: ' || d.pack_size)
    else p.description_en
  end,
  description_mr = case
    when p.description_mr ~ 'पॅकिंग:[^\n]*'
      then regexp_replace(p.description_mr, 'पॅकिंग:[^\n]*', 'पॅकिंग: ' || d.pack_size)
    else p.description_mr
  end
from price_data as d
where p.marg_code = d.marg_code
  and p.deleted_at is null;

commit;

select count(*) as total_active_products,
       count(*) filter (where regular_price > 0) as with_price,
       count(*) filter (where jsonb_array_length(pack_prices) > 1) as multi_pack_priced,
       count(*) filter (where image_url is not null) as with_photo
from public.products
where deleted_at is null;
