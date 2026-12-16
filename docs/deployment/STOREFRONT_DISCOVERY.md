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

## SQ-14 storefront follow-up

The comparison below uses `947afb6` and `a0af984`. Its photo fixtures and typed search differ from the earlier baseline.

- At 390 × 844, six category tiles, brand buttons and an empty basket shortcut put the first photo 515 px down the page. The shortcut covered text. Always-visible search and native filters now put the photo at 257 px and both actions within the first viewport. The category index uses one link per destination.
- Adding a camera from the grid and pressing Get Quote on its detail page changed the requested quantity from one to two. An existing line now offers View Basket and an explicit Add more. New selections still use Get Quote. Product and variant matching stays in the shared basket flow.
- Back navigation dropped search and filters. The storefront now restores the last catalogue view and product configuration. Guest Profile edits and quote drafts live in memory until saved, cleared or the page is reloaded. Draft consent is restored only for the same basket array. Existing basket persistence, guest cookies, PDF sharing, pricing and approvals are unchanged.
- The shared navigation dialog handles keyboard focus, Escape and Close. Form feedback, pressed states, reduced motion and catalogue skeletons replace missing feedback. Existing system fonts, SSR, pagination, public caching and coalescing remain. Search ignores outdated responses and waits 120 ms between edits. Local public uploads use responsive Next images with source fallback. External image URLs remain direct. No extra runtime packages.

### Local measurements

Chrome 159, production mode, 15 synthetic products and two repeated product photos. Five fresh 390 × 844 contexts per version shared a running server. Each typed 3000V at 35 ms per character, selected Add to Quote and checked the stored slug. The browser fixture delayed each API response 50 ms. Web Vitals observations cover the catalogue through basket addition. Percentiles use nearest rank.

| Phone measurement                    | Before |  After |
| ------------------------------------ | -----: | -----: |
| Lab p75 LCP                          | 156 ms | 152 ms |
| Lab p75 INP                          |  64 ms |  64 ms |
| Lab p75 CLS                          |      0 |      0 |
| Median search request                |  57 ms |  59 ms |
| Median first key to match            | 383 ms | 374 ms |
| Median first key to persisted basket | 424 ms | 417 ms |
| First run LCP                        | 292 ms | 396 ms |
| Catalogue first-load JS              | 149 kB | 155 kB |
| Product first-load JS                | 147 kB | 154 kB |
| Basket first-load JS                 | 147 kB | 155 kB |
| Categories first-load JS             | 145 kB | 147 kB |
| Guest quotations first-load JS       | 149 kB | 150 kB |

The time differences are small relative to run variability. A single tablet LCP sample moved from 116 to 104 ms and a single desktop sample from 108 to 700 ms. Desktop needs additional field evidence. Responsive images and shared interactions increased JavaScript. Cold image processing can cost time. Warm runs and loopback delivery favor this sample. Production field p75 remains unverified against the 2.5 s LCP, 200 ms INP and 0.1 CLS goals.

A separate Fastify HTTP control used PostgreSQL 17 on loopback, 150 synthetic published products, two images each and the same public 12-result search. Replaying both request shapes against unchanged server code gave 3.63 and 3.23 ms medians over 20 requests each after one warm-up. Differences here are run variance.

Chrome passed at 320 × 568, 390 × 844, 667 × 375, 768 × 1024 and 1280 × 800 on the storefront. Playwright WebKit passed at 390 × 844, 768 × 1024 and 1280 × 800 on the combined app. Covered delayed out-of-order search, pagination, category navigation, scroll restoration, dialog focus, reduced motion, variant and quantity preservation, draft input, consent and multi-item submission. Both hosts returned private, no-store on basket and quotations. Physical iOS Safari and Android Chrome were unavailable.

A separate mobile Lighthouse run with photos scored 95 performance and 100 each for accessibility, best practices and SEO. Matching the image hint to grid padding cut the first transfer from 52,331 to 37,699 bytes. Simulated LCP went from 2.7 to 2.6 seconds, 0.1 seconds above the target. Validate the public image cache and real mobile field data after an approved release.

### Performance optimization follow-up

Root-cause investigation on `cfb6c9c` identified three causes for the bundle and cold LCP regressions:

1. Importing `PRICING_DISCLOSURES` from the root `@palnadu/contracts` barrel in `PricingDisclosure` and `StorefrontFooter` pulled Zod and admin/import validation schemas into every public storefront client bundle (`~30.8 kB` chunk raw). Exporting `@palnadu/contracts/pricing-disclosures` removes them without duplicating disclosures.
2. `CatalogueImage` imported `next/image` (`~14.3 kB` raw / `5.6 kB` gzipped across `/`, `/products/[slug]`, `/basket`), and `StorefrontHeader` eagerly imported `WorkflowDialog`. Replacing `next/image` with a native responsive `<img srcSet sizes>` + React 19 `preload` helper (preserving `/_next/image` WebP resizing and fallback for local `/uploads/...`) and dynamically importing `WorkflowDialog` only when opening the mobile drawer reduced client JavaScript without adding dependencies.
3. Without `sharp` in storefront app dependencies, uncached `/_next/image` requests pay Next's JS image optimizer cold latency, and default `imageSizes` jumped from `384` to `640` / `750` at `q=75`. Tightening `images` (`formats: ['image/webp']`, `qualities: [70, 75]`, `imageSizes: [64, 128, 320, 480]`, `deviceSizes: [640, 750, 1080, 1200, 1920]`) and using `q=70` on grid/thumbnail slots shrinks desktop and mobile image transfers.

| Measurement (identical synthetic 15-product WebP fixture)           | Before (`cfb6c9c`) |       After (optimized) |
| ------------------------------------------------------------------- | -----------------: | ----------------------: |
| Catalogue `/` First-Load JS (`apps/web` & `apps/storefront`)        |             155 kB |     **116 kB** (-39 kB) |
| Product `/products/[slug]` First-Load JS (`web` / `storefront`)     |       155 / 154 kB |              **116 kB** |
| Basket `/basket` First-Load JS                                      |             155 kB |     **116 kB** (-39 kB) |
| Categories `/categories` First-Load JS                              |             147 kB |     **113 kB** (-34 kB) |
| Guest quotations `/quotations` First-Load JS (`web` / `storefront`) |       151 / 150 kB |        **119 / 118 kB** |
| Desktop cold LCP (`1280 × 800`, 3 cold-cache runs, median / p75)    |    112 ms / 180 ms |         108 ms / 144 ms |
| Desktop warm LCP (`1280 × 800`, 5 runs, median / p75)               |      44 ms / 48 ms |           48 ms / 64 ms |
| Mobile warm LCP (`390 × 844`, 5 runs, median / p75)                 |      40 ms / 40 ms |           40 ms / 40 ms |
| Mobile throttled LCP (`4x` CPU + `1.6 Mbps` / `150 ms` RTT, 5 runs) |    556 ms / 560 ms | 564 ms / 564 ms (0 CLS) |
| Wire JS transfer (Desktop / Mobile)                                 |   174.8 / 161.7 kB |    **139.0 / 121.8 kB** |
| LCP image transfer (Desktop `w=384→320` / Mobile `w=750` `q=75→70`) |   3,594 / 21,350 B |    **2,400 / 18,152 B** |
| Median first key to persisted basket (Desktop / Mobile)             |    377 ms / 380 ms |         378 ms / 384 ms |
| Pre-interaction CLS / p75 INP (Desktop / Mobile)                    |  0 / 32 ms / 32 ms |       0 / 24 ms / 16 ms |

These local loopback measurements (`chrome-headless-shell` + synthetic 106–114 kB WebP photos) confirm the client bundle reduction (-34 to -39 kB) and smaller image transfers under identical lab conditions, while standalone `lighthouse` CLI was not installed in this environment to re-score the 2.6 s simulated run directly. Production CDN/image-cache warming and real mobile field p75 remain external checks after release.

### Performance optimization follow-up

Root-cause investigation on `cfb6c9c` identified three causes for the bundle and cold LCP regressions:

1. Importing `PRICING_DISCLOSURES` from the root `@palnadu/contracts` barrel in `PricingDisclosure` and `StorefrontFooter` pulled Zod and admin/import validation schemas into every public storefront client bundle (`~30.8 kB` chunk raw). Exporting `@palnadu/contracts/pricing-disclosures` removes them without duplicating disclosures.
2. `CatalogueImage` imported `next/image` (`~14.3 kB` raw / `5.6 kB` gzipped across `/`, `/products/[slug]`, `/basket`), and `StorefrontHeader` eagerly imported `WorkflowDialog`. Replacing `next/image` with a native responsive `<img srcSet sizes>` + React 19 `preload` helper (preserving `/_next/image` WebP resizing and fallback for local `/uploads/...`) and dynamically importing `WorkflowDialog` only when opening the mobile drawer reduced client JavaScript without adding dependencies.
3. Without `sharp` in storefront app dependencies, uncached `/_next/image` requests pay Next's JS image optimizer cold latency, and default `imageSizes` jumped from `384` to `640` / `750` at `q=75`. Tightening `images` (`formats: ['image/webp']`, `qualities: [70, 75]`, `imageSizes: [64, 128, 320, 480]`, `deviceSizes: [640, 750, 1080, 1200, 1920]`) and using `q=70` on grid/thumbnail slots shrinks desktop and mobile image transfers.

| Measurement (identical synthetic 15-product WebP fixture)           | Before (`cfb6c9c`) |       After (optimized) |
| ------------------------------------------------------------------- | -----------------: | ----------------------: |
| Catalogue `/` First-Load JS (`apps/web` & `apps/storefront`)        |             155 kB |     **116 kB** (-39 kB) |
| Product `/products/[slug]` First-Load JS (`web` / `storefront`)     |       155 / 154 kB |              **116 kB** |
| Basket `/basket` First-Load JS                                      |             155 kB |     **116 kB** (-39 kB) |
| Categories `/categories` First-Load JS                              |             147 kB |     **113 kB** (-34 kB) |
| Guest quotations `/quotations` First-Load JS (`web` / `storefront`) |       151 / 150 kB |        **119 / 118 kB** |
| Desktop cold LCP (`1280 × 800`, 3 cold-cache runs, median / p75)    |    112 ms / 180 ms |         108 ms / 144 ms |
| Desktop warm LCP (`1280 × 800`, 5 runs, median / p75)               |      44 ms / 48 ms |           48 ms / 64 ms |
| Mobile warm LCP (`390 × 844`, 5 runs, median / p75)                 |      40 ms / 40 ms |           40 ms / 40 ms |
| Mobile throttled LCP (`4x` CPU + `1.6 Mbps` / `150 ms` RTT, 5 runs) |    556 ms / 560 ms | 564 ms / 564 ms (0 CLS) |
| Wire JS transfer (Desktop / Mobile)                                 |   174.8 / 161.7 kB |    **139.0 / 121.8 kB** |
| LCP image transfer (Desktop `w=384→320` / Mobile `w=750` `q=75→70`) |   3,594 / 21,350 B |    **2,400 / 18,152 B** |
| Median first key to persisted basket (Desktop / Mobile)             |    377 ms / 380 ms |         378 ms / 384 ms |
| Pre-interaction CLS / p75 INP (Desktop / Mobile)                    |  0 / 32 ms / 32 ms |       0 / 24 ms / 16 ms |

These local loopback measurements (`chrome-headless-shell` + synthetic 106–114 kB WebP photos) confirm the client bundle reduction (-34 to -39 kB) and smaller image transfers under identical lab conditions, while standalone `lighthouse` CLI was not installed in this environment to re-score the 2.6 s simulated run directly. Production CDN/image-cache warming and real mobile field p75 remain external checks after release.

Local review captures use scaled copies of [Rama’s Canon EOS 1Ds Mark III](https://commons.wikimedia.org/wiki/File:Canon_EOS_1Ds_Mark_III_0809.jpg) under [CC BY-SA 2.0 FR](https://creativecommons.org/licenses/by-sa/2.0/fr/) and [John Nuttall’s Canon EOS 3000V](https://commons.wikimedia.org/wiki/File:Canon_EOS_3000V.jpg) under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). No sample photos ship with the application.
