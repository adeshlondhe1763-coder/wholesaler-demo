-- Factual product descriptions for the 30 current products in public.products.
-- Review alongside review_notes.md and run manually after 20261211_product_descriptions.sql.

begin;

-- 1. Arnica Montana (30C dilution, SBL, 30 ml)
update public.products
set
  description_en = 'Arnica Montana 30C is a liquid homeopathic dilution made from the Arnica montana plant. This 30C potency comes in a 30 ml bottle from SBL.',
  description_mr = 'Arnica Montana 30C हे Arnica montana वनस्पतीपासून बनवलेले द्रव होमिओपॅथिक डायल्युशन आहे. SBL कंपनीची ही 30C पोटेन्सी 30 ml बाटलीत मिळते.'
where id = 1;

-- 2. Arnica Montana (200C dilution, SBL, 30 ml)
update public.products
set
  description_en = 'Arnica Montana 200C is a higher-potency liquid dilution prepared from the Arnica montana plant through 200 centesimal steps. Supplied by SBL in a 30 ml bottle.',
  description_mr = 'Arnica Montana 200C हे Arnica montana वनस्पतीपासून 200 टप्प्यांत तयार केलेले अधिक पोटेन्सीचे द्रव डायल्युशन आहे. हे SBL तर्फे 30 ml बाटलीत मिळते.'
where id = 2;

-- 3. Belladonna (30C dilution, SBL, 30 ml)
update public.products
set
  description_en = 'Belladonna 30C is a liquid homeopathic dilution prepared from the Atropa belladonna plant. Supplied by SBL in a 30 ml bottle.',
  description_mr = 'Belladonna 30C हे Atropa belladonna वनस्पतीपासून तयार केलेले द्रव होमिओपॅथिक डायल्युशन आहे. हे SBL कंपनीचे 30 ml बाटलीत मिळते.'
where id = 3;

-- 4. Nux Vomica (30C dilution, Bakson, 30 ml)
update public.products
set
  description_en = 'Nux Vomica 30C is a liquid homeopathic dilution made from Strychnos nux-vomica seeds. Sold by Bakson in a 30 ml bottle.',
  description_mr = 'Nux Vomica 30C हे Strychnos nux-vomica झाडाच्या बियांपासून बनवलेले द्रव डायल्युशन आहे. हे Bakson कंपनीचे 30 ml बाटलीत मिळते.'
where id = 4;

-- 5. Pulsatilla (200C dilution, Bakson, 30 ml)
update public.products
set
  description_en = 'Pulsatilla 200C is a plant-based liquid homeopathic dilution prepared from Pulsatilla nigricans. Supplied by Bakson in a 30 ml bottle.',
  description_mr = 'Pulsatilla 200C हे Pulsatilla nigricans वनस्पतीपासून बनवलेले द्रव होमिओपॅथिक डायल्युशन आहे. हे Bakson तर्फे 30 ml बाटलीत मिळते.'
where id = 5;

-- 6. Rhus Toxicodendron (30C dilution, NewLife, 30 ml)
update public.products
set
  description_en = 'Rhus Toxicodendron 30C is a liquid homeopathic dilution prepared from Toxicodendron radicans leaves. Sold by NewLife in a 30 ml bottle.',
  description_mr = 'Rhus Toxicodendron 30C हे Toxicodendron radicans वनस्पतीच्या पानांपासून तयार केलेले द्रव डायल्युशन आहे. हे NewLife कंपनीचे 30 ml बाटलीत मिळते.'
where id = 6;

-- 7. Calcarea Carbonica (200C dilution, Adven, 30 ml)
update public.products
set
  description_en = 'Calcarea Carbonica 200C is a liquid homeopathic dilution made from natural calcium carbonate obtained from oyster shell. Supplied by Adven in a 30 ml bottle.',
  description_mr = 'Calcarea Carbonica 200C हे शिंपल्यातील नैसर्गिक कॅल्शियम कार्बोनेटपासून बनवलेले द्रव डायल्युशन आहे. हे Adven कंपनीचे 30 ml बाटलीत मिळते.'
where id = 7;

-- 8. Sulphur (30C dilution, Wheezal, 30 ml)
update public.products
set
  description_en = 'Sulphur 30C is a mineral-based liquid homeopathic dilution prepared from elemental sulphur. Sold by Wheezal in a 30 ml bottle.',
  description_mr = 'Sulphur 30C हे शुद्ध खनिज गंधकापासून तयार केलेले द्रव होमिओपॅथिक डायल्युशन आहे. हे Wheezal कंपनीचे 30 ml बाटलीत मिळते.'
where id = 8;

-- 9. Bryonia Alba (30C dilution, SBL, 30 ml)
update public.products
set
  description_en = 'Bryonia Alba 30C is a plant-derived liquid homeopathic dilution prepared from Bryonia alba root. Supplied by SBL in a 30 ml bottle.',
  description_mr = 'Bryonia Alba 30C हे Bryonia alba वनस्पतीच्या मुळापासून बनवलेले द्रव डायल्युशन आहे. हे SBL कंपनीचे 30 ml बाटलीत मिळते.'
where id = 9;

-- 10. Lycopodium (200C dilution, Bakson, 30 ml)
update public.products
set
  description_en = 'Lycopodium 200C is a liquid homeopathic dilution made from Lycopodium clavatum spores. Sold by Bakson in a 30 ml bottle.',
  description_mr = 'Lycopodium 200C हे Lycopodium clavatum वनस्पतीच्या बीजाणूंपासून तयार केलेले द्रव डायल्युशन आहे. हे Bakson कंपनीचे 30 ml बाटलीत मिळते.'
where id = 10;

-- 11. Arnica Montana (Q mother tincture, SBL, 30 ml)
update public.products
set
  description_en = 'Arnica Montana Q is a concentrated liquid mother tincture extracted directly from the Arnica montana plant. Supplied by SBL in a 30 ml bottle.',
  description_mr = 'Arnica Montana Q हे Arnica montana वनस्पतीपासून थेट तयार केलेले घट्ट द्रव मदर टिंक्चर आहे. हे SBL कंपनीचे 30 ml बाटलीत मिळते.'
where id = 11;

-- 12. Calendula (Q mother tincture, SBL, 30 ml)
update public.products
set
  description_en = 'Calendula Q is a liquid mother tincture extracted from the Calendula officinalis plant. Sold by SBL in a 30 ml bottle.',
  description_mr = 'Calendula Q हे Calendula officinalis वनस्पतीपासून तयार केलेले द्रव मदर टिंक्चर आहे. हे SBL कंपनीचे 30 ml बाटलीत मिळते.'
where id = 12;

-- 13. Berberis Vulgaris (Q mother tincture, Bakson, 30 ml)
update public.products
set
  description_en = 'Berberis Vulgaris Q is a liquid mother tincture prepared from Berberis vulgaris root bark. Supplied by Bakson in a 30 ml bottle.',
  description_mr = 'Berberis Vulgaris Q हे Berberis vulgaris झाडाच्या मुळाच्या सालीपासून बनवलेले मदर टिंक्चर आहे. हे Bakson कंपनीचे 30 ml बाटलीत मिळते.'
where id = 13;

-- 14. Ocimum Sanctum (Q mother tincture, NewLife, 30 ml)
update public.products
set
  description_en = 'Ocimum Sanctum Q is a liquid mother tincture extracted from the Ocimum sanctum (tulsi) plant. Sold by NewLife in a 30 ml bottle.',
  description_mr = 'Ocimum Sanctum Q हे तुळशीच्या (Ocimum sanctum) वनस्पतीपासून तयार केलेले द्रव मदर टिंक्चर आहे. हे NewLife कंपनीचे 30 ml बाटलीत मिळते.'
where id = 14;

-- 15. Thuja Occidentalis (Q mother tincture, Adven, 30 ml)
update public.products
set
  description_en = 'Thuja Occidentalis Q is a liquid mother tincture prepared from Thuja occidentalis leaves and twigs. Supplied by Adven in a 30 ml bottle.',
  description_mr = 'Thuja Occidentalis Q हे Thuja occidentalis झाडाची पाने व फांद्यांपासून बनवलेले मदर टिंक्चर आहे. हे Adven कंपनीचे 30 ml बाटलीत मिळते.'
where id = 15;

-- 16. Hydrastis (Q mother tincture, Wheezal, 30 ml)
update public.products
set
  description_en = 'Hydrastis Q is a liquid mother tincture prepared from Hydrastis canadensis root. Sold by Wheezal in a 30 ml bottle.',
  description_mr = 'Hydrastis Q हे Hydrastis canadensis वनस्पतीच्या मुळापासून तयार केलेले मदर टिंक्चर आहे. हे Wheezal कंपनीचे 30 ml बाटलीत मिळते.'
where id = 16;

-- 17. Calcarea Phosphorica (6X biochemic tablets, SBL, 25 g)
update public.products
set
  description_en = 'Calcarea Phosphorica 6X consists of biochemic tissue-salt tablets made from calcium phosphate. Supplied by SBL in a 25 g pack.',
  description_mr = 'Calcarea Phosphorica 6X या कॅल्शियम फॉस्फेट या खनिजापासून तयार केलेल्या बायोकेमिक गोळ्या आहेत. या SBL कंपनीच्या 25 g पॅकमध्ये मिळतात.'
where id = 17;

-- 18. Ferrum Phosphoricum (6X biochemic tablets, SBL, 25 g)
update public.products
set
  description_en = 'Ferrum Phosphoricum 6X consists of biochemic tissue-salt tablets prepared from iron phosphate. Sold by SBL in a 25 g pack.',
  description_mr = 'Ferrum Phosphoricum 6X या आयर्न फॉस्फेट या खनिजापासून बनवलेल्या बायोकेमिक गोळ्या आहेत. या SBL कंपनीच्या 25 g पॅकमध्ये मिळतात.'
where id = 18;

-- 19. Natrum Muriaticum (6X biochemic tablets, Bakson, 25 g)
update public.products
set
  description_en = 'Natrum Muriaticum 6X consists of biochemic tissue-salt tablets prepared from purified sodium chloride. Supplied by Bakson in a 25 g pack.',
  description_mr = 'Natrum Muriaticum 6X या शुद्ध सोडियम क्लोराईडपासून तयार केलेल्या बायोकेमिक गोळ्या आहेत. या Bakson कंपनीच्या 25 g पॅकमध्ये मिळतात.'
where id = 19;

-- 20. Kali Phosphoricum (6X biochemic tablets, NewLife, 25 g)
update public.products
set
  description_en = 'Kali Phosphoricum 6X consists of biochemic tissue-salt tablets made from potassium phosphate. Sold by NewLife in a 25 g pack.',
  description_mr = 'Kali Phosphoricum 6X या पोटॅशियम फॉस्फेट या खनिजापासून बनवलेल्या बायोकेमिक गोळ्या आहेत. या NewLife कंपनीच्या 25 g पॅकमध्ये मिळतात.'
where id = 20;

-- 21. Silicea (12X biochemic tablets, Adven, 25 g)
update public.products
set
  description_en = 'Silicea 12X consists of biochemic tissue-salt tablets prepared from pure mineral silica. Supplied by Adven in a 25 g pack.',
  description_mr = 'Silicea 12X या शुद्ध खनिज सिलिकापासून तयार केलेल्या बायोकेमिक गोळ्या आहेत. या Adven कंपनीच्या 25 g पॅकमध्ये मिळतात.'
where id = 21;

-- 22. Magnesia Phosphorica (6X biochemic tablets, Wheezal, 25 g)
update public.products
set
  description_en = 'Magnesia Phosphorica 6X consists of biochemic tissue-salt tablets prepared from magnesium phosphate. Sold by Wheezal in a 25 g pack.',
  description_mr = 'Magnesia Phosphorica 6X या मॅग्नेशियम फॉस्फेट या खनिजापासून बनवलेल्या बायोकेमिक गोळ्या आहेत. या Wheezal कंपनीच्या 25 g पॅकमध्ये मिळतात.'
where id = 22;

-- 23. Calendula Ointment (SBL, 25 g)
update public.products
set
  description_en = 'Calendula Ointment is an ointment preparation for external application. It is supplied by SBL in a 25 g pack.',
  description_mr = 'Calendula Ointment हे बाहेरून लावण्यासाठी असलेले मलम आहे. हे SBL कंपनीच्या 25 g पॅकमध्ये मिळते.'
where id = 23;

-- 24. Arnica Ointment (Bakson, 25 g)
update public.products
set
  description_en = 'Arnica Ointment is an ointment preparation for external application. It is sold by Bakson in a 25 g pack.',
  description_mr = 'Arnica Ointment हे बाहेरून लावण्यासाठी असलेले मलम आहे. हे Bakson कंपनीच्या 25 g पॅकमध्ये मिळते.'
where id = 24;

-- 25. Arnica Hair Oil (SBL, 100 ml)
update public.products
set
  description_en = 'Arnica Hair Oil is an external-use hair oil product supplied by SBL in a 100 ml bottle.',
  description_mr = 'Arnica Hair Oil हे बाहेरून लावण्यासाठी असलेले केसांचे तेल आहे. हे SBL कंपनीचे 100 ml बाटलीत मिळते.'
where id = 25;

-- 26. Alfalfa Tonic (SBL, 450 ml)
update public.products
set
  description_en = 'Alfalfa Tonic is a liquid tonic preparation supplied by SBL in a 450 ml bottle.',
  description_mr = 'Alfalfa Tonic हे SBL कंपनीचे 450 ml बाटलीत मिळणारे द्रव टॉनिक आहे.'
where id = 26;

-- 27-30. Demo placeholder items left NULL
update public.products set description_en = null, description_mr = null where id = 27;
update public.products set description_en = null, description_mr = null where id = 28;
update public.products set description_en = null, description_mr = null where id = 29;
update public.products set description_en = null, description_mr = null where id = 30;

commit;

select
  id,
  name,
  (description_en is not null and btrim(description_en) <> '') as has_description_en,
  (description_mr is not null and btrim(description_mr) <> '') as has_description_mr
from public.products
order by id;
