-- Run ONCE in the Supabase SQL editor (safe for text or whole-number columns; existing prices are kept).
alter table public.product_prices
  alter column price_inr type numeric(12,2) using nullif(regexp_replace(price_inr::text, '[^0-9.]', '', 'g'), '')::numeric(12,2),
  alter column reseller_price type numeric(12,2) using nullif(regexp_replace(reseller_price::text, '[^0-9.]', '', 'g'), '')::numeric(12,2);
alter table public.reseller_price_overrides
  alter column reseller_price type numeric(12,2) using nullif(regexp_replace(reseller_price::text, '[^0-9.]', '', 'g'), '')::numeric(12,2);
