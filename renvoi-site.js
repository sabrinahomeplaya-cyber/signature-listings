#!/usr/bin/env node
/**
 * renvoi-site.js : the listing of a home that has its fiche on the site sends the visitor to that fiche (06/12/2026).
 *
 * Her words: « Depuis qu'un bien a sa page sur le site, je ne me sers plus de son listing : la page du site est
 * nettement meilleure, et le listing n'y mène pas. » Anyone who opens the listing of such a home, in English, French
 * or Spanish, lands on its fiche in the same language (www.signature-sc.com/for-sale/<address>, /fr/…, /es/…).
 * A home that is not on the site keeps its listing exactly as it is: nothing here names it.
 *
 * How: a table of redirects in vercel.json, one small group per home. Vercel answers them before it looks for the
 * page, so the visitor never sees the listing. Each night, after sync-listings.js, this file asks the App which homes
 * have their fiche and at which address (/partage/annonces: her sheet, the box « Publier sur le site » and the column
 * « Adresse sur le site »), and rewrites the table when something changed:
 *   - a home that entered the site gets its group, once its three pages ANSWER on the site (a redirect to a page that
 *     is not built yet would send the visitor to « page not found ») ;
 *   - a home whose address changed is corrected ;
 *   - a home that left the site loses its group: its listing is back.
 * It then records and sends vercel.json only. No page, no photo, no data.json is ever touched.
 *
 * What is redirected, for a home in the folder <slug>:
 *   /for-sale/<slug>/en   /en/   /en/index.html      → the fiche          (the same for fr and es, in their language)
 *   /for-sale/<slug>      /for-sale/<slug>/photos    → the fiche, its photo page (neither was a page of the listing)
 * What is NOT: /for-sale/<slug>/<lang>/data.json and /for-sale/<slug>/photos/<file>, which the site and the App read.
 *
 * Her tools still need the page of the listing itself (the generator, the brochure, the sync): they ask for it with
 * « ?listing=1 », the one key the redirect lets through (PASS). She can do the same by hand to see an old listing.
 *
 * The redirect is a TEMPORARY one (302), on purpose: a browser never keeps it, so her switch and a home that leaves the
 * site are obeyed at once ; and while the site is closed to the search engines, they keep the listing they know.
 * With it, the line « canonical » of reference-site.js is no longer read for these homes (a redirected page shows no
 * head): it stays as the fallback for the days this redirect is paused.
 *
 *   node renvoi-site.js            does it
 *   node renvoi-site.js --essai    says what it would do, writes nothing
 *
 * Her switch: tab « Où se change quoi » of her sheet, the line « Renvoi des listings vers le site ».
 *   « Oui » : the table follows the site.   « Non » : the table is emptied, every listing is back.
 *   The line missing, or the sheet not read : nothing is written, the table stays as it was.
 * It never forces anything: if the folder cannot be brought up to date, or the sending fails, it says so and stops.
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const API = 'https://property.management.signature-sc.com/partage/annonces?frais=1';
const SITE = 'https://www.signature-sc.com';
const SHEET_ID = '1tHk8rZ4dZb9NsVxVQrVTdxKFwNy6BUeGf-rsPUZ_BmM';
const SWITCH = "'Où se change quoi'!A1:B60";
const FILE = 'vercel.json';
/* The key that lets a page of listing through: …/en/?listing=1 */
export const PASS = 'listing';
const LANGS = ['en', 'fr', 'es'];
const git = (...args) => execFileSync('git', args, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/* The fiche of a home on the site, in a language */
export const fiche = (address, lang) => `${SITE}/${lang === 'en' ? '' : lang + '/'}for-sale/${address}`;

/* The group of one home. « :p(|/|/index\.html) » : the address with nothing after it, with a slash, or with the name
   of the file. Nothing longer can match: data.json and the photos are out of reach by construction. */
export function group(slug, address) {
  const rule = (source, destination, pass) => ({ source, ...(pass ? { missing: [{ type: 'query', key: PASS }] } : {}), destination, statusCode: 302 });
  return [
    ...LANGS.map(l => rule(`/for-sale/${slug}/${l}:p(|/|/index\\.html)`, fiche(address, l), true)),
    rule(`/for-sale/${slug}/photos:p(|/)`, fiche(address, 'en') + '/photos'),
    rule(`/for-sale/${slug}:p(|/)`, fiche(address, 'en')),
  ];
}

/* A line of the table that this file wrote: from a home of for-sale/ to the site. Any other redirect is not ours. */
const ours = r => !!r && typeof r.source === 'string' && r.source.startsWith('/for-sale/') && String(r.destination || '').startsWith(SITE + '/');
const slugOf = r => r.source.split('/')[2].replace(/:.*$/, '');
/* slug → address, as the table says it today */
export function tableOf(config) {
  const t = {};
  for (const r of (config.redirects || []).filter(ours)) {
    const m = r.destination.match(/\/for-sale\/([a-z0-9-]+)$/);
    if (m && /\/en:p/.test(r.source)) t[slugOf(r)] = m[1];
  }
  return t;
}
/* vercel.json with the table set to `table` (slug → address) ; everything else in it is kept as it is */
export function withTable(config, table) {
  const others = (config.redirects || []).filter(r => !ours(r));
  const redirects = [...others, ...Object.keys(table).sort().flatMap(s => group(s, table[s]))];
  const next = { ...config };
  if (redirects.length) next.redirects = redirects; else delete next.redirects;
  return next;
}

/* Her switch. 'on', 'off', or null when nothing can be said (the line is missing, the sheet was not read). */
async function wanted() {
  try {
    const { google } = await import('googleapis');
    const auth = new google.auth.GoogleAuth({ keyFile: process.env.GOOGLE_SA_KEYFILE || 'C:/Users/win10/.keys/service-account.json', scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
    const r = await google.sheets({ version: 'v4', auth }).spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: SWITCH });
    const row = (r.data.values || []).find(l => /^renvoi des listings/i.test(String(l[0] || '').trim()));
    const v = String((row || [])[1] || '').trim();
    return /^oui\b/i.test(v) ? 'on' : /^non\b/i.test(v) ? 'off' : null;
  } catch (e) { console.log('   (switch not read: ' + e.message + ')'); return null; }
}

/* Does this page answer on the site? 'yes' (200), 'no' (it does not exist), or null: the site did not say (a failure,
   a timeout), and nothing must be concluded from it. */
async function answers(url) {
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(15000) });
    return r.status === 200 ? 'yes' : (r.status === 404 || r.status === 410) ? 'no' : null;
  } catch { return null; }
}

export async function renvois({ dry = false, state = undefined } = {}) {
  console.log('\n↪️  Redirect: the listing of a home that has its fiche on the site sends to it' + (dry ? ' (dry run)' : ''));
  const sw = state || await wanted();
  if (!sw) { console.log('   Her line « Renvoi des listings vers le site » says neither « Oui » nor « Non »: nothing written, the table stays as it was.'); return { changed: false }; }
  if (!dry) {
    try { git('pull', '--ff-only'); }
    catch (e) { console.log('   The folder could not be brought up to date, nothing written: ' + String(e.stderr || e.message).trim().split('\n')[0]); return { changed: false }; }
  }
  const file = path.join(__dirname, FILE), text = fs.readFileSync(file, 'utf8');
  const config = JSON.parse(text), before = tableOf(config), after = {}, said = [];

  if (sw === 'on') {
    let homes = null;
    try { const r = await fetch(API); const j = r.ok ? await r.json() : null; homes = j && Array.isArray(j.biens) && j.biens.length ? j.biens : null; } catch { /* the App is silent */ }
    if (!homes) { console.log('   The App did not say which homes are on the site: nothing written.'); return { changed: false }; }
    for (const b of homes) {
      /* Only a home that has its fiche, at a readable address, and its folder here */
      if (!b.fiche || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(b.adresse || '')) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(b.slug || ''))) continue;
      if (!fs.existsSync(path.join(__dirname, 'for-sale', b.slug))) continue;
      const seen = await Promise.all(LANGS.map(l => answers(fiche(b.adresse, l))));
      if (seen.every(s => s === 'yes')) after[b.slug] = b.adresse;
      else if (seen.includes('no')) said.push(`${b.slug} : its fiche does not answer yet at ${fiche(b.adresse, LANGS[seen.indexOf('no')])}, its listing stays`);
      /* The site did not say: this home keeps what it had, whatever it was */
      else { if (before[b.slug]) after[b.slug] = before[b.slug]; said.push(`${b.slug} : the site did not answer, left as it was`); }
    }
  }
  for (const s of Object.keys(after).sort()) {
    if (!before[s]) said.push(`${s} : now sends to ${fiche(after[s], 'en')}`);
    else if (before[s] !== after[s]) said.push(`${s} : its address changed, now sends to ${fiche(after[s], 'en')}`);
  }
  for (const s of Object.keys(before).sort()) if (!after[s]) said.push(`${s} : ${sw === 'off' ? 'paused in her sheet' : 'no longer on the site'}, its listing is back`);

  const next = JSON.stringify(withTable(config, after), null, 2) + '\n';
  const same = JSON.stringify(withTable(config, after)) === JSON.stringify(config);
  said.forEach(s => console.log('   ' + s));
  if (same) { console.log(sw === 'off' ? '   Paused in her sheet (« Non »): no listing sends to the site.' : `   ${Object.keys(after).length} home(s) send to their fiche, as the site says: nothing to change.`); return { changed: false, table: after }; }
  if (dry) return { changed: false, table: after };
  /* A file someone is working on (not recorded yet) is left to them */
  if (git('status', '--porcelain', '--', FILE)) { console.log(`   ${FILE} has changes not recorded yet: left alone, nothing written.`); return { changed: false }; }
  fs.writeFileSync(file, text.includes('\r\n') ? next.replace(/\n/g, '\r\n') : next);
  try {
    git('add', '--', FILE);
    git('commit', '-m', `Renvoi vers le site : ${Object.keys(after).length} bien(s) renvoient à leur fiche (passage du ${new Date().toISOString().slice(0, 10)})`, '--', FILE);
    git('push');
    console.log(`   ${FILE} written, recorded and sent: ${Object.keys(after).length} home(s) send to their fiche.`);
  } catch (e) { console.log('   Written here, but NOT sent: ' + String(e.stderr || e.message).trim().split('\n')[0]); }
  return { changed: true, table: after };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  /* --essai --meme-eteint : what it would do if her switch were on (to read the list before she turns it on) */
  const dry = process.argv.includes('--essai');
  renvois({ dry, state: dry && process.argv.includes('--meme-eteint') ? 'on' : undefined }).catch(e => { console.error('Redirect to the site:', e.message); process.exit(1); });
}
