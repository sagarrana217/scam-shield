// Where the partner site lives. tools/set-origins.mjs rewrites these URLs, together with
// the .hocon and agent-manifest.json, when the sites move between local and hosted.

/**
 * Addresses that change between a local check and the hosted site.
 */
export class SiteConfig {
  /** The Scam Recovery site, which this site's assistant may ask after the visitor agrees. */
  static PARTNER = {
    name: "Scam Recovery",
    page: "https://scam-recovery-india.netlify.app/",
  };
}
