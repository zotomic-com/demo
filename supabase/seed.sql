-- =============================================================================
-- Safe initial seed data (zero passwords, zero secret keys)
-- Run AFTER supabase/schema.sql in Supabase SQL Editor.
-- =============================================================================

insert into public.payment_gateways (id, name, description, published, mode, account_label, account_value, instructions, extra_fee, requires_trx_id)
values
  ('stripe', 'Stripe (Credit / Debit Card)', 'Pay securely with Visa, Mastercard, or American Express.', true, 'sandbox', 'Merchant Descriptor', 'MATERIAL FLASK', 'Complete checkout via Stripe secure processing.', 0, false),
  ('paypal', 'PayPal', 'Fast checkout with your PayPal balance or linked bank.', true, 'sandbox', 'PayPal Receiver Email', 'payments@zotomic.example', 'Confirm your PayPal account email below.', 0, false),
  ('bkash', 'bKash', 'Mobile financial transfer via bKash Send Money / Merchant.', true, 'live', 'bKash Merchant Number', '01700-000000', 'Send the exact total to the bKash number above and enter your TrxID.', 0, true),
  ('nagad', 'Nagad', 'Instant mobile payment via Nagad Merchant.', true, 'live', 'Nagad Merchant Number', '01800-000000', 'Complete payment to the Nagad number above and enter your TrxID.', 0, true),
  ('cod', 'Cash on Delivery', 'Pay with cash directly to the courier when your parcel arrives.', true, 'live', 'Confirmation Policy', 'Phone verification before dispatch', 'Please keep the exact payable amount ready at delivery.', 2, false)
on conflict (id) do nothing;

insert into public.delivery_partners (name, fee, eta, coverage, tracking_url_template, active)
values
  ('Standard Ground Courier', 5, '3–5 business days', 'Nationwide', 'https://track.example/standard/{code}', true),
  ('Steadfast Express', 4, '1–3 business days', 'Metro & Regional', 'https://steadfast.example/track/{code}', true),
  ('Pathao Parcel', 6, '24–48 hours', 'Major Cities', 'https://pathao.example/parcel/{code}', true),
  ('DHL Air Priority', 18, '2–4 days worldwide', 'International', 'https://dhl.example/track/{code}', true);

insert into public.products (slug, name, category, sku, price, cost, stock, short_description, description, image, gallery, finishes, sizes, specs, featured, published)
values
  (
    'material-flask',
    'Material Flask',
    'Bottles',
    'MF-950-SG',
    48,
    19,
    64,
    'Double-wall 18/8 stainless steel insulated flask built for trail days and commutes.',
    'Engineered with a vacuum-sealed double wall of pro-grade 18/8 stainless steel, holding icy water cold for 24 hours and coffee hot for 12.',
    'https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-order-cutout.webp',
    '["https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-order-cutout.webp","https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-showcase-studio.webp","https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-showcase-river.webp"]'::jsonb,
    '[{"id":"sage","name":"Alpine Sage","hex":"#48634B"},{"id":"basalt","name":"Basalt Black","hex":"#222624"},{"id":"glacier","name":"Glacier Silver","hex":"#B4BDB8"}]'::jsonb,
    '[{"label":"750 ml","price":42,"cost":16,"scale":0.94,"heightCm":24.2,"diameterCm":7.4,"weightG":430,"cupHolderFit":true},{"label":"950 ml","price":48,"cost":19,"scale":1.0,"heightCm":26.8,"diameterCm":8.6,"weightG":520,"cupHolderFit":false},{"label":"1.2 L","price":54,"cost":22,"scale":1.06,"heightCm":29.4,"diameterCm":9.1,"weightG":610,"cupHolderFit":false}]'::jsonb,
    '[{"key":"Insulation","value":"24h cold, 12h hot"},{"key":"Steel","value":"18/8 pro-grade double wall"},{"key":"Warranty","value":"Lifetime replacement"}]'::jsonb,
    true,
    true
  )
on conflict (slug) do nothing;

insert into public.site_settings (key, value)
values
  ('header_cms', '{"wordmark":"Material","logoImage":"","menuItems":[{"id":"nav-shop","label":"Shop","target":"shop","type":"route","visible":true},{"id":"nav-showcase","label":"Showcase","target":"#showcase","type":"hash","visible":true},{"id":"nav-specs","label":"Specs","target":"#craft","type":"hash","visible":true}]}'::jsonb),
  ('footer_cms', '{"brand":"Material","tagline":"Built for altitude.","description":"Precision double-wall vessels crafted for mountain trails and everyday carry.","copyright":"© 2027 Material","links":[{"id":"fl-shop","label":"Shop All","target":"shop","type":"route"},{"id":"fl-track","label":"Track Order","target":"account","type":"route"},{"id":"fl-checkout","label":"Checkout","target":"checkout","type":"route"}],"socialLinks":[{"id":"soc-ig","platform":"instagram","label":"Instagram","url":"https://instagram.com"},{"id":"soc-yt","platform":"youtube","label":"YouTube","url":"https://youtube.com"},{"id":"soc-tt","platform":"tiktok","label":"TikTok","url":"https://tiktok.com"}]}'::jsonb)
on conflict (key) do nothing;
