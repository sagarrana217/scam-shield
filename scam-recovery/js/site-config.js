// Where the partner site lives. tools/set-origins.mjs rewrites these URLs, together with
// the .hocon and agent-manifest.json, when the sites move between local and hosted.

/**
 * Addresses that change between a local check and the hosted site.
 */
export class SiteConfig {
  /** The Scam Check site, which this site's assistant may ask after the visitor agrees. */
  static PARTNER = {
    name: "Scam Check",
    page: "https://sagarrana217.github.io/scam-shield/scam-check/",
  };
}
