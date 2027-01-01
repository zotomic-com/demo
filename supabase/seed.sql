-- =============================================================================
-- Material Flask / Zotomic Store — Full Seed Data (DB-driven storefront)
-- Run AFTER supabase/schema.sql and supabase/migrations/*.sql.
-- All media lives in the public Supabase Storage bucket `site-media`.
-- Safe to re-run: catalog/settings upsert, editorial rows keyed by fixed UUIDs.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Payment gateways (public metadata only — NEVER store API secrets here)
-- -----------------------------------------------------------------------------
insert into public.payment_gateways (id, name, description, published, mode, account_label, account_value, instructions, extra_fee, requires_trx_id)
values
  ('stripe', 'Stripe (Credit / Debit Card)', 'Pay securely with Visa, Mastercard, or American Express.', true, 'sandbox', 'Merchant Descriptor', 'MATERIAL FLASK', 'Card payments are simulated in preview mode until connected to Stripe webhooks.', 0, false),
  ('paypal', 'PayPal', 'Fast checkout with your PayPal balance or linked bank.', true, 'sandbox', 'PayPal Receiver Email', 'payments@materialflask.example', 'Confirm your PayPal account email below to complete the order.', 0, false),
  ('bkash', 'bKash', 'Mobile financial transfer via bKash Send Money / Merchant.', true, 'live', 'bKash Merchant Number', '01700-000000', 'Send the exact total to the bKash number above, then enter your Transaction ID (TrxID) below.', 0, true),
  ('nagad', 'Nagad', 'Instant mobile payment via Nagad Merchant.', true, 'live', 'Nagad Merchant Number', '01800-000000', 'Complete payment to the Nagad number above and provide your TrxID for fast verification.', 0, true),
  ('cod', 'Cash on Delivery', 'Pay with cash directly to the courier when your parcel arrives.', true, 'live', 'Confirmation Policy', 'Phone verification before dispatch', 'Please keep the exact payable amount ready at delivery.', 2, false)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Delivery partners
-- -----------------------------------------------------------------------------
insert into public.delivery_partners (name, fee, eta, coverage, tracking_url_template, active)
select v.name, v.fee, v.eta, v.coverage, v.tracking_url_template, v.active
from (values
  ('Standard Ground Courier', 5::numeric, '3–5 business days', 'Nationwide', 'https://track.example/standard/{code}', true),
  ('Steadfast Express', 4::numeric, '1–3 business days', 'Metro & Regional', 'https://steadfast.example/track/{code}', true),
  ('Pathao Parcel', 6::numeric, '24–48 hours', 'Major Cities', 'https://pathao.example/parcel/{code}', true),
  ('DHL Air Priority', 18::numeric, '2–4 days worldwide', 'International', 'https://dhl.example/track/{code}', true)
) as v(name, fee, eta, coverage, tracking_url_template, active)
where not exists (
  select 1 from public.delivery_partners dp where dp.name = v.name
);

-- -----------------------------------------------------------------------------
-- Catalog (5 products) — images served from Supabase Storage `site-media`
-- -----------------------------------------------------------------------------
insert into public.products (slug, name, category, sku, price, cost, stock, short_description, description, image, gallery, finishes, sizes, specs, featured, published)
values
  (
    'material-flask',
    'Material Flask',
    'Bottles',
    'MF-950-SG',
    48, 19, 64,
    'Double-wall 18/8 stainless steel insulated flask built for trail days and commutes.',
    'Engineered with a vacuum-sealed double wall of pro-grade 18/8 stainless steel, the Material Flask holds icy water at 4°C for 24 hours and morning coffee at 85°C for 12. Finished in a tactile matte powder coat that grips securely even in rain or snow, with a machined dual-threaded chug collar designed for zero leaks inside packed bags.',
    'https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-order-cutout.webp',
    $j$["https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-order-cutout.webp","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-studio.webp","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-river.webp","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-trail.webp","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-lake.webp"]$j$::jsonb,
    $j$[{"id":"sage","name":"Alpine Sage","hex":"#48634B"},{"id":"basalt","name":"Basalt Black","hex":"#222624"},{"id":"glacier","name":"Glacier Silver","hex":"#B4BDB8"}]$j$::jsonb,
    $j$[{"label":"750 ml","price":42,"cost":16,"scale":0.94,"heightCm":24.2,"diameterCm":7.4,"weightG":430,"cupHolderFit":true},{"label":"950 ml","price":48,"cost":19,"scale":1.0,"heightCm":26.8,"diameterCm":8.6,"weightG":520,"cupHolderFit":false},{"label":"1.2 L","price":54,"cost":22,"scale":1.06,"heightCm":29.4,"diameterCm":9.1,"weightG":610,"cupHolderFit":false}]$j$::jsonb,
    $j$[{"key":"Insulation","value":"24h cold, 12h hot"},{"key":"Steel","value":"18/8 pro-grade double wall"},{"key":"Lid","value":"Leakproof dual-thread chug cap"},{"key":"Warranty","value":"Lifetime replacement"}]$j$::jsonb,
    true, true
  ),
  (
    'basalt-camp-tumbler',
    'Basalt Camp Tumbler',
    'Drinkware',
    'MF-MUG-350',
    32, 12, 42,
    'Vacuum-insulated camp mug with press-fit sip lid and balanced flat handle.',
    'Designed for crisp alpine mornings and studio desks alike. The Basalt Camp Tumbler pairs a heavy-gauge steel rim with a shatterproof press-fit sip lid to trap steam without imparting metallic flavor.',
    'https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_camp_tumbler.jpg',
    $j$["https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_camp_tumbler.jpg","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-lake.webp"]$j$::jsonb,
    $j$[{"id":"basalt","name":"Basalt Black","hex":"#222624"},{"id":"sage","name":"Alpine Sage","hex":"#48634B"}]$j$::jsonb,
    $j$[{"label":"350 ml","price":32,"cost":12,"scale":0.96,"heightCm":11.4,"diameterCm":8.4,"weightG":290,"cupHolderFit":true},{"label":"470 ml","price":38,"cost":15,"scale":1.04,"heightCm":13.8,"diameterCm":8.6,"weightG":340,"cupHolderFit":true}]$j$::jsonb,
    $j$[{"key":"Insulation","value":"6h hot, 10h cold"},{"key":"Finish","value":"Matte scratch-resistant coat"},{"key":"Dishwasher","value":"Top-rack safe lid & body"},{"key":"Warranty","value":"Lifetime replacement"}]$j$::jsonb,
    true, true
  ),
  (
    'thermal-food-jar',
    'Thermal Food Jar',
    'Camp Kitchen',
    'MF-JAR-600',
    44, 18, 28,
    'Wide-mouth insulated canister for hot trail meals or chilled recovery bowls.',
    'A wide 85 mm opening makes filling, eating, and cleaning effortless outdoors. The pressure-release steel screw cap opens smoothly even after steep elevation changes.',
    'https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_food_jar.jpg',
    $j$["https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_food_jar.jpg","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-trail.webp"]$j$::jsonb,
    $j$[{"id":"sage","name":"Alpine Sage","hex":"#48634B"},{"id":"basalt","name":"Basalt Black","hex":"#222624"}]$j$::jsonb,
    $j$[{"label":"480 ml","price":40,"cost":16,"scale":0.95,"heightCm":14.5,"diameterCm":9.2,"weightG":390,"cupHolderFit":false},{"label":"600 ml","price":44,"cost":18,"scale":1.0,"heightCm":16.8,"diameterCm":9.4,"weightG":445,"cupHolderFit":false}]$j$::jsonb,
    $j$[{"key":"Insulation","value":"12h hot, 18h cold"},{"key":"Mouth Width","value":"85 mm wide access"},{"key":"Seal","value":"Food-grade silicone gasket"},{"key":"Warranty","value":"Lifetime replacement"}]$j$::jsonb,
    true, true
  ),
  (
    'glacier-pour-carafe',
    'Glacier Pour Carafe',
    'Camp Kitchen',
    'MF-CAR-1000',
    68, 27, 19,
    'Brushed 1L thermal coffee carafe with precision thumb-lever pour spout.',
    'Pour a clean, drip-free stream around camp or at the breakfast table. Double-wall vacuum copper-lined insulation keeps batch-brewed coffee piping hot for hours without scorched flavor.',
    'https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_carafe_pitcher.jpg',
    $j$["https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_carafe_pitcher.jpg","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-river.webp"]$j$::jsonb,
    $j$[{"id":"glacier","name":"Glacier Silver","hex":"#B4BDB8"},{"id":"basalt","name":"Basalt Black","hex":"#222624"}]$j$::jsonb,
    $j$[{"label":"1.0 L","price":68,"cost":27,"scale":1.0,"heightCm":21.6,"diameterCm":10.8,"weightG":710,"cupHolderFit":false},{"label":"1.5 L","price":82,"cost":34,"scale":1.08,"heightCm":24.8,"diameterCm":11.4,"weightG":840,"cupHolderFit":false}]$j$::jsonb,
    $j$[{"key":"Insulation","value":"16h hot, 28h cold"},{"key":"Pour Mechanism","value":"One-hand thumb lever"},{"key":"Handle","value":"Heat-isolated matte polymer"},{"key":"Warranty","value":"Lifetime replacement"}]$j$::jsonb,
    false, true
  ),
  (
    'trail-sling-cap-kit',
    'Trail Sling & Cap Kit',
    'Accessories',
    'MF-ACC-KIT',
    26, 8, 8,
    'Woven paracord carry sling, brushed steel carabiner, and spare chug lid.',
    'Upgrade any wide-mouth Material Flask for hands-free ridge scrambling. Includes a mil-spec woven sage paracord strap, machined stainless gate carabiner, and backup dual-threaded chug cap.',
    'https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_flask_sling.jpg',
    $j$["https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/product_flask_sling.jpg","https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-bento-lid.webp"]$j$::jsonb,
    $j$[{"id":"sage","name":"Alpine Sage","hex":"#48634B"},{"id":"basalt","name":"Basalt Black","hex":"#222624"}]$j$::jsonb,
    $j$[{"label":"Standard Fit","price":26,"cost":8,"scale":1.0,"heightCm":8.5,"diameterCm":6.4,"weightG":165,"cupHolderFit":false}]$j$::jsonb,
    $j$[{"key":"Compatibility","value":"All 750ml–1.2L Material Flasks"},{"key":"Cord Rating","value":"550-lb tensile braided paracord"},{"key":"Hardware","value":"Brushed 304 stainless steel"},{"key":"Warranty","value":"5-year trail guarantee"}]$j$::jsonb,
    false, true
  )
on conflict (slug) do update
set name = excluded.name,
    category = excluded.category,
    sku = excluded.sku,
    price = excluded.price,
    cost = excluded.cost,
    short_description = excluded.short_description,
    description = excluded.description,
    image = excluded.image,
    gallery = excluded.gallery,
    finishes = excluded.finishes,
    sizes = excluded.sizes,
    specs = excluded.specs,
    featured = excluded.featured,
    published = excluded.published;

-- -----------------------------------------------------------------------------
-- Site CMS & tracking configuration (all image URLs on Supabase Storage)
-- -----------------------------------------------------------------------------
insert into public.site_settings (key, value)
values
  (
    'landing_cms',
    $j${
      "heroTitle":"Built for altitude.",
      "heroSub":"A sturdy stainless steel bottle made for long trail days and everyday commutes, keeping drinks cold or steaming without ever sweating in your bag.",
      "heroPrimaryCta":"Shop Flask",
      "heroSecondaryCta":"Explore",
      "heroImage":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-cutout.webp",
      "showcaseSlides":[
        {"id":"stage-1","src":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-studio.webp","alt":"Material Flask standing on honed dark basalt slate in an architectural studio","title":"Alpine Sage Matte","sub":"Powder-coated 18/8 stainless steel"},
        {"id":"stage-2","src":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-river.webp","alt":"Material Flask on a sunlit cedar picnic table beside a clear mountain river","title":"Made for the Outside","sub":"Zero condensation from morning trails to sunny riverbanks"},
        {"id":"stage-3","src":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-trail.webp","alt":"Material Flask resting on a sunlit granite boulder overlooking golden alpine meadows","title":"Machined Steel Collar","sub":"Leakproof chug lid built to take a knock"},
        {"id":"stage-4","src":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-showcase-lake.webp","alt":"Material Flask on a stone lakeside dock at dusk overlooking calm alpine water","title":"All-Day Carry","sub":"Built to go from sunny ridge hikes to quiet evening camp"}
      ],
      "thermalTitle":"Icy cold or piping hot.",
      "thermalSub":"Thick double-wall steel keeps water icy for 24 hours and morning coffee steaming for 12, while the outside stays completely dry.",
      "thermalColdLabel":"24h Cold",
      "thermalHotLabel":"12h Hot",
      "thermalColdValue":"4°C",
      "thermalColdCaption":"Cold retention",
      "thermalHotValue":"85°C",
      "thermalHotCaption":"Heat retention",
      "thermalColdImage":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-thermal-cold.webp",
      "thermalHotImage":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-thermal-hot.webp",
      "craftTitle":"Engineered to endure.",
      "bentoTiles":[
        {"id":"bento-1","title":"Leakproof Chug Lid","sub":"Dual-threaded seal with integrated carry loop","image":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-bento-lid.webp"},
        {"id":"bento-2","title":"Powder Coat","sub":"Tactile matte grip that never slips wet","image":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-bento-sunny.webp"},
        {"id":"bento-3","title":"950 ml","sub":"520 g empty weight","badge":"18/8 Steel","image":"","isSpecsCanvas":true}
      ],
      "orderTitle":"Material Flask",
      "orderImage":"https://ltrzrxvltfdcmqrsrzql.supabase.co/storage/v1/object/public/site-media/flask-order-cutout.webp",
      "orderSpecs":[
        {"key":"Insulation","value":"24h cold, 12h hot"},
        {"key":"Steel","value":"18/8 pro-grade double wall"},
        {"key":"Warranty","value":"Lifetime replacement"}
      ],
      "orderCtaLabel":"Add to Bag"
    }$j$::jsonb
  ),
  (
    'header_cms',
    $j${
      "wordmark":"Material",
      "logoImage":"",
      "menuItems":[
        {"id":"nav-shop","label":"Shop","target":"shop","type":"route","visible":true},
        {"id":"nav-showcase","label":"Showcase","target":"#showcase","type":"hash","visible":true},
        {"id":"nav-specs","label":"Specs","target":"#craft","type":"hash","visible":true}
      ]
    }$j$::jsonb
  ),
  (
    'footer_cms',
    $j${
      "brand":"Material",
      "tagline":"Built for altitude.",
      "description":"Precision double-wall vessels crafted for mountain trails and everyday carry.",
      "copyright":"© 2027 Material",
      "links":[
        {"id":"fl-shop","label":"Shop All","target":"shop","type":"route"},
        {"id":"fl-track","label":"Track Order","target":"account","type":"route"},
        {"id":"fl-checkout","label":"Checkout","target":"checkout","type":"route"}
      ],
      "socialLinks":[
        {"id":"soc-ig","platform":"instagram","label":"Instagram","url":"https://instagram.com"},
        {"id":"soc-yt","platform":"youtube","label":"YouTube","url":"https://youtube.com"},
        {"id":"soc-tt","platform":"tiktok","label":"TikTok","url":"https://tiktok.com"}
      ]
    }$j$::jsonb
  ),
  (
    'tracking_config',
    $j${
      "gscVerificationToken":"",
      "gscDomain":"",
      "sitemapPath":"/sitemap.xml",
      "allowIndexing":true,
      "gtmEnabled":false,
      "gtmContainerId":"",
      "fbPixelEnabled":false,
      "fbPixelId":"",
      "fbEvents":{"pageView":true,"viewContent":true,"addToCart":true,"initiateCheckout":true,"purchase":true},
      "tiktokEnabled":false,
      "tiktokPixelId":"",
      "tiktokEvents":{"pageView":true,"viewContent":true,"addToCart":true,"initiateCheckout":true,"completePayment":true}
    }$j$::jsonb
  )
on conflict (key) do update set value = excluded.value;

-- -----------------------------------------------------------------------------
-- Editorial reviews (fixed UUIDs; user_id null = seeded editorial content)
-- -----------------------------------------------------------------------------
insert into public.reviews (id, product_id, user_id, author_name, rating, title, body, verified_purchase, helpful_count, created_at)
select '11111111-1111-4111-8111-111111111101'::uuid, p.id, null, 'Daniel K.', 5,
  'Bone-dry pack after three rainy days',
  'Carried the 950 ml Alpine Sage on a 42 km traverse. Zero condensation inside my pack and the ice cubes still rattled the following afternoon.',
  true, 14, '2026-11-28T11:20:00Z'::timestamptz
from public.products p where p.slug = 'material-flask'
on conflict (id) do nothing;

insert into public.reviews (id, product_id, user_id, author_name, rating, title, body, verified_purchase, helpful_count, created_at)
select '11111111-1111-4111-8111-111111111102'::uuid, p.id, null, 'Nadia Rahman', 5,
  'Matte powder coat actually grips',
  'Most coated bottles turn slick when damp. This texture feels like honed stone and hasn’t picked up a single chip after daily commute drops.',
  true, 9, '2026-12-06T09:15:00Z'::timestamptz
from public.products p where p.slug = 'material-flask'
on conflict (id) do nothing;

insert into public.reviews (id, product_id, user_id, author_name, rating, title, body, verified_purchase, helpful_count, created_at)
select '11111111-1111-4111-8111-111111111103'::uuid, p.id, null, 'Toby M.', 4,
  'Solid thermal hold, check cup holder size',
  'Keeps coffee steaming all morning. Note that the 950 ml is wider than compact car cup holders—go with the 750 ml if that matters to you.',
  true, 6, '2026-12-14T16:40:00Z'::timestamptz
from public.products p where p.slug = 'material-flask'
on conflict (id) do nothing;

insert into public.reviews (id, product_id, user_id, author_name, rating, title, body, verified_purchase, helpful_count, created_at)
select '11111111-1111-4111-8111-111111111104'::uuid, p.id, null, 'Sadia Ahmed', 5,
  'My daily desk and porch mug',
  'Clean handle balance and zero metallic aftertaste with pour-over coffee.',
  true, 5, '2026-12-18T10:00:00Z'::timestamptz
from public.products p where p.slug = 'basalt-camp-tumbler'
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Editorial threaded comments
-- -----------------------------------------------------------------------------
insert into public.product_comments (id, product_id, user_id, parent_id, author_name, is_admin, body, created_at)
select '22222222-2222-4222-8222-222222222201'::uuid, p.id, null, null, 'Arif H.', false,
  'Does the 750 ml size fit standard bicycle bottle cages?',
  '2026-12-10T14:20:00Z'::timestamptz
from public.products p where p.slug = 'material-flask'
on conflict (id) do nothing;

insert into public.product_comments (id, product_id, user_id, parent_id, author_name, is_admin, body, created_at)
select '22222222-2222-4222-8222-222222222202'::uuid, p.id, null, '22222222-2222-4222-8222-222222222201'::uuid, 'Material Support', true,
  'Yes! The 750 ml has a 74 mm diameter, which fits standard road and gravel bike cages snugly.',
  '2026-12-10T16:05:00Z'::timestamptz
from public.products p where p.slug = 'material-flask'
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Demo orders (visible to store admins; stock already reflected in seed)
-- -----------------------------------------------------------------------------
insert into public.orders (
  id, order_number, tracking_code, user_id,
  customer_name, customer_email, customer_phone,
  shipping_address, shipping_city, shipping_postal_code, shipping_country, notes,
  subtotal, delivery_fee, payment_fee, total, total_cost,
  payment_method, payment_method_name, payment_reference,
  delivery_partner_id, delivery_partner_name, status, created_at, updated_at
)
values
  (
    '33333333-3333-4333-8333-333333333301'::uuid, 'MF-1041', 'TRK-882410', null,
    'Rafiul Islam', 'rafiul@example.com', '+880 1711-223344',
    'House 14, Road 7, Banani', 'Dhaka', '1213', 'Bangladesh', '',
    96, 4, 0, 100, 38,
    'bkash', 'bKash', 'BL94K82MXP',
    (select id from public.delivery_partners where name = 'Steadfast Express' limit 1), 'Steadfast Express', 'delivered',
    '2026-12-20T09:10:00Z'::timestamptz, '2026-12-22T15:45:00Z'::timestamptz
  ),
  (
    '33333333-3333-4333-8333-333333333302'::uuid, 'MF-1042', 'TRK-882489', null,
    'Elena Rostova', 'elena@example.com', '+1 415-555-0192',
    '410 Alpine Ridge Rd', 'Boulder', '80302', 'United States', '',
    100, 18, 0, 118, 39,
    'stripe', 'Stripe (Credit / Debit Card)', 'STRIPE-DEMO-7821',
    (select id from public.delivery_partners where name = 'DHL Air Priority' limit 1), 'DHL Air Priority', 'pending',
    '2026-12-29T18:30:00Z'::timestamptz, '2026-12-30T08:00:00Z'::timestamptz
  ),
  (
    '33333333-3333-4333-8333-333333333303'::uuid, 'MF-1043', 'TRK-882514', null,
    'Tanvir Hasan', 'tanvir@example.com', '+880 1819-778899',
    'Flat 4B, Nasirabad Housing', 'Chattogram', '4225', 'Bangladesh', '',
    44, 6, 2, 52, 18,
    'cod', 'Cash on Delivery', '',
    (select id from public.delivery_partners where name = 'Pathao Parcel' limit 1), 'Pathao Parcel', 'new',
    '2027-01-01T04:10:00Z'::timestamptz, '2027-01-01T04:10:00Z'::timestamptz
  )
on conflict (id) do nothing;

insert into public.order_items (id, order_id, product_id, name, image, finish_id, finish_name, size_label, unit_price, unit_cost, qty)
select '44444444-4444-4444-8444-444444444401'::uuid, '33333333-3333-4333-8333-333333333301'::uuid, p.id,
  'Material Flask', p.image, 'sage', 'Alpine Sage', '950 ml', 48, 19, 2
from public.products p where p.slug = 'material-flask'
on conflict (id) do nothing;

insert into public.order_items (id, order_id, product_id, name, image, finish_id, finish_name, size_label, unit_price, unit_cost, qty)
select '44444444-4444-4444-8444-444444444402'::uuid, '33333333-3333-4333-8333-333333333302'::uuid, p.id,
  'Glacier Pour Carafe', p.image, 'glacier', 'Glacier Silver', '1.0 L', 68, 27, 1
from public.products p where p.slug = 'glacier-pour-carafe'
on conflict (id) do nothing;

insert into public.order_items (id, order_id, product_id, name, image, finish_id, finish_name, size_label, unit_price, unit_cost, qty)
select '44444444-4444-4444-8444-444444444403'::uuid, '33333333-3333-4333-8333-333333333302'::uuid, p.id,
  'Basalt Camp Tumbler', p.image, 'basalt', 'Basalt Black', '350 ml', 32, 12, 1
from public.products p where p.slug = 'basalt-camp-tumbler'
on conflict (id) do nothing;

insert into public.order_items (id, order_id, product_id, name, image, finish_id, finish_name, size_label, unit_price, unit_cost, qty)
select '44444444-4444-4444-8444-444444444404'::uuid, '33333333-3333-4333-8333-333333333303'::uuid, p.id,
  'Thermal Food Jar', p.image, 'sage', 'Alpine Sage', '600 ml', 44, 18, 1
from public.products p where p.slug = 'thermal-food-jar'
on conflict (id) do nothing;

insert into public.order_timeline (id, order_id, status, note, created_at)
values
  ('55555555-5555-4555-8555-555555555501'::uuid, '33333333-3333-4333-8333-333333333301'::uuid, 'new', 'Order placed via bKash.', '2026-12-20T09:10:00Z'::timestamptz),
  ('55555555-5555-4555-8555-555555555502'::uuid, '33333333-3333-4333-8333-333333333301'::uuid, 'processing', 'Packed at studio warehouse.', '2026-12-20T14:20:00Z'::timestamptz),
  ('55555555-5555-4555-8555-555555555503'::uuid, '33333333-3333-4333-8333-333333333301'::uuid, 'shipped', 'Handed to Steadfast Express.', '2026-12-21T08:00:00Z'::timestamptz),
  ('55555555-5555-4555-8555-555555555504'::uuid, '33333333-3333-4333-8333-333333333301'::uuid, 'delivered', 'Signed & delivered.', '2026-12-22T15:45:00Z'::timestamptz),
  ('55555555-5555-4555-8555-555555555505'::uuid, '33333333-3333-4333-8333-333333333302'::uuid, 'new', 'Order placed via Stripe.', '2026-12-29T18:30:00Z'::timestamptz),
  ('55555555-5555-4555-8555-555555555506'::uuid, '33333333-3333-4333-8333-333333333302'::uuid, 'pending', 'Awaiting dispatch batch.', '2026-12-30T08:00:00Z'::timestamptz),
  ('55555555-5555-4555-8555-555555555507'::uuid, '33333333-3333-4333-8333-333333333303'::uuid, 'new', 'Cash on Delivery order received.', '2027-01-01T04:10:00Z'::timestamptz)
on conflict (id) do nothing;
