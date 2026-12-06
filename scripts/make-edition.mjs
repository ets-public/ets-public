// Makes the free or premium edition of the app from the one source.
//
//   node scripts/make-edition.mjs web <free|premium> <src www> <out dir> [--version 1.2.3] [--site https://…] [--keys '{"k1":"…"}'] [--platform web]
//       copies the web app to <out dir>, keeps or removes the premium code, writes build-info.js
//       --platform web: the installable web app for iPhone and browsers (manifest, offline service worker,
//       Home Screen icons, hosting headers); the app hides what only works on Android
//       --store play: the free edition for Google Play (no licence pages, links or sections; see playStore() in app.js).
//       Code between /*<noplay>*/ and /*</noplay>*/ is cut out, the language files lose their lines about those
//       compounds, the app is called PLAY_NAME, and the build stops if a PLAY_TERMS word is left (playScan)
//   node scripts/make-edition.mjs android <free|premium|play>
//       puts the right native plugins, MainActivity and AndroidManifest into android/ (run after `cap add android`);
//       play: the free app with its own package id and name, without the launcher provider or exact alarms
//   node scripts/make-edition.mjs check
//       builds both editions in memory and checks them (no leftover markers, valid JavaScript,
//       nothing in the free edition refers to code that only exists in the premium one, and the
//       languages in www/i18n are whole: every edition is a copy of www, so all of them carry these)
//
// In www/app.js:
//   /*<premium>*/ … /*</premium>*/   training, labs and health: removed from the free edition
//   /*<free> … </free>*/              free-only code, written as a comment so the plain source runs as premium
import { readFileSync, writeFileSync, existsSync, mkdirSync, cpSync, rmSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PREMIUM_RE = /\/\*<premium>\*\/[\s\S]*?\/\*<\/premium>\*\//g;
const FREE_RE = /\/\*<free>[\s\S]*?<\/free>\*\//g;
const NOPLAY_RE = /\/\*<noplay>\*\/[\s\S]*?\/\*<\/noplay>\*\//g;

/* Google Play: the package id and name of the Play copy (a separate app from the website / F-Droid one, so a Play
   update can never replace the full app), and words that mustn't be anywhere in it: Play's rules on unapproved
   substances, checked by its automated scans of the app's files as well as by reviewers. */
export const PLAY_ID = 'app.enhancedtraining.play';
export const PLAY_NAME = 'ETS Protocol';
export const PLAY_TERMS = /nandrolon|trenbolon|\btren\b|masteron|drostanolon|primobolan|boldenon|equipoise|winstrol|winny|stanozolol|anavar|oxandrolon|dianabol|\bdbol\b|metandienon|methandienon|turinabol|\bbpc\b|bpc-157|tb-?500|ipamorelin|retatrutid|cagrilintid|melanotan|ghk-cu|\bcjc|sustanon|\bnpp\b|steroid|тренболон|нандролон|болденон|станозолол|винстрол|оксандролон|анавар|метандиенон|данабол|мастерон|дростанолон|примоболан|ретатрутид|кагрилинтид|ипаморелин|сустанон|стероид|анаболик/i;

export function transformJs(src, edition, store) {
  let out;
  if (edition === 'free') out = src.replace(PREMIUM_RE, '').replace(/\/\*<free>/g, '').replace(/<\/free>\*\//g, '');
  else out = src.replace(FREE_RE, '').replace(/\/\*<\/?premium>\*\//g, '');
  if (/<\/?premium>|<\/?free>/.test(out)) throw new Error(`${edition}: unmatched edition marker left in app.js`);
  out = store === 'play' ? out.replace(NOPLAY_RE, '') : out.replace(/\/\*<\/?noplay>\*\//g, '');
  if (/<\/?noplay>/.test(out)) throw new Error(`${edition}${store ? ' ' + store : ''}: unmatched noplay marker left in app.js`);
  return out;
}

/* The Play copy's language files: lines that name a PLAY_TERMS compound are dropped (each dictionary entry is one line,
   so the rest stays valid; the build checks the file still loads). */
export function playLang(text) {
  return text.split('\n').map(l => {
    if (!PLAY_TERMS.test(l)) return l;
    // a search feature's keywords ("compoundadd": "word word …"): keep the entry, leave out just those words
    const kw = l.match(/^(\s*"[a-z0-9]+": ")([^"]*)(",?\s*)$/);
    return kw ? kw[1] + kw[2].split(' ').filter(w => !PLAY_TERMS.test(w)).join(' ') + kw[3] : null;
  }).filter(l => l !== null).join('\n');
}
/* every place the Play copy could still name one, with the line: the build stops if there are any */
export function playScan(files) {
  const hits = [];
  for (const [name, text] of files) text.split('\n').forEach((l, i) => { const m = l.match(PLAY_TERMS); if (m) hits.push(`${name}:${i + 1} "${m[0]}"`); });
  return hits;
}

// top-level names declared only inside premium blocks must not appear in the free edition
export function danglingInFree(src) {
  const spans = [...src.matchAll(PREMIUM_RE)].map(m => [m.index, m.index + m[0].length]);
  const inP = i => spans.some(([a, b]) => i >= a && i < b);
  const decl = new Map();
  for (const m of src.matchAll(/^(?:async\s+)?function\s+(\w+)|^(?:const|let|var)\s+(\w+)/gm)) {
    const n = m[1] || m[2]; const set = decl.get(n) || new Set(); set.add(inP(m.index) ? 'P' : 'C'); decl.set(n, set);
  }
  const free = transformJs(src, 'free').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''");
  const bad = [];
  for (const [n, set] of decl) {
    if (set.has('C')) continue;
    const re = new RegExp(`(?<![\\w.$])${n}\\b`);
    if (re.test(free)) bad.push(n);
  }
  return bad;
}

// names that are also ordinary local variables in the free code (checked by hand)
const LOCAL_NAMES = new Set(['rest', 'act']);

function syntaxCheck(code, label) { try { new vm.Script(code, { filename: label }); } catch (e) { throw new Error(`${label}: ${e.message}`); } }

function makeWeb(edition, src, out, opts) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const skip = edition === 'free' ? /^vendor[\\/](pdf\.|leaflet)/ : null;
  (function copy(rel) {
    for (const f of readdirSync(join(src, rel))) {
      const r = rel ? `${rel}/${f}` : f;
      if (skip && skip.test(r)) continue;
      if (statSync(join(src, r)).isDirectory()) { mkdirSync(join(out, r), { recursive: true }); copy(r); }
      else cpSync(join(src, r), join(out, r));
    }
  })('');
  let js = transformJs(readFileSync(join(src, 'app.js'), 'utf8'), edition, opts.store);
  if (opts.store === 'play') js = js.replaceAll('Enhanced Training Studio', PLAY_NAME);
  syntaxCheck(js, `${edition}/app.js`);
  writeFileSync(join(out, 'app.js'), js);
  if (opts.store === 'play') {
    // the languages and the page title: same name, and nothing about the compounds left out
    const langs = readdirSync(join(out, 'i18n')).filter(f => f.endsWith('.js') && f !== 'i18n.js');
    for (const f of langs) {
      const lf = join(out, 'i18n', f), text = playLang(readFileSync(lf, 'utf8')).replaceAll('Enhanced Training Studio', PLAY_NAME);
      syntaxCheck(text, `play/i18n/${f}`);
      const box = { window: {} }; vm.runInNewContext(text, box, { filename: f });
      if (!box.window.ETS_LANG) throw new Error(`play/i18n/${f} no longer loads after leaving lines out`);
      writeFileSync(lf, text);
    }
    const ip = join(out, 'index.html');
    writeFileSync(ip, readFileSync(ip, 'utf8').replaceAll('Enhanced Training Studio', PLAY_NAME));
    const hits = playScan([['app.js', js], ['index.html', readFileSync(ip, 'utf8')], ...langs.map(f => [`i18n/${f}`, readFileSync(join(out, 'i18n', f), 'utf8')])]);
    if (hits.length) throw new Error(`the Google Play copy still names compounds Play's rules don't allow: ${hits.slice(0, 8).join(', ')}${hits.length > 8 ? ` and ${hits.length - 8} more` : ''}. Wrap them in /*<noplay>*/ … /*</noplay>*/ in app.js.`);
  }
  // built: the day this version was made; a licence unlocks versions made while it covered updates
  const info = { version: opts.version || 'dev', edition, siteUrl: opts.site || '', ...(opts.version ? { built: new Date().toISOString().slice(0, 10) } : {}), ...(opts.platform === 'web' ? { platform: 'web' } : {}), ...(opts.store ? { store: opts.store } : {}) };
  if (edition === 'premium' && opts.keys) info.licenceKeys = JSON.parse(opts.keys);
  writeFileSync(join(out, 'build-info.js'), `window.ETS_BUILD = ${JSON.stringify(info)};\n`);
  // the app talks to the licence server (the full app: licences and updates; every edition: the anonymous daily usage
  // count, which the user can turn off): allow it in the page's security policy
  if (/^https:\/\/[\w.-]+$/.test(info.siteUrl || '')) {
    const ip = join(out, 'index.html');
    writeFileSync(ip, readFileSync(ip, 'utf8').replace("connect-src 'self'", `connect-src 'self' ${info.siteUrl}`));
  }
  if (opts.platform === 'web') makePwa(out, info);
  console.log(`web: ${edition} edition ${info.version}${opts.platform === 'web' ? ' (web app)' : ''}${opts.store ? ` (${opts.store})` : ''} -> ${out}`);
}

/* The installable web app: manifest, icons, iPhone Home Screen tags, an offline service worker, hosting headers. */
function makePwa(out, info) {
  const icons = join(ROOT, 'web-extras', 'icons');
  if (!existsSync(icons)) throw new Error('web-extras/icons is missing');
  cpSync(icons, join(out, 'icons'), { recursive: true });
  // Android-only helpers aren't needed on the web (Leaflet stays: it shows routes recorded on a phone)
  writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
    id: './', name: 'Enhanced Training Studio', short_name: 'ETS', description: 'Injection tracker and training log for enhanced lifters.',
    start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: '#F2F1EC', theme_color: '#1A1C1E',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2));
  const ip = join(out, 'index.html');
  let html = readFileSync(ip, 'utf8');
  // no Capacitor bridge on the web, so no inline scripts are needed at all
  html = html.replace("script-src 'self' 'unsafe-inline'", "script-src 'self'");
  const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1] || '';
  if (!csp || /unsafe-inline/.test(csp.match(/script-src[^;]*/)?.[0] || 'unsafe-inline')) throw new Error('web build: could not remove unsafe-inline from the CSP');
  html = html.replace('<title>', `<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="ETS">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="referrer" content="no-referrer">
<title>`);
  writeFileSync(ip, html);
  // Cloudflare Pages headers: the service worker must always be fetched fresh; lock down everything else
  writeFileSync(join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000
  X-Robots-Tag: noindex
/sw.js
  Cache-Control: no-cache
/manifest.webmanifest
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/
  Cache-Control: no-cache
`);
  // the app isn't a page for search engines (the website is): without this, crawlers get the app for /robots.txt and /sitemap.xml
  writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  // offline: cache every file of this version; a new version installs in the background and the app offers a reload
  const files = [];
  (function walk(rel) {
    for (const f of readdirSync(join(out, rel))) {
      const r = rel ? `${rel}/${f}` : f;
      if (statSync(join(out, r)).isDirectory()) walk(r);
      else if (!['_headers', 'sw.js', 'robots.txt'].includes(r) && !/\.map$/.test(r)) files.push(r);
    }
  })('');
  files.sort();
  const h = createHash('sha256'); for (const f of files) { h.update(f); h.update(readFileSync(join(out, f))); }
  const cache = `ets-web-${info.version}-${h.digest('hex').slice(0, 10)}`;
  writeFileSync(join(out, 'sw.js'), `/* Offline support for the Enhanced Training Studio web app. Written by the build. */
const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ets-web-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;       // the licence server and map tiles go straight to the network
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit ||
    fetch(req).catch(() => req.mode === 'navigate' ? c.match('./') : Response.error()))));
});
`);
}

export const PREMIUM_PLUGINS = ['HealthDataPlugin', 'HeartRatePlugin', 'TrackerPlugin', 'AppUpdatePlugin', 'OnDeviceAIPlugin'];
const PREMIUM_DEPS = ['implementation "androidx.health.connect:connect-client:1.1.0"', 'implementation "com.google.mlkit:genai-prompt:1.0.0-beta4"', 'implementation "com.google.mlkit:text-recognition:16.0.1"'];
/* The Play copy: no companion launcher on Play, so no exported provider or the permission it defines; and no exact
   alarms (Android 14+ doesn't grant them to new installs anyway, and Play limits them to alarm-clock and calendar apps).
   Reminders still go off, within a few minutes of the time. */
export function playManifest(xml) {
  xml = freeManifest(xml);
  const drop = [
    /\s*<!-- Companion home-screen launcher[^>]*-->/g,
    /\s*<provider\s+android:name="\.LauncherSummaryProvider"[\s\S]*?\/>/g,
    /\s*<!-- Lets an app the user allows \(the companion launcher\)[^>]*-->/g,
    /\s*<permission\s+android:name="[\w.]+\.permission\.READ_LAUNCHER_SUMMARY"[\s\S]*?\/>/g,
    /\s*<uses-permission android:name="android\.permission\.SCHEDULE_EXACT_ALARM"[^>]*\/>/g,
  ];
  for (const re of drop) xml = xml.replace(re, '');
  if (/LAUNCHER_SUMMARY|LauncherSummaryProvider|EXACT_ALARM/.test(xml)) throw new Error('play manifest still has the launcher provider or exact alarms');
  // @capacitor/local-notifications adds SCHEDULE_EXACT_ALARM itself when the manifests merge: take it back out
  // (the plugin checks canScheduleExactAlarms() and falls back to an inexact alarm)
  xml = xml.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android">', '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">');
  if (!xml.includes('xmlns:tools=')) throw new Error('play manifest: no <manifest xmlns:android=…> line to add xmlns:tools to');
  xml = xml.replace(/(\s*)<uses-permission android:name="android\.permission\.POST_NOTIFICATIONS"\s*\/>/, '$&$1<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />');
  if (!xml.includes('tools:node="remove"')) throw new Error('play manifest: couldn\'t add the SCHEDULE_EXACT_ALARM removal');
  return xml;
}
export function freeManifest(xml) {
  const drop = [
    /\s*<intent-filter>\s*<action android:name="androidx\.health\.ACTION_SHOW_PERMISSIONS_RATIONALE"\s*\/>\s*<\/intent-filter>/g,
    /\s*<activity-alias[\s\S]*?<\/activity-alias>/g,
    /\s*<service\s+android:name="\.(HrService|TrackService)"[\s\S]*?\/>/g,
    /\s*<!-- (Live heart rate|GPS routes|Health Connect|In-app updates|Photo booth)[^>]*-->/g,
    /\s*<uses-permission android:name="android\.permission\.REQUEST_INSTALL_PACKAGES"[^>]*\/>/g,
    /\s*<uses-feature android:name="android\.hardware\.(bluetooth_le|location\.gps|camera)"[^>]*\/>/g,
    /\s*<uses-permission android:name="android\.permission\.(BLUETOOTH\w*|ACCESS_(FINE|COARSE)_LOCATION|FOREGROUND_SERVICE\w*|CAMERA|health\.\w+)"[^>]*\/>/g,
    /\s*<queries>[\s\S]*?<\/queries>/g,
  ];
  for (const re of drop) xml = xml.replace(re, '');
  if (/health|BLUETOOTH|LOCATION|CAMERA|HrService|TrackService|INSTALL_PACKAGES/.test(xml)) throw new Error('free manifest still mentions a premium permission or service');
  return xml;
}
function makeAndroid(target) {
  const play = target === 'play', edition = play ? 'free' : target;
  const extras = join(ROOT, 'android-extras');
  const javaDir = join(ROOT, 'android', 'app', 'src', 'main', 'java', 'com', 'adam', 'injectiontracker');
  const mfPath = join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  const tmpl = join(extras, 'AndroidManifest.premium.xml');
  if (!existsSync(javaDir) || !existsSync(tmpl)) throw new Error('android/ or android-extras/AndroidManifest.premium.xml is missing');
  mkdirSync(javaDir, { recursive: true });
  for (const f of readdirSync(join(extras, 'java'))) {
    const isPremium = PREMIUM_PLUGINS.some(p => f.startsWith(p));
    if ((edition === 'free' && isPremium) || (play && f.startsWith('LauncherSummaryProvider'))) { rmSync(join(javaDir, f), { force: true }); continue; }
    let text = readFileSync(join(extras, 'java', f), 'utf8');
    if (edition === 'free' && f === 'MainActivity.java') text = text.split('\n').filter(l => !PREMIUM_PLUGINS.some(p => l.includes(`registerPlugin(${p}.class)`))).join('\n');
    writeFileSync(join(javaDir, f), text);
  }
  let xml = readFileSync(tmpl, 'utf8');
  if (play) xml = playManifest(xml);
  else if (edition === 'free') xml = freeManifest(xml);
  writeFileSync(mfPath, xml);
  // package id and name: the Play copy is its own app; every other build is com.adam.injectiontracker (it installs
  // over the app already on phones), so this is set back each time
  const appId = play ? PLAY_ID : 'com.adam.injectiontracker', appName = play ? PLAY_NAME : 'Enhanced Training Studio';
  const sx = join(ROOT, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
  if (existsSync(sx)) writeFileSync(sx, readFileSync(sx, 'utf8').replace(/(<string name="app_name">)[^<]*(<\/string>)/, `$1${appName}$2`));
  // libraries only the premium app uses: Health Connect, and Gemini Nano (ML Kit GenAI Prompt) with ML Kit text recognition.
  // Each is added once (after Capacitor's own line) and commented out for the free app.
  const gradle = join(ROOT, 'android', 'app', 'build.gradle');
  let g = readFileSync(gradle, 'utf8');
  for (const dep of PREMIUM_DEPS) {
    const off = '// (premium only) ' + dep, esc = dep.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!g.includes(dep)) g = g.replace(/^([ \t]*)implementation project\(':capacitor-android'\)/m, (m, ind) => `${m}\n${ind}${dep}`);
    g = edition === 'free' ? g.replace(new RegExp(`(?<!// \\(premium only\\) )${esc}`), off) : g.replace(off, dep);
  }
  if (!/applicationId "[^"]*"/.test(g)) throw new Error('android/app/build.gradle has no applicationId line');
  g = g.replace(/applicationId "[^"]*"/, `applicationId "${appId}"`);
  writeFileSync(gradle, g);
  console.log(`android: ${target} edition native code and manifest in place (${appId}, "${appName}")`);
}

function check() {
  const src = readFileSync(join(ROOT, 'www', 'app.js'), 'utf8');
  for (const ed of ['premium', 'free']) syntaxCheck(transformJs(src, ed), `${ed}/app.js`);
  const play = transformJs(src, 'free', 'play').replaceAll('Enhanced Training Studio', PLAY_NAME);
  syntaxCheck(play, 'play/app.js');
  const playHits = playScan([['play app.js', play]]);
  if (playHits.length) throw new Error(`the Google Play copy still names compounds Play's rules don't allow: ${playHits.slice(0, 8).join(', ')}`);
  const bad = danglingInFree(src).filter(n => !LOCAL_NAMES.has(n));
  if (bad.length) throw new Error('The free edition refers to premium-only code: ' + bad.join(', '));
  const free = transformJs(src, 'free');
  for (const w of ['renderLabs', 'openLabPdfImport', 'renderWorkoutTab', 'healthSync', 'licActivate', 'edVerifyJs', 'updDownload']) if (free.includes(w)) throw new Error(`free edition still contains ${w}`);
  const man = join(ROOT, 'android-extras', 'AndroidManifest.premium.xml');
  if (existsSync(man)) {
    const prem = readFileSync(man, 'utf8');
    // both editions write automatic backups to Documents: Android 9 and 10 need these (newer Android ignores them)
    for (const [ed, xml] of [['premium', prem], ['free', freeManifest(prem)], ['play', playManifest(prem)]]) {
      for (const need of ['android:requestLegacyExternalStorage="true"', 'android.permission.WRITE_EXTERNAL_STORAGE', 'android.permission.READ_EXTERNAL_STORAGE']) {
        if (!xml.includes(need)) throw new Error(`${ed} manifest is missing ${need} (Documents backups on Android 9 and 10)`);
      }
    }
  }
  // languages: www/i18n (the engine and each dictionary) and the fonts are copied into every edition with the rest of www.
  // index.html must load the engine before app.js, each dictionary must be valid, and the Cyrillic fonts must be there.
  const html = readFileSync(join(ROOT, 'www', 'index.html'), 'utf8');
  if (!(html.indexOf('<script src="i18n/i18n.js">') > 0 && html.indexOf('<script src="i18n/i18n.js">') < html.indexOf('<script src="app.js">'))) throw new Error('index.html must load i18n/i18n.js before app.js');
  const engine = readFileSync(join(ROOT, 'www', 'i18n', 'i18n.js'), 'utf8');
  syntaxCheck(engine, 'i18n/i18n.js');
  for (const lang of (engine.match(/LANGS = \[([^\]]*)\]/) || ['', ''])[1].split(',').map(x => x.trim().replace(/'/g, '')).filter(l => l && l !== 'en')) {
    const f = join(ROOT, 'www', 'i18n', `${lang}.js`);
    if (!existsSync(f)) throw new Error(`i18n/${lang}.js is missing`);
    const box = { window: {} }; vm.runInNewContext(readFileSync(f, 'utf8'), box, { filename: `i18n/${lang}.js` });
    const d = box.window.ETS_LANG && box.window.ETS_LANG[lang];
    if (!d || !d.ui || !d.plural || !d.vocab || !d.forms) throw new Error(`i18n/${lang}.js has no dictionary for "${lang}"`);
    for (const r of d.ask || []) { try { new RegExp(r[0]); } catch (e) { throw new Error(`i18n/${lang}.js: bad pattern in "ask": ${r[0]}`); } }
    // a translation must keep the values of its English: {0}, {1}…
    for (const [en, tr] of Object.entries(d.ui)) { const want = new Set(en.match(/\{\d+\}/g) || []), got = new Set((String(tr).match(/\{(\d+)[^}]*\}/g) || []).map(x => '{' + x.match(/\d+/)[0] + '}'));
      for (const g of got) if (!want.has(g)) throw new Error(`i18n/${lang}.js: "${en.slice(0, 60)}" uses ${g}, which its English doesn't have`); }
  }
  // the PDF fonts are kept in the repo: missing means a broken checkout. The .woff2 files are made by
  // scripts/copy-fonts.js from node_modules (not kept in the public source), so a fresh clone only gets a warning;
  // build-apk.ps1 runs copy-fonts before this check, so a real build always has them.
  for (const f of ['pdf/IBMPlexSans-Regular.ttf', 'pdf/IBMPlexSans-Bold.ttf']) if (!existsSync(join(ROOT, 'www', 'fonts', f))) throw new Error(`www/fonts/${f} is missing (the Russian doctor report needs it; it is kept in the repo, so restore it from git)`);
  const noFonts = ['ibm-plex-sans-cyrillic-400-normal.woff2', 'ibm-plex-mono-cyrillic-400-normal.woff2', 'ibm-plex-sans-latin-400-normal.woff2', 'ibm-plex-mono-latin-400-normal.woff2'].filter(f => !existsSync(join(ROOT, 'www', 'fonts', f)));
  if (noFonts.length) console.warn(`check: warning: www/fonts/${noFonts[0]}${noFonts.length > 1 ? ` and ${noFonts.length - 1} more` : ''} not there yet. They're copied from node_modules: run "npm install" once, then "node scripts/copy-fonts.js" (or "npm run fonts"). The app falls back to system fonts without them.`);
  console.log(`check: both editions OK (free app.js ${Math.round(free.length / 1024)} KB, premium ${Math.round(transformJs(src, 'premium').length / 1024)} KB)`);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const [cmd, ...rest] = process.argv.slice(2);
  const flag = n => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : undefined; };
  try {
    if (cmd === 'web') {
      const [edition, src, out] = rest;
      if (!['free', 'premium'].includes(edition) || !src || !out) throw new Error('usage: web <free|premium> <src www> <out dir>');
      // site address and licence public keys come from the website project's config (flags override)
      const cfgPath = flag('--config') || join(ROOT, '..', 'ets-web', 'site', 'config.json');
      const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, 'utf8')) : {};
      const keys = flag('--keys') || (cfg.licenceKeys && Object.keys(cfg.licenceKeys).length ? JSON.stringify(cfg.licenceKeys) : undefined);
      const platform = flag('--platform');
      if (platform && platform !== 'web') throw new Error('--platform can only be "web"');
      const store = flag('--store');
      if (store && (store !== 'play' || edition !== 'free' || platform)) throw new Error('--store play is only for the free Android edition');
      makeWeb(edition, src, out, { version: flag('--version'), site: flag('--site') ?? cfg.siteUrl, keys, platform, store });
    } else if (cmd === 'android') {
      if (!['free', 'premium', 'play'].includes(rest[0])) throw new Error('usage: android <free|premium|play>');
      makeAndroid(rest[0]);
    } else if (cmd === 'check') check();
    else throw new Error('usage: web | android | check');
  } catch (e) { console.error('make-edition: ' + e.message); process.exit(1); }
}
