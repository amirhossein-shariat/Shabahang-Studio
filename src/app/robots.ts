import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/seo";

/** Search engines and AI assistants are welcome on every public page. The demo panel, sign-in, the printable price list and the content model are not for indexing. */
const PRIVATE = ["/fa/panel", "/en/panel", "/fa/login", "/en/login", "/fa/verify", "/en/verify", "/fa/reset", "/en/reset", "/api/", "/fa/price-list/", "/en/price-list/", "/content-model.json"];
/** AI crawlers named explicitly so the intent is unambiguous (generative-engine visibility). */
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "cohere-ai", "Bytespider", "Amazonbot", "meta-externalagent", "DuckAssistBot", "MistralAI-User"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
