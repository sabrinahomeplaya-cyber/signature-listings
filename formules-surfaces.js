#!/usr/bin/env node
/**
 * formules-surfaces.js : the surfaces and the prices per surface of her sheet are FORMULAS (her « Oui, applique » of
 * 29/11/2026).
 *
 * Her words of the same day: « au Mexique, il est très courant de donner une surface totale (intérieur + extérieur),
 * c'est donc pour cela que j'avais créé les colonnes total sq ft / Total m2 afin de pouvoir calculer le bon prix pour
 * les condos », and « les maisons ont leur surface de terrain qui n'est pas compris dans le prix au m2 mais la surface
 * des maisons a ses terrasses incluses dans ce qui est construit, j'ai simplement séparé pour les condos ».
 *
 * 1. Total m² (K) and Total sq ft (O): for a Condo, a Studio or an Apartment (column B), the interior plus the
 *    balcony or terrace (I + J, M + N). For any other type (a House, a Townhouse, her answer: like a house), empty.
 * 2. Price per m² (H) and per sq ft (L): the price (F) divided by the total for a condo, by the construction for a
 *    house; the land is never counted.
 * 3. A surface typed on one side only (m² or sq ft) gets its other side by formula: M from I, I from M, N from J, J from
 *    N. What she typed is never replaced: only an EMPTY cell whose neighbour holds a typed number receives a formula.
 *
 * The same text works on every row thanks to ROW(). No decimal is written (10764 / 1000 = 10.764 sq ft per m²), and the
 * separator follows the sheet's locale: the API reads a formula in that locale, fr_FR wants ';'.
 * The App (property.management, src/lib/annonces.ts) reads H and L as they are: the site and the listing pages show
 * these columns, they never compute a price per surface of their own.
 *
 *   node formules-surfaces.js           writes what is missing or different
 *   node formules-surfaces.js --essai   says what it would write, writes nothing
 * Also called by sync-listings.js at the end of each run.
 */
import path from 'path';
import { fileURLToPath } from 'url';

const SHEET_ID = '1tHk8rZ4dZb9NsVxVQrVTdxKFwNy6BUeGf-rsPUZ_BmM';
const SHEET = 'For Sale';
const FIRST = 5; // rows 1-4 are headers
const CONDO = '^(condo|studio|apartment)';
const at = c => `INDEX(${c}:${c};ROW())`;
const num = c => `N(${at(c)})`;

/* The formulas, written with ';' (fr_FR); `inLocale` turns them into the sheet's own separator */
export const FORMULAS = {
  // K, O : the condo totals
  K: `=LET(b;${at('B')};i;${num('I')};j;${num('J')};s;${num('M')};n;${num('N')};m;IF(i>0;i;s*1000/10764);l;IF(j>0;j;n*1000/10764);IF(NOT(REGEXMATCH(LOWER(b&"");"${CONDO}"));"";IF(m+l=0;"";ROUND(m+l;2))))`,
  O: `=LET(b;${at('B')};i;${num('I')};j;${num('J')};s;${num('M')};n;${num('N')};f;IF(s>0;s;i*10764/1000);g;IF(n>0;n;j*10764/1000);IF(NOT(REGEXMATCH(LOWER(b&"");"${CONDO}"));"";IF(f+g=0;"";ROUND(f+g))))`,
  // H, L : the price per surface, on the total when there is one (a condo), else on the construction
  H: `=LET(p;${num('F')};k;${num('K')};m;${num('I')};s;${num('M')};IF(p=0;"";IF(k>0;ROUND(p/k);IF(m>0;ROUND(p/m);IF(s>0;ROUND(p*10764/(s*1000));"")))))`,
  L: `=LET(p;${num('F')};o;${num('O')};s;${num('M')};m;${num('I')};IF(p=0;"";IF(o>0;ROUND(p/o);IF(s>0;ROUND(p/s);IF(m>0;ROUND(p*1000/(m*10764));"")))))`,
};
/* The other side of a surface typed on one side only */
export const MIRROR = {
  M: { from: 'I', f: `=LET(v;${num('I')};IF(v=0;"";ROUND(v*10764/1000)))` },
  I: { from: 'M', f: `=LET(v;${num('M')};IF(v=0;"";ROUND(v*1000/10764;2)))` },
  N: { from: 'J', f: `=LET(v;${num('J')};IF(v=0;"";ROUND(v*10764/1000)))` },
  J: { from: 'N', f: `=LET(v;${num('N')};IF(v=0;"";ROUND(v*1000/10764;2)))` },
};
export const inLocale = (f, sep) => sep === ';' ? f : f.replace(/;/g, sep);

const COLS = 'ABCDEFGHIJKLMNO';
const idx = c => COLS.indexOf(c);
/* A formula read back from the sheet is written in its locale and may differ in spaces or case: compare loosely */
const same = (a, b) => String(a ?? '').replace(/\s+/g, '').toUpperCase() === String(b ?? '').replace(/\s+/g, '').toUpperCase();
const typed = v => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !v.startsWith('='));

export async function formules({ dry = false, sheets = null } = {}) {
  console.log('\n📐 Surfaces and prices per surface: formulas of her sheet' + (dry ? ' (dry run)' : ''));
  if (!sheets) {
    const { google } = await import('googleapis');
    const auth = new google.auth.GoogleAuth({ keyFile: process.env.GOOGLE_SA_KEYFILE || 'C:/Users/win10/.keys/service-account.json', scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
    sheets = google.sheets({ version: 'v4', auth });
  }
  const locale = (await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'properties.locale' })).data.properties?.locale || 'fr_FR';
  const sep = new Intl.NumberFormat(locale.replace('_', '-')).format(1.5).includes(',') ? ';' : ',';
  const rows = (await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: `${SHEET}!A${FIRST}:O`, valueRenderOption: 'FORMULA' })).data.values || [];
  const data = [], said = [];
  rows.forEach((r, i) => {
    const row = FIRST + i;
    // A row of hers: a type, a price, a surface or a name
    if (![1, 5, 8, 12].some(k => typed(r[k]))) return;
    const put = (c, f) => { data.push({ range: `${SHEET}!${c}${row}`, values: [[inLocale(f, sep)]] }); said.push(`${c}${row}`) };
    for (const [c, f] of Object.entries(MIRROR)) if (!String(r[idx(c)] ?? '').trim() && typed(r[idx(f.from)])) put(c, f.f);
    for (const [c, f] of Object.entries(FORMULAS)) if (!same(r[idx(c)], inLocale(f, sep))) put(c, f);
  });
  if (!data.length) { console.log('   Every row already has its formulas.'); return { written: [] }; }
  console.log(`   ${dry ? 'Would write' : 'Writing'} ${data.length} formula(s): ${said.join(' ')}`);
  if (!dry) await sheets.spreadsheets.values.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { valueInputOption: 'USER_ENTERED', data } });
  return { written: said };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  formules({ dry: process.argv.includes('--essai') }).catch(e => { console.error('Formulas:', e.message); process.exit(1); });
}
