-- Replaces previous demo products with the 12 SBL products from Final Products scans.
-- Note: regular_price is set to 0 ("Price on request" on the storefront) because the
-- scanned sheets do not list MRP prices; update prices anytime in /admin/products.
-- Run supabase/migrations/20261215_stock_status.sql first (also safe if run together).

begin;

alter table public.products
  add column if not exists stock_status text not null default 'in_stock';

alter table public.products
  add column if not exists description_en text;

alter table public.products
  add column if not exists description_mr text;

delete from public.products;

insert into public.products (
  name,
  brand,
  category,
  pack_size,
  potency,
  regular_price,
  in_stock,
  stock_status,
  stock_qty,
  image_url,
  description_en,
  description_mr
)
values
  (
    'Nixocid Tablets',
    'SBL',
    'Tablets',
    '25 gm / 450 gm',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/nixocid-tablets.webp',
    E'Overview: SBL''s Nixocid Tablets provide relief from burning sensation in the stomach and reduce gas formation, helping relieve signs and symptoms of heartburn, acidity, and flatulence.\nIndications: Heartburn, acidity, sour belching, gas formation, pain in the middle of the abdomen after eating or on an empty stomach, and nausea.\nDosage: Adults: 2 tablets, 3-4 times a day (in acute conditions: 2 tablets, 2-3 hourly) | Children: 1 tablet, 3-4 times a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 25 gm and 450 gm\nComposition: Natrum phosphoricum 3x, Robinia pseudacacia 3x, Carbo vegetabilis 3x, Lycopodium clavatum 3x',
    E'माहिती: SBL च्या Nixocid Tablets पोटात होणारी जळजळ, आंबट ढेकर आणि गॅस कमी करण्यास मदत करतात.\nउपयोग: छातीत व पोटात जळजळ, अ‍ॅसिडिटी, आंबट ढेकर, गॅस होणे, मळमळ व पोटाच्या मध्यभागी दुखणे.\nमात्रा: मोठे: २ गोळ्या, दिवसातून ३-४ वेळा (तीव्र त्रासात दर २-३ तासांनी २ गोळ्या) | लहान मुले: १ गोळी, दिवसातून ३-४ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: २५ ग्रॅम आणि ४५० ग्रॅम बाटली\nघटक: Natrum phosphoricum 3x, Robinia pseudacacia 3x, Carbo vegetabilis 3x, Lycopodium clavatum 3x'
  ),
  (
    'Nixocid Syrup',
    'SBL',
    'Tonics & Syrups',
    '115 ml / 500 ml',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/nixocid-syrup.webp',
    E'Overview: SBL''s Nixocid Syrup provides relief from burning sensation in the stomach and reduces gas formation, helping relieve signs and symptoms of heartburn, acidity, and flatulence.\nIndications: Heartburn, acidity, sour belching, gas formation, pain in the middle of the abdomen after eating or on an empty stomach, and nausea.\nDosage: Adults: 1 teaspoonful, 3-4 times a day | Children: ½ teaspoonful, 3-4 times a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 115 ml and 500 ml\nComposition: Natrum phosphoricum 3x, Robinia pseudacacia 3x, Carbo vegetabilis 3x, Lycopodium clavatum 3x',
    E'माहिती: SBL चा Nixocid Syrup पोटात होणारी जळजळ, आंबट ढेकर आणि गॅस कमी करण्यास मदत करतो.\nउपयोग: छातीत व पोटात जळजळ, अ‍ॅसिडिटी, आंबट ढेकर, गॅस होणे, मळमळ व पोटाच्या मध्यभागी दुखणे.\nमात्रा: मोठे: १ चमचा, दिवसातून ३-४ वेळा | लहान मुले: अर्धा चमचा, दिवसातून ३-४ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: ११५ मिली आणि ५०० मिली बाटली\nघटक: Natrum phosphoricum 3x, Robinia pseudacacia 3x, Carbo vegetabilis 3x, Lycopodium clavatum 3x'
  ),
  (
    'Ferrumsip Syrup',
    'SBL',
    'Tonics & Syrups',
    '115 ml / 180 ml / 500 ml',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/ferrumsip-syrup.webp',
    E'Overview: SBL''s Ferrumsip Syrup is a well-balanced homoeopathic iron tonic formulated to improve absorption of iron from food, increase haemoglobin, and remove debility.\nIndications: Anaemic condition, anaemia, during pregnancy and lactation, and due to heavy menstrual bleeding.\nDosage: Adults: 1 teaspoonful, 3-4 times a day | Children: ½ teaspoon 3-4 times a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 115 ml, 180 ml and 500 ml\nComposition: Ferrum phosphoricum 3x, Cinchona officinalis 3x, Kali phosphoricum 3x, Ferrum muriaticum 3x, Natrum phosphoricum 1x, Ferrum metallicum 3x',
    E'माहिती: SBL चा Ferrumsip Syrup अन्नातील लोह (Iron) शोषून घेण्यास मदत करणारा, हिमोग्लोबिन वाढवणारा आणि अशक्तपणा दूर करणारा होमिओपॅथिक आयर्न टॉनिक आहे.\nउपयोग: अ‍ॅनिमिया (रक्तक्षय), थकवा, गरोदरपण व स्तनपान काळात तसेच जास्त रक्तस्रावामुळे आलेला अशक्तपणा.\nमात्रा: मोठे: १ चमचा, दिवसातून ३-४ वेळा | लहान मुले: अर्धा चमचा, दिवसातून ३-४ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: ११५ मिली, १८० मिली आणि ५०० मिली बाटली\nघटक: Ferrum phosphoricum 3x, Cinchona officinalis 3x, Kali phosphoricum 3x, Ferrum muriaticum 3x, Natrum phosphoricum 1x, Ferrum metallicum 3x'
  ),
  (
    'AF-TABS',
    'SBL',
    'Tablets',
    '25 g / 450 g',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/af-tabs.webp',
    E'Overview: SBL''s AF-TABS is an in-house clinically proven anti-flu tablet formulation with well-balanced homoeopathic medicines for cold and flu.\nIndications: Sneezing, watery nasal discharge (running nose), fever, bodyache, headache, cough, and flushing of face with redness of eyes.\nDosage: Adults: 2 tablets, every 3 hours or 4 times a day | Children: Half of the adult dose | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 25 g and 450 g\nComposition: Bellis perennis 3x, Bryonia alba 3x, Gelsemium sempervirens 3x, Eupatorium perfoliatum 3x',
    E'माहिती: SBL च्या AF-TABS गोळ्या सर्दी आणि फ्ल्यूच्या लक्षणांवर आराम देण्यासाठी उपयुक्त होमिओपॅथिक मिश्रण आहेत.\nउपयोग: शिंका, नाकातून पाणी येणे, ताप, अंगदुखी, डोकेदुखी, खोकला आणि चेहऱ्यावर लालसरपणा व डोळे लाल होणे.\nमात्रा: मोठे: २ गोळ्या, दर ३ तासांनी किंवा दिवसातून ४ वेळा | लहान मुले: मोठ्यांच्या अर्धी मात्रा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: २५ ग्रॅम आणि ४५० ग्रॅम बाटली\nघटक: Bellis perennis 3x, Bryonia alba 3x, Gelsemium sempervirens 3x, Eupatorium perfoliatum 3x'
  ),
  (
    'Euphrasia 10% Eye Drops',
    'SBL',
    'Drops',
    '5 ml / 10 ml',
    '10%',
    0,
    true,
    'in_stock',
    null,
    '/products/euphrasia-10-eye-drops.webp',
    E'Overview: SBL''s Euphrasia 10% Eye Drops is made in an isotonic solution of sodium chloride that is gentle to the eyes, ideal for day-to-day eye care and protection from pollution and strain.\nIndications: Eye strain, tiredness and irritation in eyes, conjunctivitis, pain in eyes, redness, lachrymation (watering of eyes), sand-like sensation in eyes, and dryness of eyes in computer users.\nDosage: Instill 1 or 2 drops into eyes, 3 times daily | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 5 ml and 10 ml\nComposition: Euphrasia officinalis Q in Isotonic solution of Sodium Chloride',
    E'माहिती: SBL चे Euphrasia 10% Eye Drops आयसोटोनिक सोडियम क्लोराईड द्रावणात तयार केलेले असून डोळ्यांच्या दैनंदिन काळजीसाठी आणि प्रदूषण व ताणापासून संरक्षणासाठी सौम्य आहेत.\nउपयोग: डोळ्यांवरचा ताण, थकवा व जळजळ, डोळे येणे (कंजंक्टिवायटिस), डोळे दुखणे व लाल होणे, पाणी येणे, डोळ्यात कचरा गेल्यासारखी भावना आणि संगणक वापरणाऱ्यांमधील कोरडेपणा.\nमात्रा: दोन्ही डोळ्यांत १ ते २ थेंब, दिवसातून ३ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: ५ मिली आणि १० मिली बाटली\nघटक: Euphrasia officinalis Q in Isotonic solution of Sodium Chloride'
  ),
  (
    'Dibonil Drops',
    'SBL',
    'Drops',
    '30 ml',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/dibonil-drops.webp',
    E'Overview: SBL''s Dibonil Drops is a combination of homoeopathic medicines formulated to help manage commonly associated problems of diabetes with no side effects.\nIndications: Increased frequency of urination, increased thirst, weakness, and muscular pain.\nDosage: 10 drops in 1/4th cup of water, half an hour before meals, three times daily | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 30 ml\nComposition: Crataegus oxyacantha Q, Acidum phosphoricum Q, Syzygium jambolanum Q, Cephalandra indica Q, Gymnema sylvestre Q, Abroma augusta Q, Helonias dioica Q',
    E'माहिती: SBL चे Dibonil Drops मधुमेहाशी संबंधित सामान्य तक्रारी नियंत्रित ठेवण्यास मदत करणारे होमिओपॅथिक थेंब आहेत.\nउपयोग: वारंवार लघवी होणे, जास्त तहान लागणे, अशक्तपणा आणि स्नायू दुखणे.\nमात्रा: जेवणापूर्वी अर्धा तास, पाव कप पाण्यात १० थेंब, दिवसातून ३ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: ३० मिली बाटली\nघटक: Crataegus oxyacantha Q, Acidum phosphoricum Q, Syzygium jambolanum Q, Cephalandra indica Q, Gymnema sylvestre Q, Abroma augusta Q, Helonias dioica Q'
  ),
  (
    'Stobal + Cough Syrup',
    'SBL',
    'Tonics & Syrups',
    '60 ml / 115 ml / 180 ml / 500 ml',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/stobal-plus-cough-syrup.webp',
    E'Overview: SBL''s Stobal + Cough Syrup contains no narcotics, causes no drowsiness, and is suited for all age groups including children, pregnant women, and elderly persons.\nIndications: Dry or wet cough and irritation in throat.\nDosage: Adults: One tablespoonful, 3-5 times a day | Children: One teaspoonful, 3-5 times a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottles of 60 ml, 115 ml, 180 ml and 500 ml\nComposition: Pulsatilla nigricans 3x, Justicia adhatoda 3x, Spongia tosta 3x, Coccus cacti 3x, Drosera rotundifolia Q, Piper nigrum Q, Ocimum sanctum Q, Balsum tolu Q, Rumex crispus 3x, Ipecacuanha 3x, Sticta pulmonaria 3x, Blatta orientalis Q, Ephedra vulgaris Q, Zingiber Q, Polygala senega Q',
    E'माहिती: SBL चा Stobal + Cough Syrup गुंगी आणणारे घटक नसलेला असून लहान मुले, गरोदर महिला आणि ज्येष्ठ नागरिकांसह सर्व वयोगटांसाठी सुरक्षित खोकल्याचे औषध आहे.\nउपयोग: कोरडा किंवा कफयुक्त खोकला आणि घशातील खवखव.\nमात्रा: मोठे: १ मोठा चमचा, दिवसातून ३-५ वेळा | लहान मुले: १ लहान चमचा, दिवसातून ३-५ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: ६० मिली, ११५ मिली, १८० मिली आणि ५०० मिली बाटल्या\nघटक: Pulsatilla nigricans 3x, Justicia adhatoda 3x, Spongia tosta 3x, Coccus cacti 3x, Drosera rotundifolia Q, Piper nigrum Q, Ocimum sanctum Q, Balsum tolu Q, Rumex crispus 3x, Ipecacuanha 3x, Sticta pulmonaria 3x, Blatta orientalis Q, Ephedra vulgaris Q, Zingiber Q, Polygala senega Q'
  ),
  (
    'Mullein Ear Drops',
    'SBL',
    'Drops',
    '10 ml',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/mullein-ear-drops.webp',
    E'Overview: SBL''s Mullein Ear Drops is an in-house clinically proven homoeopathic formulation helping relieve painful symptoms originating in the ear.\nIndications: Pain in ear due to inflammation of middle ear (otitis media), painful eruptions of external ear, fungal infection, itching and irritation of the ear, dry scaling of inner ear with obstruction, and swimmer''s ear.\nDosage: Instill 4 drops into the ear 4 times a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 10 ml\nComposition: Mullein flower, Glycerine, Acidum benzoicum, Acidum boracicum, Acidum carbolicum, Chloroformium',
    E'माहिती: SBL चे Mullein Ear Drops कानातील वेदना व इतर तक्रारी कमी करण्यासाठी उपयुक्त होमिओपॅथिक कानाचे थेंब आहेत.\nउपयोग: कानातील सूज व दुखणे (otitis media), बाहेरील कानावरील फोड, बुरशीजन्य संसर्ग, खाज व जळजळ, कोरडी खपली आणि स्विमर्स इअर.\nमात्रा: कानामध्ये ४ थेंब, दिवसातून ४ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: १० मिली बाटली\nघटक: Mullein flower, Glycerine, Acidum benzoicum, Acidum boracicum, Acidum carbolicum, Chloroformium'
  ),
  (
    'Alfalfa Malt',
    'SBL',
    'Tonics & Syrups',
    '250 gm / 450 gm',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/alfalfa-malt.webp',
    E'Overview: SBL''s Alfalfa Malt is an energy stimulant enriched with minerals, amino acids, vitamins, and homoeopathic medicinal herbs blended in a chocolate-flavoured malt base.\nIndications: General debility, weakness, emaciation, loss of appetite, poor growth, anxiety, stress, sleeplessness, tiredness, convalescence, and for pregnant women and lactating mothers.\nDosage: For convalescing individuals: 1 tablespoonful, 2 times daily | For pregnant and lactating women: 1 tablespoonful, 3 times daily | Children: 1-2 teaspoonful, 2-3 times daily\nContra-indication: No known contra-indication.\nPresentation: Bottles of 250 gm and 450 gm\nComposition: Alfalfa Q, Ginseng Q, Hydrastis canadensis 2x, Kalium arsenicosum 4x, Calcarea phosphorica 3x, Avena sativa Q, Cinchona officinalis 2x, Kalium phosphoricum 3x, Ferrum aceticum 3x (In Malt extract and invert sugar)',
    E'माहिती: SBL चे Alfalfa Malt चॉकलेट चवीच्या माल्ट बेसमध्ये खनिजे, अमीनो अ‍ॅसिड, जीवनसत्त्वे आणि होमिओपॅथिक औषधी वनस्पतींनी समृद्ध ऊर्जावर्धक पूरक आहे.\nउपयोग: सामान्य अशक्तपणा, भूक न लागणे, अपुरी वाढ, ताणतणाव, थकवा, आजारपणानंतरची पुनर्प्राप्ती तसेच गरोदर व स्तनपान देणाऱ्या मातांसाठी.\nमात्रा: आजारपणानंतर: १ मोठा चमचा दिवसातून २ वेळा | गरोदर व स्तनपान काळात: १ मोठा चमचा दिवसातून ३ वेळा | लहान मुले: १-२ लहान चमचे दिवसातून २-३ वेळा\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: २५० ग्रॅम आणि ४५० ग्रॅम बाटली\nघटक: Alfalfa Q, Ginseng Q, Hydrastis canadensis 2x, Kalium arsenicosum 4x, Calcarea phosphorica 3x, Avena sativa Q, Cinchona officinalis 2x, Kalium phosphoricum 3x, Ferrum aceticum 3x (In Malt extract and invert sugar)'
  ),
  (
    'Alfalfa Tonic',
    'SBL',
    'Tonics & Syrups',
    '115 ml / 180 ml / 500 ml',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/alfalfa-tonic.webp',
    E'Overview: SBL''s Alfalfa Tonic is fortified with Ginseng, well-blended homoeopathic medicines, herbal tinctures, amino acids, vitamins, and minerals to help restore physical and mental well-being.\nIndications: Anxiety, neurasthenia, general debility, insomnia, loss of appetite, during convalescence, and can be taken during pregnancy and lactation.\nDosage: Adults: 1 tablespoonful, 3 times daily | Children above 7 years: 1 teaspoonful, before meals, 3 times a day | Infants and children below 2 years: ½ teaspoonful, before meals, 3 times a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottles of 115 ml, 180 ml and 500 ml\nComposition: Alfalfa Q, Ginseng Q, Hydrastic canadensis Q, Ferrum aceticum 3x, Kalium phosphoricum 3x, Avena sativa Q, Cinchona officinalis Q, Kalium arsenicosum 6x, Calcarea phosphorica 3x',
    E'माहिती: SBL चा Alfalfa Tonic Ginseng, होमिओपॅथिक औषधे, हर्बल अर्क, अमीनो अ‍ॅसिड, जीवनसत्त्वे व खनिजांनी युक्त असून शारीरिक आणि मानसिक ताजेपणा परत मिळवण्यासाठी उपयुक्त आहे.\nउपयोग: चिंता, मज्जासंस्थेचा थकवा, अशक्तपणा, निद्रानाश, भूक न लागणे, आजारपणानंतरचा काळ तसेच गरोदरपण व स्तनपान काळात.\nमात्रा: मोठे: १ मोठा चमचा दिवसातून ३ वेळा | ७ वर्षांवरील मुले: जेवणापूर्वी १ लहान चमचा दिवसातून ३ वेळा | २ वर्षांखालील बालके: जेवणापूर्वी अर्धा चमचा दिवसातून ३ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: ११५ मिली, १८० मिली आणि ५०० मिली बाटली\nघटक: Alfalfa Q, Ginseng Q, Hydrastic canadensis Q, Ferrum aceticum 3x, Kalium phosphoricum 3x, Avena sativa Q, Cinchona officinalis Q, Kalium arsenicosum 6x, Calcarea phosphorica 3x'
  ),
  (
    'Rite-Hite Tablets',
    'SBL',
    'Tablets',
    '25 g / 450 g',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/rite-hite-tablets.webp',
    E'Overview: SBL''s Rite-Hite Tablets is an in-house clinically proven homoeopathic formulation supporting optimal growth, nutritional balance, and general health in children.\nIndications: Imperfect assimilation, slow growth or development, feeble digestion, anaemia, lack of concentration, and poor memory in children.\nDosage: Children below 13 years: 1 tablet once a day | Children above 13 years: 2 tablets once a day | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottle of 25 g and 450 g\nComposition: Baryta carbonica 3x, Calcarea phosphorica 3x, Natrum muriaticum 3x, Silicea 3x',
    E'माहिती: SBL च्या Rite-Hite Tablets लहान मुलांच्या योग्य वाढीस, पोषणास आणि सर्वसाधारण आरोग्यास मदत करणारे होमिओपॅथिक मिश्रण आहेत.\nउपयोग: मुलांमधील अन्नाचे नीट पचन न होणे, मंद वाढ किंवा विकास, पचनशक्ती कमी असणे, रक्तक्षय, एकाग्रता व स्मरणशक्तीचा अभाव.\nमात्रा: १३ वर्षांखालील मुले: दिवसातून एकदा १ गोळी | १३ वर्षांवरील मुले: दिवसातून एकदा २ गोळ्या | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: २५ ग्रॅम आणि ४५० ग्रॅम बाटली\nघटक: Baryta carbonica 3x, Calcarea phosphorica 3x, Natrum muriaticum 3x, Silicea 3x'
  ),
  (
    'Scalptone Tablets',
    'SBL',
    'Tablets',
    '25 gm / 450 gm',
    null,
    0,
    true,
    'in_stock',
    null,
    '/products/scalptone-tablets.webp',
    E'Overview: SBL''s Scalptone Tablets is an internal hair care combination of homoeopathic ingredients formulated to improve circulation, support mineral absorption, and help prevent excessive hair loss.\nIndications: Excessive hair loss, thinning and splitting of hair, itching, irritation, dryness of scalp, and dandruff.\nDosage: Adults: 2 tablets, 4-6 times daily | Children: 1 tablet, 4 times daily | Or, as prescribed by the physician.\nContra-indication: No known contra-indication.\nPresentation: Bottles of 25 gm and 450 gm\nComposition: Acidum fluoricum 3x, Natrum muriaticum 3x, Badiaga 3x, Acidum phosphoricum 3x, Calcarea phosphorica 3x',
    E'माहिती: SBL च्या Scalptone Tablets केसांच्या मुळांच्या अंतर्गत काळजीसाठी असून टाळूचे रक्ताभिसरण सुधारण्यास आणि केस गळती कमी करण्यास मदत करतात.\nउपयोग: केस जास्त गळणे, केस पातळ होणे व दुभंगणे, टाळूला खाज व जळजळ, कोरडेपणा आणि कोंडा.\nमात्रा: मोठे: २ गोळ्या, दिवसातून ४-६ वेळा | लहान मुले: १ गोळी, दिवसातून ४ वेळा | किंवा डॉक्टरांच्या सल्ल्यानुसार.\nसावधानता: कोणतेही ज्ञात दुष्परिणाम नाहीत.\nपॅकिंग: २५ ग्रॅम आणि ४५० ग्रॅम बाटली\nघटक: Acidum fluoricum 3x, Natrum muriaticum 3x, Badiaga 3x, Acidum phosphoricum 3x, Calcarea phosphorica 3x'
  );

commit;

select id, name, brand, category, pack_size, stock_status, image_url
from public.products
order by id;
