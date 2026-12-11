# AI bots

**Policy:** AI search and user-fetch bots are welcome; AI training crawlers are not.

- **Allowed:** OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User. Our pages can then appear in AI answers and open when someone asks for them in ChatGPT, Claude or Perplexity.
- **Kept out:** GPTBot, ClaudeBot, Google-Extended, CCBot (training), generic scrapers and HeadlessChrome.

**SEO-tool crawlers:** kept out, because they send no visitors: AhrefsBot, AhrefsSiteAudit, SemrushBot, SiteAuditBot, MJ12bot, DotBot, BLEXBot, DataForSeoBot, Barkrowler, serpstatbot. Search engines (Googlebot, Bingbot and the rest) still follow `User-agent: *` and may crawl everything but `/admin`.

Where it's set:

- `apps/web/public/robots.txt` (checked by `e2e/seo.spec.ts`).
- Zone-level settings (AI Crawl Control, "Block AI bots", WAF rules) belong to the shared `jgb.solutions` zone and are managed in Cloudflare, not from this repo.
