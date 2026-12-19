#!/usr/bin/env node
// hunt-dead-controls.mjs — the whole-site dead button / dead link hunt.
//
// Walks every HTML page under docs/ and reports, with page + element:
//   BROKEN-LINK    internal href/src/action target that does not resolve
//   DEAD-FRAGMENT  #fragment with no matching id/name in the target page
//   EMPTY-LINK     href="" / href="#" / javascript: placeholder links
//   NO-HREF        <a> with no href and no handler (renders, goes nowhere)
//   GHOST-HANDLER  inline on* handler calling a function no loaded script defines
//   DEAD-BUTTON    <button>/<input type=button> with no wiring evidence
//   DEAD-FORM      <form> with no action, no onsubmit, no script wiring
//
// Wiring evidence for a control: an inline on* attribute; membership of a
// form (for submit/reset); its id, a class, or a data-* attribute name
// referenced by any script the page loads (inline or local src); or an
// entry in the named-exceptions list below (each with its reason — the
// coverage check's discipline: zero unexplained, exceptions named).
//
// Usage: node scripts/hunt-dead-controls.mjs [--json] [--page substr]

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const pageFilter = args.includes('--page') ? args[args.indexOf('--page') + 1] : null;

// ---- named exceptions: page -> [{ match, reason }] -------------------------
// A suspect matching one of these is reported as EXCEPTION, never silently
// dropped. Keep this list honest: each entry names why the control is fine.
const EXCEPTIONS = [
  // Hand-verified during the Dec 19, 2026 whole-site makeover
  // (~/workspace/your_files/site-makeover-2026-12-19.md). Each entry was
  // read in its page and its scripts before it was named here.
  { page: 'index.html', match: 'spark-intro-show',
    reason: 'hidden until the Spark seats it; spark-presence.js loads spark-intro.js on the fly and spark-intro.js binds #spark-intro-show' },
  { page: 'ledger.html', match: '<a href="#">',
    reason: 'the Continue Practice link: living-codex.js sets its href from the unfinished practice\u2019s page, and the row hides when no practice stands' },
  { page: 'living-time-sphere.html', match: 'sphere-mode-today',
    reason: 'bound by constructed id (sphere-mode-${mode}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-mode-passage',
    reason: 'bound by constructed id (sphere-mode-${mode}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-field-range-now',
    reason: 'bound by template id (sphere-field-range-${range}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-field-range-today',
    reason: 'bound by template id (sphere-field-range-${range}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-field-range-pattern-week',
    reason: 'bound by template id (sphere-field-range-${range}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-field-range-pattern-moon',
    reason: 'bound by template id (sphere-field-range-${range}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-field-range-pattern-year',
    reason: 'bound by template id (sphere-field-range-${range}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-field-range-historical',
    reason: 'bound by template id (sphere-field-range-${range}) in living-time-sphere-ui.js; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-layered-prev',
    reason: 'bound in sphere-layered-years.js, loaded on demand with the layered module; R1.7 ground, verified only' },
  { page: 'living-time-sphere.html', match: 'sphere-layered-next',
    reason: 'bound in sphere-layered-years.js, loaded on demand with the layered module; R1.7 ground, verified only' },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

const scriptCache = new Map();
function readScript(absPath) {
  if (!scriptCache.has(absPath)) {
    try { scriptCache.set(absPath, readFileSync(absPath, 'utf8')); }
    catch { scriptCache.set(absPath, null); }
  }
  return scriptCache.get(absPath);
}

function urlNormalize(baseSegs, pathPart) {
  // URL-style resolution: '..' clamps at the root, never escapes it.
  const segs = pathPart.startsWith('/') ? [] : [...baseSegs];
  for (const seg of pathPart.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') { if (segs.length) segs.pop(); continue; }
    segs.push(seg);
  }
  return segs;
}

function resolveInternal(pageAbs, raw, baseSegs) {
  // returns { path, fragment } for internal refs, null for external/special
  if (!raw || typeof raw !== 'string') return null;
  const v = raw.trim();
  if (/^(https?:)?\/\//i.test(v)) return null;
  if (/^(mailto:|tel:|sms:|data:|blob:|about:|chrome:)/i.test(v)) return null;
  if (/^javascript:/i.test(v)) return { js: true };
  const hashAt = v.indexOf('#');
  const beforeHash = hashAt === -1 ? v : v.slice(0, hashAt);
  const fragment = hashAt === -1 ? '' : v.slice(hashAt + 1);
  const pathPart = decodeURIComponent(beforeHash.split('?')[0]);
  if (pathPart === '') return { path: pageAbs, fragment: decodeURIComponent(fragment || '') };
  const segs = urlNormalize(pathPart.startsWith('/') ? [] : baseSegs, pathPart);
  return { path: join(DOCS, ...segs), fragment: decodeURIComponent(fragment || '') };
}

function targetExists(abs) {
  if (existsSync(abs)) {
    const st = statSync(abs);
    if (st.isDirectory()) return existsSync(join(abs, 'index.html'));
    return true;
  }
  // extensionless page refs resolve to .html on this host's pretty-url road
  if (!abs.endsWith('.html') && existsSync(abs + '.html')) return true;
  return false;
}

const ATTR_RE = /([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
function attrsOf(tagText) {
  const out = {};
  let m;
  ATTR_RE.lastIndex = 0;
  while ((m = ATTR_RE.exec(tagText))) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? '';
  // bare attributes (hidden, disabled, data-foo with no value): strip the
  // quoted strings and the tag name, then read the remaining name tokens
  const stripped = tagText.replace(/"[^"]*"|'[^']*'/g, ' ').replace(/^<\/?[a-zA-Z-]+/, ' ');
  for (const tok of stripped.split(/[\s/>]+/)) {
    if (/^[a-zA-Z][\w-]*$/.test(tok) && !(tok.toLowerCase() in out)) out[tok.toLowerCase()] = '';
  }
  return out;
}

const findings = [];
function report(kind, page, detail) {
  findings.push({ kind, page: relative(DOCS, page).split(sep).join('/'), detail });
}

export function runHunt() {
  findings.length = 0;
const pages = walk(DOCS).filter(p => !pageFilter || p.includes(pageFilter));
const pageIds = new Map(); // abs path -> Set of ids/names

for (const page of pages) {
  const raw = readFileSync(page, 'utf8');
  // the page's <base href> governs relative resolution (URL segments, root = docs/)
  const pageDirSegs = relative(DOCS, dirname(page)).split(sep).filter(Boolean);
  const baseMatch = raw.match(/<base\b[^>]*\bhref\s*=\s*("([^"]*)"|'([^']*)')/i);
  const baseSegs = baseMatch
    ? urlNormalize((baseMatch[2] ?? baseMatch[3] ?? '').startsWith('/') ? [] : pageDirSegs, baseMatch[2] ?? baseMatch[3] ?? '.')
    : pageDirSegs;

  // pull out script blocks (record bodies + srcs), then style blocks
  const inlineScripts = [];
  const scriptSrcs = [];
  let markup = raw.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (whole, attrText, body) => {
    const a = attrsOf(attrText);
    if (a.src) scriptSrcs.push(a.src);
    else if (body && body.trim()) inlineScripts.push(body);
    return '';
  });
  markup = markup.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  markup = markup.replace(/<!--[\s\S]*?-->/g, '');

  // ids + names present on this page
  const ids = new Set();
  for (const m of markup.matchAll(/\b(?:id|name)\s*=\s*("([^"]*)"|'([^']*)')/gi)) ids.add(m[2] ?? m[3]);
  pageIds.set(page, ids);

  // gather the page's script text (inline + local srcs that resolve)
  let scriptText = inlineScripts.join('\n');
  for (const src of scriptSrcs) {
    const r = resolveInternal(page, src, baseSegs);
    if (r && r.path) {
      const t = readScript(r.path);
      if (t) scriptText += '\n' + t;
      else if (!targetExists(r.path)) report('BROKEN-LINK', page, `<script src="${src}"> does not resolve`);
    }
  }

  // scripts a page loads dynamically (URL string literals in its own scripts)
  for (const m of scriptText.matchAll(/["']([^"']+\.js)(?:\?[^"']*)?["']/g)) {
    const r = resolveInternal(page, m[1], baseSegs);
    if (r && r.path && !scriptSrcs.includes(m[1])) {
      const t = readScript(r.path);
      if (t && !scriptText.includes(t.slice(0, 60))) scriptText += '\n' + t;
    }
  }

  // ---- link-bearing attributes -------------------------------------------
  const linkTags = markup.match(/<(a|link|img|source|video|audio|iframe|area|form|embed|track)\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const a = attrsOf(tag);
    const tagName = tag.slice(1).split(/[\s>]/)[0].toLowerCase();
    for (const attr of ['href', 'src', 'action', 'poster']) {
      if (!(attr in a)) continue;
      const val = a[attr];
      if (tagName === 'a' && attr === 'href') {
        if (val === '' || val === '#') {
          // an id whose .href is assigned by a loaded script is a JS-set link
          const jsSet = a.id && new RegExp(`\\(?["']?${a.id}["']?\\)?\\s*\\.href\\s*=`).test(scriptText);
          if (!jsSet) report('EMPTY-LINK', page, `<a href="${val}"> "${(a.class || '')}"`);
          continue;
        }
      }
      const r = resolveInternal(page, val, baseSegs);
      if (!r) continue;
      if (r.js) { report('EMPTY-LINK', page, `<${tagName} ${attr}="javascript:...">`); continue; }
      if (!targetExists(r.path)) {
        report('BROKEN-LINK', page, `<${tagName} ${attr}="${val}"> target missing`);
      } else if (r.fragment) {
        // fragment target checked in second pass (needs all pages' ids)
        const targetPage = r.path.endsWith('.html') ? r.path
          : existsSync(join(r.path, 'index.html')) ? join(r.path, 'index.html') : r.path + '.html';
        if (!pageIds.has(targetPage)) {
          try {
            const t = readFileSync(targetPage, 'utf8');
            const s = new Set();
            for (const m of t.matchAll(/\b(?:id|name)\s*=\s*("([^"]*)"|'([^']*)')/gi)) s.add(m[2] ?? m[3]);
            pageIds.set(targetPage, s);
          } catch { /* target unreadable: broken-link already covers */ }
        }
        const set = pageIds.get(targetPage);
        if (set && !set.has(r.fragment)) {
          report('DEAD-FRAGMENT', page, `<${tagName} ${attr}="${val}"> no id "${r.fragment}" in target`);
        }
      }
    }
    if (tagName === 'a' && !('href' in a)) {
      const wired = Object.keys(a).some(k => k.startsWith('on')) || (a.id && scriptText.includes(a.id))
        || Object.keys(a).some(k => k.startsWith('data-') && scriptText.includes(k));
      if (!wired) report('NO-HREF', page, `<a> no href, class="${a.class || ''}" text-context`);
    }
  }

  // ---- inline handler functions ------------------------------------------
  const defined = new Set();
  for (const m of scriptText.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)/g)) defined.add(m[1]);
  for (const m of scriptText.matchAll(/(?:^|[;\n{])\s*(?:const|let|var|window\.)\s*([A-Za-z_$][\w$]*)\s*=\s*(?:function|\()/g)) defined.add(m[1]);
  for (const m of scriptText.matchAll(/([A-Za-z_$][\w$]*)\s*=\s*function\b/g)) defined.add(m[1]);
  const BUILTINS = new Set(['if', 'for', 'while', 'return', 'void', 'event']);
  for (const m of markup.matchAll(/\bon\w+\s*=\s*"([^"]*)"/gi)) {
    const code = m[1];
    for (const call of code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
      const fn = call[1];
      if (!defined.has(fn) && !BUILTINS.has(fn)) {
        report('GHOST-HANDLER', page, `inline handler calls ${fn}() — not defined in any script this page loads`);
      }
    }
  }

  // ---- buttons & inputs ----------------------------------------------------
  const buttonTags = [
    ...(markup.match(/<button\b[^>]*>/gi) || []),
    ...(markup.match(/<input\b[^>]*>/gi) || []).filter(t => /type\s*=\s*"(button|submit|reset|image)"/i.test(t)),
  ];
  // form membership: crude span map of <form>...</form>
  const formSpans = [];
  for (const m of markup.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)) formSpans.push([m.index, m.index + m[0].length, m[0]]);
  const allTagsWithIndex = [];
  for (const m of markup.matchAll(/<(?:button|input)\b[^>]*>/gi)) allTagsWithIndex.push([m.index, m[0]]);

  for (const [idx, tag] of allTagsWithIndex) {
    const a = attrsOf(tag);
    const isInput = tag.toLowerCase().startsWith('<input');
    const type = (a.type || (isInput ? 'text' : 'submit')).toLowerCase();
    if (isInput && !['button', 'submit', 'reset', 'image'].includes(type)) continue;
    const evidence = [];
    if (Object.keys(a).some(k => k.startsWith('on'))) evidence.push('inline handler');
    const inForm = formSpans.some(([s, e]) => idx > s && idx < e);
    if (inForm && (type === 'submit' || type === 'reset' || type === 'image')) evidence.push('form member');
    if (a.id && scriptText.includes(a.id)) evidence.push(`id "${a.id}" in scripts`);
    if (a.class) {
      for (const cls of a.class.split(/\s+/)) {
        if (cls && (scriptText.includes(`.${cls}`) || scriptText.includes(`'${cls}'`) || scriptText.includes(`"${cls}"`))) {
          evidence.push(`class "${cls}" in scripts`); break;
        }
      }
    }
    for (const k of Object.keys(a)) {
      if (k.startsWith('data-') && scriptText.includes(k)) { evidence.push(`attribute ${k} in scripts`); break; }
    }
    if (a.name && scriptText.includes(a.name)) evidence.push(`name "${a.name}" in scripts`);
    if (!evidence.length) {
      const label = isInput ? `<input type="${type}" value="${a.value || ''}">` : `<button type="${type}" class="${a.class || ''}" id="${a.id || ''}">`;
      report('DEAD-BUTTON', page, `${label} — no wiring evidence`);
    }
  }

  // ---- forms ---------------------------------------------------------------
  for (const m of markup.matchAll(/<form\b[^>]*>/gi)) {
    const a = attrsOf(m[0]);
    const wired = ('action' in a && a.action !== '') || Object.keys(a).some(k => k.startsWith('on'))
      || (a.id && scriptText.includes(a.id)) || (a.class && a.class.split(/\s+/).some(c => c && scriptText.includes(c)))
      || Object.keys(a).some(k => k.startsWith('data-') && scriptText.includes(k));
    if (!wired) report('DEAD-FORM', page, `<form id="${a.id || ''}" class="${a.class || ''}" method="${a.method || ''}"> — no action, no handler`);
  }
}

// ---- exceptions + summary ---------------------------------------------------
for (const f of findings) {
  for (const ex of EXCEPTIONS) {
    if (f.page === ex.page && f.detail.includes(ex.match)) { f.kind = 'EXCEPTION'; f.reason = ex.reason; }
  }
}
const byKind = {};
for (const f of findings) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  return { pages: pages.length, byKind, findings };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { pages: pageCount, byKind, findings: found } = runHunt();
  if (asJson) {
    console.log(JSON.stringify({ pages: pageCount, byKind, findings: found }, null, 2));
  } else {
    console.log(`pages walked: ${pageCount}`);
    console.log('by kind:', JSON.stringify(byKind));
    for (const f of found) console.log(`${f.kind}\t${f.page}\t${f.detail}${f.reason ? `\t(${f.reason})` : ''}`);
  }
}
