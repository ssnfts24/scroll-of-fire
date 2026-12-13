"use strict";
/*
 * The Cloudflare seam (Dec 9, 2026 — the own-name road,
 * stage two): the house's half of Namesake's stage-one
 * design. Cloudflare for SaaS carries each seller's name
 * as a custom hostname on the house's zone; a small
 * Worker stands at the seam as the fallback origin
 * (cloudflare/spatt-hostname-worker/); this module is
 * the road that ATTACHES a name: the custom hostname
 * created and its certificate watched, the hostname →
 * shop keeping written to the Worker's KV, the bare
 * name's own zone given its redirect and its email
 * forwarding.
 *
 * Every method answers a plain object and never throws;
 * a refusal is a named reason. The token is read from
 * the environment BY NAME ONLY and never returned,
 * logged, or written anywhere. With any piece missing,
 * cloudflareConfig names the first one and every road
 * above answers its unconfigured state — the S0
 * pattern, a designed answer.
 *
 * NO LIVE CALL IS CLAIMED BY THIS BUILD: no token
 * exists yet. The transport is injected; the suite
 * proves the sequence against doubles shaped from
 * Cloudflare's published API (api.cloudflare.com
 * client v4: zones, custom hostnames, KV values, DNS
 * records, rulesets, email routing). The first live
 * attach is a proof owed on Aaron's sitting — the same
 * sitting the Commons already waits on, since one
 * Cloudflare account carries both.
 */

export const CLOUDFLARE_ENV = {
  token: "CLOUDFLARE_API_TOKEN",
  account: "CLOUDFLARE_ACCOUNT_ID",
  zone: "CLOUDFLARE_ZONE_ID",
  kvNamespace: "CLOUDFLARE_KV_NAMESPACE_ID",
};

function present(env, name) {
  return typeof env[name] === "string" && env[name].length > 0;
}

/* Plug-in order: the token, the account, the house
 * zone (the fallback zone the SaaS product stands on),
 * the KV namespace the Worker reads. */
export function cloudflareConfig(env = process.env) {
  const missing = !present(env, CLOUDFLARE_ENV.token) ? "cloudflare-token"
    : !present(env, CLOUDFLARE_ENV.account) ? "cloudflare-account"
    : !present(env, CLOUDFLARE_ENV.zone) ? "cloudflare-zone"
    : !present(env, CLOUDFLARE_ENV.kvNamespace) ? "cloudflare-kv"
    : null;
  return { configured: !missing, missing };
}

export const CLOUDFLARE_UNCONFIGURED_WORDS =
  "Your name is kept, but the road that makes it answer is not switched on yet: " +
  "the house's Cloudflare account is the same sitting the Commons waits on. " +
  "Your page keeps its house address until it stands.";

function fail(reason, extra) { return { ok: false, reason, ...(extra || {}) }; }

export function createCloudflareClient(env, transport) {
  const cfg = cloudflareConfig(env || {});
  if (!cfg.configured) return { configured: false, missing: cfg.missing };
  const token = env[CLOUDFLARE_ENV.token];
  const account = env[CLOUDFLARE_ENV.account];
  const zone = env[CLOUDFLARE_ENV.zone];
  const kv = env[CLOUDFLARE_ENV.kvNamespace];

  async function call(method, path, body) {
    let res;
    try {
      res = await transport("https://api.cloudflare.com/client/v4" + path, {
        method,
        headers: { authorization: ["Bearer", token].join(" "), "content-type": "application/json" },
        ...(body !== undefined ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}),
      });
    } catch { return fail("provider-unreachable"); }
    const j = res && res.json ? res.json : null;
    if (!j || j.success !== true) {
      const errs = j && Array.isArray(j.errors) ? j.errors : [];
      return fail("provider-refused", { detail: errs.map((e) => String(e.message || "").slice(0, 120)).join("; ").slice(0, 200) });
    }
    return { ok: true, result: j.result };
  }

  return {
    configured: true,

    /* The house zone's own Cloudflare nameservers —
       the pair a house-sold name is registered under,
       so its zone can stand in this same account. */
    async zoneNameservers() {
      const r = await call("GET", "/zones/" + zone);
      if (!r.ok) return r;
      const ns = (r.result && r.result.name_servers) || [];
      return ns.length ? { ok: true, nameservers: ns } : fail("provider-shape");
    },

    /* A name's own zone in the account (the bare name's
       redirect and its email live there). Idempotent in
       the road's use: an existing zone is read, not
       remade. Answers the zone's id and the nameservers
       Cloudflare assigned it — the pair the registrar
       must be told. */
    async ensureZone(name) {
      const found = await call("GET", "/zones?name=" + encodeURIComponent(name) + "&account.id=" + encodeURIComponent(account));
      if (!found.ok) return found;
      const existing = Array.isArray(found.result) ? found.result[0] : null;
      if (existing) return { ok: true, zoneId: existing.id, nameservers: existing.name_servers || [], created: false };
      const made = await call("POST", "/zones", { name, account: { id: account }, type: "full" });
      if (!made.ok) return made;
      return { ok: true, zoneId: made.result.id, nameservers: made.result.name_servers || [], created: true };
    },

    /* The custom hostname on the house zone: www.<name>
       is the served address (apex proxying is an
       Enterprise road; the bare name redirects — the
       paper's honest shape). */
    async createCustomHostname(hostname) {
      const r = await call("POST", "/zones/" + zone + "/custom_hostnames", {
        hostname,
        ssl: {
          method: "http", type: "dv",
          settings: { http2: "on", tls_1_3: "on", min_tls_version: "1.2" },
        },
      });
      if (!r.ok) return r;
      return { ok: true, id: r.result.id, status: r.result.status || "", sslStatus: (r.result.ssl && r.result.ssl.status) || "" };
    },
    async customHostnameStanding(hostname) {
      const r = await call("GET", "/zones/" + zone + "/custom_hostnames?hostname=" + encodeURIComponent(hostname));
      if (!r.ok) return r;
      const row = Array.isArray(r.result) ? r.result[0] : null;
      if (!row) return fail("not-found");
      return {
        ok: true, id: row.id, status: row.status || "",
        sslStatus: (row.ssl && row.ssl.status) || "",
        active: row.status === "active" && (!row.ssl || row.ssl.status === "active"),
      };
    },

    /* The Worker's keeping: hostname -> slug, written
       for both the www name and the bare name (the bare
       name's own zone redirects before the Worker is
       reached, but the keeping names it too, so no road
       disagrees about whose name it is). */
    async putHostname(hostname, slug) {
      const r = await call("PUT",
        "/accounts/" + account + "/storage/kv/namespaces/" + kv + "/values/" + encodeURIComponent(hostname),
        String(slug));
      return r.ok ? { ok: true } : r;
    },
    async deleteHostname(hostname) {
      const r = await call("DELETE",
        "/accounts/" + account + "/storage/kv/namespaces/" + kv + "/values/" + encodeURIComponent(hostname));
      return r.ok ? { ok: true } : r;
    },

    /* The bare name, in its own zone: a proxied AAAA
       100:: stands the apex up so the redirect rule can
       answer, and the dynamic-redirect entrypoint sends
       the bare name to its www, path and query kept. */
    async bareNameRedirect(zoneId, name) {
      const rec = await call("POST", "/zones/" + zoneId + "/dns_records", {
        type: "AAAA", name, content: "100::", proxied: true, ttl: 1,
        comment: "SPATT own-name: stands the bare name up for its redirect",
      });
      if (!rec.ok && !/already|exists/i.test(rec.detail || "")) return rec;
      const rules = await call("PUT", "/zones/" + zoneId + "/rulesets/phases/http_request_dynamic_redirect/entrypoint", {
        name: "SPATT own-name: the bare name goes to its www",
        kind: "zone", phase: "http_request_dynamic_redirect",
        rules: [{
          description: "bare name to www",
          expression: "(http.host eq \"" + name + "\")",
          action: "redirect",
          action_parameters: {
            from_value: {
              status_code: 301,
              preserve_query_string: true,
              target_url: { expression: "\"https://www.\" & http.host & http.request.uri.path" },
            },
          },
          enabled: true,
        }],
      });
      return rules.ok ? { ok: true } : rules;
    },

    /* Email forwarding on the name's own zone: the
       routing DNS (MX and its kin) written by
       Cloudflare's own road, routing enabled, and one
       rule — the seller's address forwards to the inbox
       they already read. A destination stands only when
       the seller has verified it at the account; the
       road reports that standing rather than pretending
       the forward works. */
    async destinationStanding(email) {
      const r = await call("GET", "/accounts/" + account + "/email/routing/addresses");
      if (!r.ok) return r;
      const rows = Array.isArray(r.result) ? r.result : [];
      const row = rows.find((a) => String(a.email || "").toLowerCase() === String(email).toLowerCase());
      if (!row) return { ok: true, standing: false, verified: false };
      return { ok: true, standing: true, verified: !!row.verified };
    },
    async emailForwarding(zoneId, name, address, destination) {
      const dns = await call("POST", "/zones/" + zoneId + "/email/routing/dns", { name });
      if (!dns.ok) return dns;
      const on = await call("POST", "/zones/" + zoneId + "/email/routing/enable", {});
      if (!on.ok) return on;
      const rule = await call("POST", "/zones/" + zoneId + "/email/routing/rules", {
        name: "SPATT own-name: the shop's address",
        enabled: true,
        matchers: [{ type: "literal", field: "to", value: address }],
        actions: [{ type: "forward", value: [destination] }],
        priority: 0,
      });
      return rule.ok ? { ok: true } : rule;
    },
  };
}
