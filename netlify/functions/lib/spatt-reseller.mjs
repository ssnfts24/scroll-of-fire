"use strict";
/*
 * The reseller road (Dec 9, 2026 — the own-name road,
 * stage two): ONE provider module behind ONE interface,
 * so the house's registrar is a choice, not a marriage.
 * Namesake's paper recommends NameSilo (lowest cost at
 * our size, no application, free API, privacy included);
 * Porkbun stands second (the plainest JSON API, about
 * 76 cents more a name). The core above this module
 * (spatt-names-core.mjs) speaks only the interface; the
 * provider is chosen by the environment, and swapping is
 * one module's work, never the road's.
 *
 * THE INTERFACE (every method answers a plain object and
 * never throws; a refusal is a named reason, not a crash):
 *   check(names)            -> { ok, results: [{ name,
 *                              available, premium,
 *                              priceCents, renewCents }] }
 *   register({ name, registrant, nameservers })
 *                           -> { ok, orderId }
 *   renew(name)             -> { ok }
 *   renewQuoteCents(name)   -> { ok, priceCents }
 *   info(name)              -> { ok, expiresAt, locked,
 *                              privacy, nameservers,
 *                              registrantContactId }
 *   unlock(name)            -> { ok }
 *   sendAuthCode(name)      -> { ok, delivery: "email" }
 *   setNameservers(name, ns)-> { ok }
 *
 * THE SELLER IS THE REGISTRANT — the paper's law, and a
 * trap refused: a name the seller cannot leave with is
 * not sold here. On NameSilo the registration carries a
 * contact profile made from the seller's own facts
 * (contactAdd), associated to the name as its registrant
 * before the road calls the name kept; if the association
 * cannot be proven, register() answers so, by name, and
 * the core leaves the order in its named unkept state for
 * the house's hand — never silent. On Porkbun the API
 * registers under the account's default contact and
 * takes no contact fields at creation, so the client
 * sets the seller's contact on the name directly after
 * (updateContacts); the same unkept honesty applies.
 *
 * THE AUTH CODE NEVER TRAVELS THIS ROAD'S KEEPING.
 * NameSilo does not return the EPP code to the API at
 * all: retrieveAuthCode EMAILS it to the name's own
 * administrative contact — the seller. The transfer-out
 * walk is therefore: unlock, ask the registrar to email
 * the code to the seller, and tell the seller plainly
 * where it went. No code is ever read, stored, or logged
 * by the house.
 *
 * KEYS BY NAME ONLY. The key values are read from the
 * environment and never returned, logged, or written
 * anywhere. With no key standing, resellerConfig names
 * the first missing piece and every road above answers
 * its unconfigured state — the S0 pattern: a designed
 * answer, never an error storm. NameSilo carries its
 * key in the call's query string (that is the provider's
 * own shape); the URL a key rides in is never logged.
 *
 * NO LIVE CALL IS CLAIMED BY THIS BUILD: no keys exist
 * yet. The transports are injected; the suite proves the
 * road against doubles shaped from the providers'
 * published APIs (NameSilo's API reference and blog;
 * Porkbun's published v3 documentation and spec), and
 * the first live calls are proofs owed on Aaron's
 * sitting, named in the build record.
 */

export const RESELLER_ENV = {
  provider: "SPATT_RESELLER_PROVIDER",
  namesiloKey: "NAMESILO_API_KEY",
  porkbunKey: "PORKBUN_API_KEY",
  porkbunSecret: "PORKBUN_SECRET_KEY",
};

export const RESELLER_PROVIDERS = ["namesilo", "porkbun"];

function present(env, name) {
  return typeof env[name] === "string" && env[name].length > 0;
}

/* The road's connectedness, in the deep door's shape:
 * `configured` lights only when the chosen provider's
 * whole credential stands; `missing` names the first
 * missing piece, in plug-in order. */
export function resellerConfig(env = process.env) {
  const wanted = String(env[RESELLER_ENV.provider] || "namesilo").toLowerCase();
  const provider = RESELLER_PROVIDERS.includes(wanted) ? wanted : "namesilo";
  const missing = provider === "namesilo"
    ? (present(env, RESELLER_ENV.namesiloKey) ? null : "namesilo-key")
    : !present(env, RESELLER_ENV.porkbunKey) ? "porkbun-key"
    : !present(env, RESELLER_ENV.porkbunSecret) ? "porkbun-secret"
    : null;
  return { configured: !missing, provider, missing };
}

export const RESELLER_UNCONFIGURED_WORDS =
  "The house cannot sell names yet: the registrar road is not switched on. " +
  "Your page keeps its house address, and your Spark will say so plainly " +
  "when the road stands.";

/* ---------- shared shaping ---------- */

export function splitName(name) {
  const n = String(name || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  const i = n.lastIndexOf(".");
  if (i < 1 || i === n.length - 1) return null;
  const sld = n.slice(0, i);
  const tld = n.slice(i + 1);
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(sld)) return null;
  if (!/^[a-z]{2,}$/.test(tld)) return null;
  return { name: n, sld, tld };
}

function dollarsToCents(v) {
  const n = Number.parseFloat(String(v == null ? "" : v).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

function fail(reason) { return { ok: false, reason }; }

/* ---------- NameSilo ----------
 * GET https://www.namesilo.com/api/<op>?version=1&type=json&key=<key>
 * Success is reply.code 300 (301 on registration means:
 * registered, but some given hosts were refused and the
 * registrar's own nameservers stand — the core reads
 * that as registered with a nameserver debt, never as
 * clean). Prices ride the availability answer itself.
 * The transport answers { status, json }. */
function createNamesiloClient(env, transport) {
  const key = env[RESELLER_ENV.namesiloKey];
  async function call(op, params) {
    const qs = new URLSearchParams({ version: "1", type: "json", key, ...params });
    let res;
    try {
      res = await transport("https://www.namesilo.com/api/" + op + "?" + qs.toString(), { method: "GET" });
    } catch { return fail("provider-unreachable"); }
    const reply = res && res.json && res.json.reply ? res.json.reply : null;
    if (!reply) return fail("provider-shape");
    const code = String(reply.code || "");
    if (code !== "300" && code !== "301") {
      return { ok: false, reason: "provider-refused", code, detail: String(reply.detail || "").slice(0, 200) };
    }
    return { ok: true, reply, partial: code === "301" };
  }
  /* the availability buckets arrive as a single object
     or an array, a name as a bare string or as an entry
     carrying its price — read generously, claim only
     what stands in the answer */
  function bucketEntries(bucket) {
    if (!bucket) return [];
    const d = bucket.domain;
    if (d == null) return [];
    return (Array.isArray(d) ? d : [d]).map((e) => {
      if (typeof e === "string") return { name: e.toLowerCase(), priceCents: null };
      const name = String(e["$t"] || e.name || e.domain || "").toLowerCase();
      return { name, priceCents: dollarsToCents(e.price) };
    }).filter((e) => e.name);
  }
  return {
    provider: "namesilo",
    async check(names) {
      const out = await call("checkRegisterAvailability", { domains: names.join(",") });
      if (!out.ok) return out;
      const avail = new Map(bucketEntries(out.reply.available).map((e) => [e.name, e.priceCents]));
      const prem = new Map(bucketEntries(out.reply.premium).map((e) => [e.name, e.priceCents]));
      const results = names.map((name) => {
        if (prem.has(name)) return { name, available: true, premium: true, priceCents: prem.get(name), renewCents: null };
        if (avail.has(name)) return { name, available: true, premium: false, priceCents: avail.get(name), renewCents: null };
        return { name, available: false, premium: false, priceCents: null, renewCents: null };
      });
      return { ok: true, results };
    },
    async register({ name, registrant, nameservers }) {
      /* the seller's own contact first, so the name is
         born standing in their name */
      let contactId = null;
      if (registrant) {
        const c = await call("contactAdd", {
          nickname: ("spatt-" + name).slice(0, 30),
          first_name: registrant.firstName || "",
          last_name: registrant.lastName || "",
          address: registrant.address || "",
          city: registrant.city || "",
          state: registrant.state || "",
          zip: registrant.postalCode || "",
          country: registrant.country || "",
          email: registrant.email || "",
          phone: registrant.phone || "",
        });
        if (!c.ok) return { ok: false, reason: "registrant-unkept", detail: c.reason };
        contactId = c.reply.contact_id || c.reply.contactId || null;
        if (!contactId) return fail("registrant-unkept");
      }
      const params = { domain: name, years: "1", private: "1", auto_renew: "0" };
      (nameservers || []).slice(0, 13).forEach((ns, i) => { params["ns" + (i + 1)] = ns; });
      const r = await call("registerDomain", params);
      if (!r.ok) return r;
      if (contactId) {
        const a = await call("contactDomainAssociate", {
          domain: name, contact_id: String(contactId),
          registrant: "1", admin: "1", tech: "1", billing: "1",
        });
        if (!a.ok) return { ok: false, reason: "registrant-unkept", registered: true, detail: a.reason };
      }
      return { ok: true, orderId: r.reply.order_id || r.reply.orderId || null, nameserverDebt: !!r.partial };
    },
    async renew(name) {
      const r = await call("renewDomain", { domain: name, years: "1" });
      return r.ok ? { ok: true } : r;
    },
    async renewQuoteCents(name) {
      const parts = splitName(name);
      if (!parts) return fail("shape");
      const r = await call("getPrices", {});
      if (!r.ok) return r;
      /* getPrices answers per-TLD prices in shapes that
         have shifted over the API's life; read the known
         ones and claim nothing else */
      const prices = r.reply.prices || r.reply;
      const entry = prices ? (prices[parts.tld] || prices["." + parts.tld]) : null;
      const cents = entry ? dollarsToCents(entry.renewal || entry.renew || entry) : null;
      return cents == null ? fail("provider-shape") : { ok: true, priceCents: cents };
    },
    async info(name) {
      const r = await call("getDomainInfo", { domain: name });
      if (!r.ok) return r;
      const rp = r.reply;
      const nsRaw = rp.nameservers && rp.nameservers.nameserver;
      const nameservers = nsRaw == null ? [] : (Array.isArray(nsRaw) ? nsRaw : [nsRaw]).map((n) => String(typeof n === "string" ? n : (n["$t"] || "")).toLowerCase()).filter(Boolean);
      return {
        ok: true,
        expiresAt: rp.expires ? String(rp.expires) : null,
        locked: String(rp.locked || "").toLowerCase() === "yes" || rp.locked === true,
        privacy: String(rp.private || "").toLowerCase() === "yes" || rp.private === true,
        nameservers,
        registrantContactId: rp.contact_ids && rp.contact_ids.registrant ? String(rp.contact_ids.registrant) : null,
      };
    },
    async unlock(name) {
      const r = await call("domainUnlock", { domain: name });
      return r.ok ? { ok: true } : r;
    },
    async sendAuthCode(name) {
      /* NameSilo emails the code to the name's own
         administrative contact; it is never returned to
         this road, by the registrar's own policy */
      const r = await call("retrieveAuthCode", { domain: name });
      return r.ok ? { ok: true, delivery: "email" } : r;
    },
    async setNameservers(name, ns) {
      const params = { domain: name };
      (ns || []).slice(0, 13).forEach((h, i) => { params["ns" + (i + 1)] = h; });
      const r = await call("changeNameServers", params);
      return r.ok ? { ok: true } : r;
    },
  };
}

/* ---------- Porkbun ----------
 * POST https://api.porkbun.com/api/json/v3/<road>, the
 * two keys riding the JSON body (its published shape).
 * Success is status "SUCCESS". Registration takes its
 * cost in pennies, exactly the checked price, and
 * cannot register premium names at all — the client
 * says so by name rather than failing quietly. */
function createPorkbunClient(env, transport) {
  const auth = { apikey: env[RESELLER_ENV.porkbunKey], secretapikey: env[RESELLER_ENV.porkbunSecret] };
  async function call(road, body) {
    let res;
    try {
      res = await transport("https://api.porkbun.com/api/json/v3/" + road, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...auth, ...(body || {}) }),
      });
    } catch { return fail("provider-unreachable"); }
    const j = res && res.json ? res.json : null;
    if (!j || j.status !== "SUCCESS") {
      return { ok: false, reason: "provider-refused", detail: String((j && j.message) || "").slice(0, 200) };
    }
    return { ok: true, json: j };
  }
  async function checkOne(name) {
    const r = await call("domain/checkDomain/" + name, {});
    if (!r.ok) return { name, error: r.reason };
    const resp = r.json.response || {};
    return {
      name,
      available: String(resp.avail || "").toLowerCase() === "yes",
      premium: String(resp.premium || "").toLowerCase() === "yes",
      priceCents: dollarsToCents(resp.price),
      renewCents: resp.additional && resp.additional.renewal ? dollarsToCents(resp.additional.renewal.price) : null,
    };
  }
  return {
    provider: "porkbun",
    async check(names) {
      /* one name per call on this provider, and its
         published pace is one check per ten seconds —
         the walk checks a handful, never a crowd */
      const results = [];
      for (const name of names) {
        const one = await checkOne(name);
        if (one.error) return fail(one.error);
        results.push(one);
      }
      return { ok: true, results };
    },
    async register({ name, registrant, nameservers }) {
      const chk = await checkOne(name);
      if (chk.error) return fail(chk.error);
      if (!chk.available) return fail("provider-refused");
      if (chk.premium) return { ok: false, reason: "premium-not-on-this-provider" };
      if (chk.priceCents == null) return fail("provider-shape");
      const r = await call("domain/create/" + name, {
        cost: chk.priceCents, agreeToTerms: "yes", whoisPrivacy: true,
      });
      if (!r.ok) return r;
      let unkept = false;
      if (nameservers && nameservers.length) {
        const ns = await this.setNameservers(name, nameservers);
        if (!ns.ok) unkept = true;
      }
      if (registrant) {
        const c = await call("domain/updateContacts/" + name, {
          contacts: {
            registrant: {
              firstName: registrant.firstName || "", lastName: registrant.lastName || "",
              address: registrant.address || "", city: registrant.city || "",
              state: registrant.state || "", zip: registrant.postalCode || "",
              country: registrant.country || "", email: registrant.email || "",
              phone: registrant.phone || "",
            },
          },
        });
        if (!c.ok) unkept = true;
      }
      return unkept
        ? { ok: false, reason: "registrant-unkept", registered: true }
        : { ok: true, orderId: r.json.orderId || null, nameserverDebt: false };
    },
    async renew(name) {
      const chk = await checkOne(name);
      if (chk.error) return fail(chk.error);
      const cost = chk.renewCents != null ? chk.renewCents : chk.priceCents;
      if (cost == null) return fail("provider-shape");
      const r = await call("domain/renew/" + name, { cost });
      return r.ok ? { ok: true } : r;
    },
    async renewQuoteCents(name) {
      const chk = await checkOne(name);
      if (chk.error) return fail(chk.error);
      const cents = chk.renewCents != null ? chk.renewCents : chk.priceCents;
      return cents == null ? fail("provider-shape") : { ok: true, priceCents: cents };
    },
    async info(name) {
      const r = await call("domain/get/" + name, {});
      if (!r.ok) return r;
      const d = r.json.domain || {};
      return {
        ok: true,
        expiresAt: d.expireDate ? String(d.expireDate) : null,
        locked: Number(d.securityLock || 0) === 1,
        privacy: Number(d.whoisPrivacy || 0) === 1,
        nameservers: [],
        registrantContactId: null,
      };
    },
    async unlock(name) {
      const r = await call("domain/updateSecurityLock/" + name, { status: "0" });
      return r.ok ? { ok: true } : r;
    },
    async sendAuthCode(name) {
      /* this provider's published v3 roads, as read for
         this build, carry no auth-code delivery call;
         the walk says so plainly rather than inventing
         one — the NameSilo road carries the walk whole */
      return { ok: false, reason: "auth-code-road-unproven" };
    },
    async setNameservers(name, ns) {
      const r = await call("domain/updateNs/" + name, { ns: ns || [] });
      return r.ok ? { ok: true } : r;
    },
  };
}

/* The client, or the named unconfigured answer. The
 * transport is the function's fetch, shaped
 * { status, json }; tests hand a double. */
export function createResellerClient(env, transport) {
  const cfg = resellerConfig(env || {});
  if (!cfg.configured) return { configured: false, provider: cfg.provider, missing: cfg.missing };
  const client = cfg.provider === "porkbun"
    ? createPorkbunClient(env, transport)
    : createNamesiloClient(env, transport);
  return { configured: true, provider: cfg.provider, client };
}
