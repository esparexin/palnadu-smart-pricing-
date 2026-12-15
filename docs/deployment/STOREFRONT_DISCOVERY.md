# Public catalogue discovery

## Configuration

Use the same installation settings on the public Next.js process and its API. Pass the variables to the running process, including when the build uses the repository root environment file for rewrites.

- Set `PUBLIC_APP_URL` to the canonical HTTPS origin without a path, query or credentials. Use one canonical host across both public entry points. Missing or invalid origins disable indexing and sitemap entries. Keep preview environments unindexed.
- Set `API_INTERNAL_URL` to the existing API origin. Public reads fall back to `NEXT_PUBLIC_API_URL`, then loopback port 3001. They use the existing storefront client without guest cookies. Public fetches request 30-second revalidation with the `catalogue` tag. The browser retains its existing cache durations. A failed server read leaves client retry available and suppresses indexing. Missing products return 404.
- Set `STOREFRONT_STREET`, `STOREFRONT_CITY` and `STOREFRONT_COUNTRY` only for a confirmed public address of the named business. All three appear together in the home footer and LocalBusiness data. Otherwise the site identifies an Organization.
- Use the HTML tag content values from Google Search Console and Bing Webmaster Tools in `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION`. These are public values. No provider credentials or analytics scripts are needed.

## Owner checks after approved release

1. Check the root page source for both verification tags and the intended canonical origin. Verify the property in each console and submit `/sitemap.xml`. Check that `/robots.txt` advertises the same sitemap.
2. Inspect a published product, its preview image and breadcrumb data. Test the rendered URL with Schema.org Validator and Google Rich Results Test. Product markup omits offers, reviews and ratings. Eligibility for shopping features or citations is not guaranteed.
3. Confirm a missing product returns 404. Check that basket, quotations and admin responses carry noindex. Crawlers must be able to see that directive. Search and category filters canonicalize to the catalogue and stay out of the sitemap.
4. The sitemap uses batches of 100 and skips a redirecting single-category index. Split the sitemap before the catalogue exceeds 49,998 product URLs. Monitor generation time as the catalogue grows.

## SQ-14 local evidence

The baseline at `320cc71` already had a shared client, request coalescing, cache expiry, basket persistence and private basket and quotation headers. Catalogue HTML waited for hydration. Product loading waited for both categories and brands. Category links used a parameter the home screen did not read.

The comparison used production Next builds, headless Chrome on loopback, 13 synthetic products without photos, 50 ms per API response and five fresh browser contexts per viewport. The server persisted across runs. Search filled one unique term, waited for the matching product text at animation-frame intervals, clicked Add to Quote and verified the product slug in local storage. Timings exclude human think time and quotation submission.

| Median in milliseconds                      | 375 × 667 before | After | 1280 × 800 before | After |
| ------------------------------------------- | ---------------: | ----: | ----------------: | ----: |
| Navigation to first product text            |              197 |    96 |               197 |    92 |
| Search input to matching text               |              328 |   226 |               332 |   220 |
| Search input to saved basket item           |              458 |   358 |               378 |   267 |
| Largest contentful paint before interaction |               56 |    64 |                52 |    68 |

Cache warmth matters. The first mobile product appeared at 238 ms before and 233 ms after in the final comparison. An earlier cold run took 299 ms after the change. Median API requests through basket addition fell from four to two, with four on the first cold run. First-load JavaScript stayed at 149 kB for the catalogue and 147 kB for product detail. The small increase in median paint time accompanied earlier product content. These local runs do not establish real-device or production performance.

Lighthouse 12.8.2 on the production home page with mobile simulation and Chrome 159 scored 94 performance, 100 accessibility, 100 best practices and 100 SEO. Largest contentful paint was 2.3 seconds, total blocking time 250 ms and cumulative layout shift zero. A concurrent diagnostic run scored 67 performance with an unattributed long task. The final measurement ran separately after resolving link semantics, heading order, the icon request and a local fixture port mismatch.
