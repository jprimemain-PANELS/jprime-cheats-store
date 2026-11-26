# Give one co-admin his own domain for his resellers' websites (example: vipdealer.store)

Result: a reseller of that co-admin launches a website and gets  storename.vipdealer.store
Cost: nothing extra (same free method you already use for your own wildcard domain).

## A. Cloudflare (free) for vipdealer.store
1. Cloudflare > Add a site > vipdealer.store > Free plan. At the place you bought the domain, change the nameservers to the two Cloudflare gives you. Wait until Cloudflare says Active.
2. Cloudflare > DNS > Records, add (Proxy status = DNS only, grey cloud):
   - CNAME  name *   target cname.vercel-dns.com
   - A      name @   value 76.76.21.21        (or CNAME @ cname.vercel-dns.com)
   - NS     name _acme-challenge   value ns1.vercel-dns.com
   - NS     name _acme-challenge   value ns2.vercel-dns.com

## B. Vercel (your project)
Settings > Domains > Add  vipdealer.store  and  *.vipdealer.store  (press Refresh until green; up to an hour).
Vercel Hobby limit is 50 domains. This uses 2.

## C. Your admin page (after you upload v29)
Admin > Co-admins > that store > "Co-admin reseller can launch website" > choose option 2 (co-admin's own website)
> type  vipdealer.store  in "Domain for their resellers' websites" > Save.

## D. Test
Log in as a reseller on the co-admin's store > Launch your own website. The page shows  name.vipdealer.store .

## Notes
- Websites already launched keep their old address.
- If the co-admin ALSO wants his own store on vipdealer.store (not only his resellers), use the normal "Custom domain" tab for a subdomain like shop.vipdealer.store, or tell me and I will check the combination first.
