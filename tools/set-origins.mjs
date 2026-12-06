// Points the two sites at each other: the partner network URL in each .hocon (tools and
// link_labels), the partner tool name in the "How to work" line, allowed_peers in each
// manifest and the partner page link in js/site-config.js. Then rebuilds both networks.
//
//   node tools/set-origins.mjs --local
//   node tools/set-origins.mjs --check https://a.example/scam-check/ --recovery https://b.example/
//
// Each URL is the folder that holds that site's agent-manifest.json, ending in "/".
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL = { check: "http://127.0.0.1:8080/", recovery: "http://localhost:8081/" };

const SITES = {
  check: { dir: "scam-check", network: "scam_check", label: "Scam Check" },
  recovery: { dir: "scam-recovery", network: "scam_recovery", label: "Scam Recovery" },
};

/**
 * The tool name the runtime gives a partner network URL (runtime/runner.js, safeName).
 *
 * :param url: The partner network URL.
 * :return: The tool name the model sees.
 */
function toolName(url) {
  const name = new URL(url).pathname.replace(/^\//, "");
  return name.replace(/[^A-Za-z0-9_]/g, "_").replace(/^_+/, "").slice(0, 60) || "tool";
}

/**
 * Read --check and --recovery, or --local.
 *
 * :return: {check, recovery} site bases.
 */
function parseArgs() {
  const args = process.argv.slice(2);
  if (args.includes("--local")) {
    return LOCAL;
  }
  const bases = {};
  for (const key of ["check", "recovery"]) {
    const index = args.indexOf(`--${key}`);
    if (index < 0 || !args[index + 1]) {
      throw new Error("Give --local, or both --check <url> and --recovery <url>.");
    }
    const base = new URL(args[index + 1]).href;
    bases[key] = base.endsWith("/") ? base : `${base}/`;
  }
  return bases;
}

/**
 * Point one site at its partner.
 *
 * :param self: "check" or "recovery".
 * :param partner: The other key.
 * :param bases: The site bases.
 */
async function pointAt(self, partner, bases) {
  const site = SITES[self];
  const other = SITES[partner];
  const newUrl = new URL(other.network, bases[partner]).href;
  const hoconPath = path.join(ROOT, site.dir, `${site.network}.hocon`);
  let hocon = await readFile(hoconPath, "utf8");
  const match = new RegExp(`"(https?://[^"\\s]+/${other.network})"`).exec(hocon);
  if (!match) {
    throw new Error(`${hoconPath} names no ${other.network} partner URL.`);
  }
  const oldUrl = match[1];
  hocon = hocon.split(`"${oldUrl}"`).join(`"${newUrl}"`);
  hocon = hocon.split(` ${toolName(oldUrl)} `).join(` ${toolName(newUrl)} `);
  await writeFile(hoconPath, hocon);

  const manifestPath = path.join(ROOT, site.dir, "agent-manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.allowed_peers = [new URL(newUrl).origin];
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const configPath = path.join(ROOT, site.dir, "js", "site-config.js");
  const config = await readFile(configPath, "utf8");
  await writeFile(configPath, config.replace(/page: "[^"]*"/, `page: "${bases[partner]}"`));

  execFileSync(process.execPath, [path.join(ROOT, "tools", "agentify-website", "scripts", "build_network.mjs"), hoconPath, "--manifest", manifestPath], { stdio: "inherit" });
  console.log(`${site.label} now calls ${newUrl} as tool "${toolName(newUrl)}" (was ${oldUrl}).`);
}

const bases = parseArgs();
await pointAt("check", "recovery", bases);
await pointAt("recovery", "check", bases);
