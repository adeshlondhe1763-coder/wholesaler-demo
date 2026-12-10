# Product Description Review Notes

Review these items before running `product_descriptions.sql`:

## 1. Branded Formulations (Source / Full Composition Omitted)
Because full ingredient lists and bases are not stored in the `products` table, only the form, pack size, and brand are stated:

- **id 23 — Calendula Ointment (SBL, 25 g)**: Base composition (e.g. paraffin/petrolatum or additional extracts) is not listed in the database; omitted ingredients.
- **id 24 — Arnica Ointment (Bakson, 25 g)**: Base composition and exact extract percentage are not listed in the database; omitted ingredients.
- **id 25 — Arnica Hair Oil (SBL, 100 ml)**: Carrier oils and additional herbal ingredients vary by product line and are not in the database; omitted ingredients.
- **id 26 — Alfalfa Tonic (SBL, 450 ml)**: Multi-ingredient branded tonic; full list of extracts/salts is not in the database, so only form, size, and brand are stated.

## 2. Demo Products (Left `NULL`)
- **id 27 — Cough Syrup (Demo)** (Wheezal, 100 ml): Left `NULL`.
- **id 28 — Calcium Tonic (Demo)** (NewLife, 200 ml): Left `NULL`.
- **id 29 — Eye Drops (Demo)** (Adven, 10 ml): Left `NULL`.
- **id 30 — Ear Drops (Demo)** (Bakson, 10 ml): Left `NULL`.

## 3. Botanical / Marathi Wording to Double-Check
- **id 6 — Rhus Toxicodendron**: Described with *Toxicodendron radicans* leaves (modern botanical synonym for *Rhus toxicodendron*); confirm if you prefer writing *Rhus toxicodendron* on the label.
- **id 14 — Ocimum Sanctum**: Described with *Ocimum sanctum* (tulsi).
- **All Marathi rows (id 1–26)**: Marathi phrasing was written directly for natural reading (without `[CHECK MARATHI]` markers); please verify the Marathi wording before publishing.
