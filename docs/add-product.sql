-- Run in a development Supabase SQL editor as a catalog owner.
-- Replace the example values. INSERT refuses duplicate ids and slugs.
begin;
insert into public.products
  (id, slug, name, color, color_hex, price, image, look_image,
   description, sizes, stock, category, sort)
values
  ('sku-test', 'new-test', '{"en":"New Test","ar":"منتج جديد"}',
   '{"en":"Green","ar":"أخضر"}', '#123456', 350,
   '/media/products/grove-hoodie.webp', '/media/looks/look-1.webp',
   '{"en":"Test","ar":"تجربة"}', array['M','L'], 4, 'tops', 0)
returning id, slug, price, sizes, stock;
-- Safe preview. Replace rollback with commit only when ready to publish.
rollback;
