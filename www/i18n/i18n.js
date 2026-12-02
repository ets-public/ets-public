/* Enhanced Training Studio: languages.
   English is the source language: every piece of text in app.js is written in English and passed through __() or
   __`…` (a tagged template). In English those return the text exactly as written. In another language they look the
   English text up in that language's dictionary (i18n/ru.js) and fall back to the English when there's no entry.

   The language is chosen once, when the page loads: Setup > App settings > Language (kept in db.settings.lang and
   mirrored in localStorage so it can be read before the log is loaded), or the phone's language when that's Automatic.
   Changing it reloads the page.

   A dictionary is { ui:{English: translation}, plural:{'day': ['день','дня','дней']}, vocab:{built-in names},
   forms:{'этот телефон': {prep:'этом телефоне'}}, search:{feature id: extra keywords}, aliases:{compound: [names]},
   ask:[[words in the language (a regular expression), the English the assistant matches]], stop:'words|to|ignore',
   native:{'An error message from the Android code': 'translation'},
   short:{'tab label in the language': 'a shorter one for narrow phones'} }.
   In a translation: {0} is the first value, {0|день|дня|дней} picks the plural for it (one, few, many),
   {0:prep} uses another grammatical form of a value from "forms", {0:raw} leaves a value exactly as given. */
(function(){
'use strict';
var KEY = 'ets-lang', LANGS = ['en', 'ru'];
var pref = 'auto';
try{ var saved = localStorage.getItem(KEY); if(saved === 'en' || saved === 'ru') pref = saved; }catch(e){}
var device = String((navigator.languages && navigator.languages[0]) || navigator.language || 'en');
function resolve(p){ return LANGS.indexOf(p) >= 0 ? p : (/^ru\b/i.test(device) ? 'ru' : 'en'); }
var lang = resolve(pref);
var D = null;       // the dictionary, once its file has loaded
function dict(){ if(D === null) D = (lang !== 'en' && window.ETS_LANG && window.ETS_LANG[lang]) || false; return D; }
try{ document.documentElement.lang = lang; }catch(e){}
if(lang !== 'en') document.write('<script src="i18n/' + lang + '.js"><\/script>');

var PR = null;
function pluralIndex(n){
  if(typeof n !== 'number') n = parseFloat(String(n).replace(/[\s  ]/g, '').replace(',', '.'));
  if(!isFinite(n)) return 2;
  n = Math.abs(n);
  if(n % 1 !== 0) return 1;                 // 1,5 дня: fractions take the "few" form
  if(!PR){ try{ PR = new Intl.PluralRules(lang); }catch(e){ PR = {select:function(x){ var a = x % 10, b = x % 100; return a === 1 && b !== 11 ? 'one' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'few' : 'many'; }}; } }
  var c = PR.select(n);
  return c === 'one' ? 0 : c === 'few' ? 1 : c === 'many' ? 2 : 1;
}
var NUM_RE = /^[+−-]?\d+\.\d+$/;
function num(v){
  if(lang === 'en') return v;
  if(typeof v === 'number') return isFinite(v) ? String(v).replace('.', ',') : v;
  if(typeof v === 'string' && NUM_RE.test(v)) return v.replace('.', ',');
  return v;
}
function vocab(s){
  var d = dict(); if(!d || typeof s !== 'string') return s;
  var v = d.vocab;
  return Object.prototype.hasOwnProperty.call(v, s) ? v[s] : d.native ? native(s) : s;
}
/* a message from the phone's own code (android-extras), which is written in English: the dictionary's "native" list has
   them word for word; "Couldn't list backups: <the system's reason>" is matched up to its colon, and a number in a
   message is written # there */
function native(s){
  var d = dict(), N = d && d.native; if(!N || typeof s !== 'string' || s.length < 6) return s;
  if(Object.prototype.hasOwnProperty.call(N, s)) return N[s];
  var i = s.indexOf(': ');
  if(i > 0 && Object.prototype.hasOwnProperty.call(N, s.slice(0, i + 2))) return N[s.slice(0, i + 2)] + s.slice(i + 2);
  var m = s.match(/\d+/), k = m && s.replace(m[0], '#');       // one number in the message: "… (error #) …"
  if(k && Object.prototype.hasOwnProperty.call(N, k)) return N[k].replace('#', m[0]);
  return s;
}
function arg(v){ return typeof v === 'number' ? num(v) : typeof v === 'string' ? (NUM_RE.test(v) ? v.replace('.', ',') : vocab(v)) : v; }
/* a translation, parsed once: text and {…} parts */
var parsed = Object.create(null);
function parse(s){
  var out = [], re = /\{(\d+)(?:\|([^{}]*)|:(\w+))?\}/g, m, last = 0;
  while((m = re.exec(s))){
    if(m.index > last) out.push(s.slice(last, m.index));
    out.push({i: +m[1], forms: m[2] != null ? m[2].split('|') : null, form: m[3] || null});
    last = m.index + m[0].length;
  }
  if(last < s.length) out.push(s.slice(last));
  return out;
}
/* a value that ends in an abbreviation's full stop (22 дек., 3 дн.) followed by the sentence's own: one is enough */
function dot(out, next){ return next.charAt(0) === '.' && next.charAt(1) !== '.' && out.charAt(out.length - 1) === '.' && out.charAt(out.length - 2) !== '.' ? next.slice(1) : next; }
function fill(tr, args){
  var parts = parsed[tr] || (parsed[tr] = parse(tr)), out = '';
  for(var k = 0; k < parts.length; k++){
    var p = parts[k];
    if(typeof p === 'string'){ out += dot(out, p); continue; }
    var v = args[p.i];
    if(p.forms){ var f = p.forms; out += f[Math.min(pluralIndex(v), f.length - 1)]; }
    else if(p.form === 'raw') out += v;
    else if(p.form){ var a = arg(v), F = dict().forms[a]; out += F && F[p.form] != null ? F[p.form] : a; }
    else out += arg(v);
  }
  return out;
}
var keys = typeof WeakMap === 'function' ? new WeakMap() : null;
var missing = Object.create(null);
function lookup(key){
  var d = dict(); if(!d) return null;
  if(Object.prototype.hasOwnProperty.call(d.ui, key)) return d.ui[key];
  missing[key] = 1;
  return null;
}
/* __('Text') or __`Text ${value}` */
function t(s){
  if(typeof s === 'string'){      // __('Weekly', 'schedule'): the same English with another meaning has its own entry, "Weekly [schedule]"
    if(lang === 'en') return s;
    var r = lookup(arguments.length > 1 ? s + ' [' + arguments[1] + ']' : s);
    return r == null ? s : r;
  }
  if(!s || !s.raw) return s;
  var n = arguments.length - 1, i;
  if(lang !== 'en'){
    var key = keys && keys.get(s);
    if(key === undefined){ key = s[0]; for(i = 1; i < s.length; i++) key += '{' + (i - 1) + '}' + s[i]; if(keys) keys.set(s, key); }
    var tr = lookup(key);
    if(tr != null){ var a = new Array(n); for(i = 0; i < n; i++) a[i] = arguments[i + 1]; return fill(tr, a); }
    var o = s[0]; for(i = 0; i < n; i++){ o += arg(arguments[i + 1]); o += dot(o, s[i + 1]); }
    return o;
  }
  var out = s[0];
  for(i = 0; i < n; i++) out += String(arguments[i + 1]) + s[i + 1];
  return out;
}
/* __p(n, 'day', 'days'): the word for a count */
function p(n, one, many){
  if(lang === 'en') return n === 1 ? one : many;
  var d = dict(), f = d && d.plural[one];
  if(f) return f[Math.min(pluralIndex(n), f.length - 1)];
  return t(n === 1 ? one : many);
}
/* translate the text already on the page (the static shell in index.html) */
function dom(root){
  if(lang === 'en' || !dict() || !root) return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
  while((n = w.nextNode())) list.push(n);
  var ui = dict().ui, has = function(s){ return Object.prototype.hasOwnProperty.call(ui, s) ? ui[s] : null; };
  /* <button data-i18n="rest">Skip</button>: the same English with another meaning has its own entry, "Skip [rest]" */
  list.forEach(function(x){ var s = x.nodeValue.trim(); if(s){ var c = x.parentElement && x.parentElement.getAttribute('data-i18n'), r = c ? has(s + ' [' + c + ']') : null; if(r == null) r = has(s); if(r != null) x.nodeValue = x.nodeValue.replace(s, r); } });
  Array.prototype.forEach.call(root.querySelectorAll('[aria-label],[title]'), function(el){
    ['aria-label', 'title'].forEach(function(a){ var s = el.getAttribute(a); if(s){ var r = has(s); if(r != null) el.setAttribute(a, r); } });
  });
}
/* built-in names the other way round: the English for a name typed in the language (lower case) */
var back = null;
function backMap(){
  if(back) return back;
  back = Object.create(null); var d = dict();
  if(d) Object.keys(d.vocab).forEach(function(en){ var k = String(d.vocab[en]).toLowerCase(); if(k.length > 2 && k !== en.toLowerCase() && !back[k]) back[k] = en; });
  return back;
}
function canon(name){
  if(lang === 'en') return name;
  var en = backMap()[String(name).trim().toLowerCase()];
  return en || name;
}
/* the assistant matches questions in English: a question in the language has its built-in names and everyday words
   swapped for the English ones first (the dictionary's "ask" list); anything else is left as typed */
var askRules = null;
function ask(q){
  var d = dict(); if(lang === 'en' || !d) return q;
  if(!askRules){
    var L = '\u0430-\u044f\u0451', esc = function(x){ return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }, b = backMap();
    askRules = Object.keys(b).filter(function(k){ return k.length > 3 && /[\u0430-\u044f\u0451]/.test(k); }).sort(function(a, c){ return c.length - a.length; })
      .map(function(k){ return [new RegExp('(?<![' + L + '])' + esc(k) + '(?![' + L + '])', 'g'), ' ' + b[k].toLowerCase() + ' ']; })
      .concat((d.ask || []).map(function(r){ return [new RegExp('(?<![' + L + '])(?:' + r[0] + ')(?![' + L + '])', 'g'), ' ' + r[1] + ' ']; }));
  }
  askRules.forEach(function(r){ q = q.replace(r[0], r[1]); });
  return q.replace(/\s+/g, ' ').trim();
}
window.ETS_I18N = {
  /* search: the language's own keywords for a feature */
  kw: function(id){ var d = dict(); return d && d.search && d.search[id] ? ' ' + d.search[id] : ''; },
  /* other names a listed compound goes by in the language (for its published half-life) */
  aliases: function(name){ var d = dict(); return (d && d.aliases && d.aliases[name]) || []; },
  canon: canon, ask: ask, native: function(s){ return lang === 'en' ? s : native(s); },
  /* a shorter label for a tab, for when the full word doesn't fit the tab bar (given the label as shown) */
  short: function(label){ var d = dict(); return (d && d.short && d.short[label]) || label; },
  /* words to ignore when a question is used as a search */
  stop: function(q){ var d = dict(); return d && d.stop ? q.replace(new RegExp('(?<![\u0430-\u044f\u0451])(?:' + d.stop + ')(?![\u0430-\u044f\u0451])', 'g'), ' ') : q; },
  lang: lang, pref: pref, device: device, langs: LANGS, resolve: resolve,
  /* dates and numbers: the phone's own format in English (as before), unless the phone itself is set to another language */
  locale: lang === 'en' ? (resolve('auto') === 'en' ? undefined : 'en-GB') : lang,
  t: t, p: p, n: num, v: vocab, dom: dom, plural: pluralIndex,
  get dict(){ return dict() || null; },
  get missing(){ return Object.keys(missing); },
  /* remember the choice; true when the page has to reload to show it */
  setPref: function(v){
    v = LANGS.indexOf(v) >= 0 ? v : 'auto';
    try{ if(v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); }catch(e){}
    this.pref = v;
    return resolve(v) !== lang;
  }
};
})();
