# BACKLOG

IDs: B- (bug), F- (feature), D- (planning/design). Priority: Hög, Medel, Låg.

## Proposed runs

Prioriterat för: säkerhet och synliga fel först, sedan nya funktioner. Grupperna A–D från 2026-11-19 är byggda och publicerade; adminsidan öppnas när ägaren slagit på Cloudflare Access (F-002).

- **A** – standard model, medium level – Säkerhetsfynd
  - B-001 – Rätta textavkodningen i ingresser och byt ut de långsamma mönstren, så att fynden stängs och Workern inte kan låsa sig på konstig text
  - B-002 – Uppdatera utvecklingsverktyget wrangler så att de kända säkerhetshålen i det försvinner
- **B** – standard model, medium level – Småtillägg
  - F-015 – RSS-flöde
  - F-016 – Sök
  - F-017 – Lästid per inlägg
  - F-019 – Besöksstatistik utan kakor
- **C** – strong model, high level – Bilder via länk och bildram – väntar på svar
  - F-012 – Stor bild i text
  - F-013 – Bildram att dra i sidled
  - Fråga: Bilder via länk till bild som ligger någon annanstans, innan uppladdning finns? Rekommendation: ja.
  - Fråga: Effekten i bildramen: båge där yttre bilder lyfts upp, eller som skivomslag där yttre bilder också krymper/vrids? Ingen rekommendation.
- Parkerat: F-014 (bilduppladdning), F-020 (kommentarer)

## Open

| ID | Prio | Status | Description |
|----|------|--------|-------------|
| B-001 | Medel | Pågår 2026-12-20 (main, denna session) | Code scanning (CodeQL) findings, reported by trythis-infra 2026-12-07 (all "high"). Assessment: none can be exploited by visitors – the text they concern is always HTML-escaped before it is shown, post HTML is cleaned (HTMLRewriter allowlist) before it is stored, only the logged-in owner can write content, and the auth.js regexes only run on the owner's config and on Cloudflare-signed token data. Real defects: (1) double unescaping in `stripTags` (`&amp;` decoded first) shows e.g. a written "&lt;" as "<" in intros – display bug, not XSS; (2) the read-more, script/style and trailing-slash regexes are slow on pathological input (measured ~1.5 s on 60 KB), which could hit the Worker CPU limit if such input ever reached them. Fix: decode `&amp;` last; replace `stripTags` with a single-pass tag stripper; match the read-more marker as the sanitizer's exact canonical string instead of a regex; trim trailing slashes with a loop; cap stored post size (e.g. 1 MB); add tests; confirm the alerts close on the next scan. |
| B-002 | Medel | Pågår 2026-12-20 (main, denna session) | Development tool wrangler 4.165 pulls in vulnerable `ws` (GHSA-37g9-w4hg-h9qr, high) and `semver` (moderate) via miniflare; reported by trythis-infra 2026-12-20, confirmed with npm audit (3 high). Affects only local development and the Cloudflare build step, not the code running in the Worker. Fix: `npm install -D wrangler@latest` (fixed from 4.171), run tests, smoke test and a dry-run deploy, check npm audit is clean, confirm the next Cloudflare build succeeds. |
| D-001 | Hög | Klar 2026-11-20 | Automatic publishing: connect GitHub repo to Cloudflare Workers Builds (one-time action by the user), deploy on push to main. Include D1 migrations in the build. |
| F-001 | Hög | Publicerad, admin väntar på inloggning (F-002) | Base site: Cloudflare Worker + D1, public site on a subdomain of trythis.one. Include WEB.md basics. |
| F-002 | Hög | Byggd; väntar på ägarens Access-inställning | Admin login via Cloudflare Access on `/admin` (no own password handling). |
| F-003 | Hög | Publicerad, admin väntar på inloggning (F-002) | Posts: create/edit/delete, statuses draft, published, scheduled (publish time). Autosave of drafts. |
| F-004 | Hög | Publicerad, admin väntar på inloggning (F-002) | Editor (WYSIWYG + markdown shortcuts): bold, italic, headings, bullet/numbered lists, align left/centre/right, quotes, code blocks. |
| F-005 | Medel | Publicerad, admin väntar på inloggning (F-002) | Custom tags: create freely on posts; tag pages listing all posts with a tag. |
| F-006 | Medel | Publicerad, admin väntar på inloggning (F-002) | Archive: posts grouped per month with count, e.g. "January (5)", grouped per year. Hide empty months. Older years collapsed. The latest year that has posts is expanded by default (e.g. 2027 without posts → 2026 is expanded). |
| F-007 | Medel | Publicerad, admin väntar på inloggning (F-002) | Themes: Clean and Magazine, built exactly as in the design proposal (D-002); the owner picks one in admin under Theme, plus Magazine's typography (classic/modern). Dark mode follows the visitor's setting. Fonts are self-hosted (not loaded from Google's servers) to avoid sending visitors' IP addresses to Google (GDPR). |
| F-008 | Medel | Publicerad, admin väntar på inloggning (F-002) | Preview a post exactly as visitors will see it before publishing. |
| F-009 | Medel | Publicerad, admin väntar på inloggning (F-002) | Static pages (e.g. "About me") alongside posts. |
| F-010 | Medel | Publicerad, admin väntar på inloggning (F-002) | Clean URLs (slugs) and share info (title, description, image) for social media. |
| F-011 | Medel | Publicerad, admin väntar på inloggning (F-002) | Export all content (posts, pages, tags) as a backup with one click. |
| F-012 | Medel | | Large image in post text. Initially via link to an externally hosted image (question open). |
| F-013 | Medel | | Image strip that can be dragged sideways; outer images are pushed up (arc), images keep their proportions. Exact effect: question open. |
| F-015 | Låg | Pågår 2026-12-20 (main, denna session) | RSS feed. |
| F-016 | Låg | Pågår 2026-12-20 (main, denna session) | Search. |
| F-017 | Låg | Pågår 2026-12-20 (main, denna session) | Reading time per post. |
| F-019 | Låg | Pågår 2026-12-20 (main, denna session) | Cookie-free visitor statistics (Cloudflare Web Analytics). No cookie banner needed. |
| F-021 | Medel | Publicerad, admin väntar på inloggning (F-002) | Featured posts: up to 5 posts marked "Featured" in the editor are shown at the top of the home page as a large slider. Manual only: arrows, dots and swipe; never auto-advances. In the Magazine theme the slides have a clear gap between them while sliding. The first featured post is the most prominent element on the page. Featured posts are not repeated in the "Latest" list. Replaces F-018. |
| F-022 | Hög | Publicerad, admin väntar på inloggning (F-002) | Read-more break: the author places a "Read more" break in the editor. Text above it is the intro shown with the title on the home page; the rest needs a click on "Read more". |
| F-023 | Medel | Publicerad, admin väntar på inloggning (F-002) | Subtle animations where they fit: content rises in on load, slider slides, archive months fold out, underline and arrow on hover, toggles. Respect "reduce motion". |
| F-014 | Låg | Parkerad | Image upload to Cloudflare R2. Waiting: owner does not want to use account storage for media yet. |
| F-020 | Låg | Parkerad | Comments. Advised against for now: spam protection, moderation and GDPR. |

## Done

| ID | Description |
|----|-------------|
| D-002 | Design proposal approved 2026-11-19: https://claude.ai/artifact/EFsWzcVxS7LAxs4oko3b1h (Clean and Magazine themes, admin views incl. theme picker). The build follows it. |
| F-018 | Pin posts to the top. Replaced by F-021 (featured posts), 2026-11-18. |
