/* Enhanced Training Studio (formerly Injection Tracker) — vanilla JS, no build step. Runs in a browser and inside Capacitor (Android). */
(function(){
'use strict';

/* ================= Language =================
   Text is written in English and passed through __('…') or __`…`; www/i18n/i18n.js looks it up in the chosen language
   (English: returned as written). __p(n,'day','days') is the word for a count, __n(x) a number in the language's
   format, __v(name) a built-in name (a site, an exercise, a blood-test marker, a unit) in the language; LOC is the
   locale for dates. The language is chosen when the page loads, so changing it reloads the page (setLanguage). */
const I18N = window.ETS_I18N, __ = I18N.t, __p = I18N.p, __n = I18N.n, __v = I18N.v, LOC = I18N.locale;
I18N.dom(document.body);      // the static text in index.html

/* ================= Platform ================= */
const Cap = window.Capacitor;
const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = (Cap && Cap.Plugins) || {};
const plugin = name => (isNative && P[name]) ? P[name] : null;

async function haptic(kind){
  const H = plugin('Haptics'); if(!H) return;
  try{ kind==='success' ? await H.notification({type:'SUCCESS'}) : await H.impact({style:'LIGHT'}); }catch(e){}
}

/* ================= Constants ================= */
const DAY = 86400000;
const DOW = I18N.lang==='en' ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : Array.from({length:7}, (_, i)=>{ const w = new Intl.DateTimeFormat(LOC, {weekday:'short'}).format(new Date(2023, 0, 1 + i)); return w[0].toUpperCase() + w.slice(1); });
const DOW_ORDER = [1,2,3,4,5,6,0]; // Monday first
const BARRELS = ['0.3 mL','0.5 mL','1 mL','3 mL','5 mL'];
const NEEDLES = ['23G 1.5"','23G 1"','25G 1.5"','25G 1"','25G 5/8"','27G 1/2"','29G 1/2"','30G 5/16"','31G 5/16"'];
const SITES = {
  IM:   ['Glute L','Glute R','Ventroglute upper L','Ventroglute upper R','Ventroglute lower L','Ventroglute lower R','Delt L','Delt R','Lat L','Lat R','Quad L','Quad R'],
  SubQ: ['Abdomen L','Abdomen R','Love handle L','Love handle R','Thigh L','Thigh R']
};
/* Published elimination half-lives (days) for common compounds: [name, days, as published, other names]. Estimates
   from studies and product information (most via Wikipedia's pharmacology tables; hCG and somatropin from their
   prescribing information; the newest peptides from their published phase 1 studies); real levels vary from person to person. Only compounds with a published human figure are listed. */
const HALF_LIVES = [
  ['Testosterone cypionate', 8, '7–8 days', ['test cyp','test c','testosterone cyp','depo-testosterone','depo testosterone','cypionate testosterone']],
  ['Testosterone enanthate', 4.5, '4–5 days', ['test e','test enanthate','testosterone enan','xyosted']],
  ['Testosterone propionate', 0.8, 'about 20 hours', ['test p','test prop','testosterone prop']],
  ['Testosterone undecanoate (injection)', 34, 'about 34 days (in castor oil)', ['nebido','aveed','test u inj','tu injection']],
  ['Nandrolone decanoate', 9, '6–12 days', ['deca','deca-durabolin','deca durabolin','nandrolone deca']],
  ['Nandrolone phenylpropionate', 2.7, 'about 2.7 days', ['npp','nandrolone pp','durabolin']],
  ['Trenbolone acetate', 3, 'about 3 days', ['tren a','tren ace','tren acetate']],
  ['Drostanolone propionate', 2, 'about 2 days', ['masteron p','masteron prop','masteron propionate','mast p','mast prop','drostanolone prop']],
  ['Boldenone undecylenate', 14, 'about 14 days', ['eq','equipoise','boldenone']],
  ['Metenolone enanthate', 10.5, 'about 10.5 days', ['primobolan depot','primo e','primo enanthate','methenolone enanthate']],
  ['Stanozolol (oral)', 0.375, 'about 9 hours', ['winstrol','winny','stanozolol','winstrol oral']],
  ['Stanozolol (injection)', 1, 'about 24 hours', ['winstrol depot','winny inj','stanozolol injection']],
  ['Oxandrolone', 0.4, '9–10 hours', ['anavar','var']],
  ['Metandienone', 0.19, '3–6 hours', ['dianabol','dbol','methandrostenolone','methandienone']],
  ['hCG (chorionic gonadotropin)', 1.2, '23–33 hours', ['hcg','pregnyl','novarel','ovidrel','chorionic gonadotropin']],
  ['Anastrozole', 1.9, '40–50 hours', ['arimidex','adex']],
  ['Letrozole', 2, 'about 2 days', ['femara','letro']],
  ['Exemestane', 1, 'about 24 hours', ['aromasin']],
  ['Tamoxifen', 6, '5–7 days', ['nolvadex','nolva']],
  ['Clomifene', 5.5, '4–7 days', ['clomid','clomiphene']],
  ['Cabergoline', 2.75, '63–69 hours', ['dostinex','caber']],
  ['Semaglutide', 7, 'about 7 days', ['ozempic','wegovy','sema','rybelsus']],
  ['Tirzepatide', 5, 'about 5 days', ['mounjaro','zepbound','tirz']],
  ['Retatrutide', 6, 'about 6 days', ['reta','ly3437943']],
  ['Cagrilintide', 7.4, '159–195 hours (7–8 days)', ['cagri']],
  ['Liraglutide', 0.54, 'about 13 hours', ['saxenda','victoza','lira']],
  ['CJC-1295 with DAC', 7, '6–8 days', ['cjc 1295 dac','cjc 1295 with dac','cjc dac']],
  ['Ipamorelin', 0.083, 'about 2 hours', ['ipam']],
  ['Tesamorelin', 0.022, '26–38 minutes', ['egrifta','tesa']],
  ['Bremelanotide (PT-141)', 0.11, 'about 2.7 hours', ['pt 141','pt141','vyleesi']],
  ['Somatropin (growth hormone)', 0.35, '7–10 hours (under the skin)', ['hgh','gh','growth hormone','norditropin','genotropin','omnitrope','humatrope','saizen']],
  ['Mecasermin (IGF-1)', 0.24, 'about 5.8 hours', ['increlex']],
];
/* The Google Play copy leaves these out of the built-in list: Play's rules bar apps that promote substances that aren't
   approved for people, and a reviewer can't tell a list from a recommendation. Anyone can still add them by name with
   their own half-life, and compounds already in the app keep the half-life they have. The build leaves them out of the
   Play copy's code too (the noplay markers), so the set is empty there and the filter is only a second guard. */
const PLAY_HIDDEN = new Set(['Nandrolone decanoate','Nandrolone phenylpropionate','Trenbolone acetate','Drostanolone propionate','Boldenone undecylenate',
  'Metenolone enanthate','Stanozolol (oral)','Stanozolol (injection)','Oxandrolone','Metandienone','Retatrutide','Cagrilintide','CJC-1295 with DAC','Ipamorelin']);
function halfLives(){ return playStore() ? HALF_LIVES.filter(h=>!PLAY_HIDDEN.has(h[0])) : HALF_LIVES; }
let hlFilled = [];        // names of compounds that just got a published half-life (said once after start-up)
/* the listed compound a name refers to: the longest name or other name that appears in it as whole words */
function halfLifeFor(name){
  const n = ' ' + String(name||'').toLowerCase().replace(/[^a-z0-9а-яё]+/g, ' ').trim() + ' ';
  if(n.trim().length < 2) return null;
  let best = null, len = 0;
  halfLives().forEach(h=>{ [h[0], ...h[3], ...I18N.aliases(h[0])].forEach(a=>{ const k = ' ' + a.toLowerCase().replace(/[^a-z0-9а-яё]+/g, ' ').trim() + ' '; if(k.length > len && n.includes(k)){ best = h; len = k.length; } }); });
  return best;
}
const LAB_PRESETS = [
  ['Total testosterone','nmol/L'],['Free testosterone','pmol/L'],['Oestradiol (E2)','pmol/L'],
  ['Haematocrit','%'],['Haemoglobin','g/L'],['SHBG','nmol/L'],['PSA','µg/L'],
  ['LH','IU/L'],['FSH','IU/L'],['Prolactin','mIU/L'],['ALT','U/L'],['HDL','mmol/L'],['LDL','mmol/L']
];
const STORE_KEY = 'inj-data-v2';

/* ================= State ================= */
let db = { compounds:[], logs:[], labs:[], checkins:[], programmes:[], measures:[], weights:[], bps:[], supplies:[], health:{days:{}}, exercises:[], templates:[], workouts:[], activeWorkout:null, settings:{} };
const DEFAULT_SETTINGS = { reminders:false, morning:'08:00', night:'21:00', lowStockDoses:3, leadDays:14, currency:'$', autoBackup:true, lastBackupAt:null, lastBackupFile:null, lastBackupError:null, lockEnabled:false, lockAfter:0, privateNotifs:true, secureScreen:false, launcherShare:false, launcherNames:false };
const ui = {
  tab:'today', mode:'inj', lastTab:{inj:'today', train:'workout', health:'hoverview'}, hMetric:null, hRange:30, histFilter:'all', calMonth:null, calSel:null, draft:null, tplEdit:null,
  chartCompound:null, chartWeeks:4
};

/* ================= Helpers ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const escV = s => esc(typeof s==='number' ? __n(s) : __v(s));   // for text on screen: built-in names in the chosen language
/* A name in a text box: a built-in name is shown in the chosen language (as everywhere else) and saved back under its
   English name, so the log stays the same whatever language it was typed in. In English both leave the text alone. */
const nameShown = s => esc(__v(s==null ? '' : s)), nameTyped = s => I18N.canon(String(s==null ? '' : s).trim());
const nMsg = e => I18N.native(String(e && e.message || e || ''));   // an error from the Android code, in the chosen language
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const dayStart = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const diffDays = (a,b) => Math.round((dayStart(a)-dayStart(b))/DAY);
const ymd = d => { const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const parseYmd = s => { const [y,m,d] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, d||1); };
// One formatter each, reused: toLocale*String builds a new formatter per call, which is slow on long lists.
const _fD = new Intl.DateTimeFormat(LOC,{weekday:'short', day:'numeric', month:'short', year:'numeric'});
const _fS = new Intl.DateTimeFormat(LOC,{day:'numeric', month:'short'});
const _fT = new Intl.DateTimeFormat(LOC,{hour:'numeric', minute:'2-digit'});
const _fM = new Intl.DateTimeFormat(LOC,{month:'long', year:'numeric'});
/* Russian dates from Intl end in " г." (2 дек. 2026 г.): dropped, as apps do, so a date reads cleanly at the end of a sentence and in a table */
const noYearWord = I18N.lang==='ru' ? s => s.replace(/\s*г\.$/, '') : s => s;
const fmtDate = d => noYearWord(_fD.format(new Date(d)));
const fmtShort = d => _fS.format(new Date(d));
/* short date, with the year when it isn't this year */
const fmtShortY = d => { const x = new Date(d); return fmtShort(x) + (x.getFullYear() !== new Date().getFullYear() ? ` ${x.getFullYear()}` : ''); };
const fmtTime = d => _fT.format(new Date(d));
const fmtMonth = d => noYearWord(_fM.format(new Date(d)));
const round = (n,p=2) => Math.round(n*10**p)/10**p;
const num = v => { const n = parseFloat(I18N.lang!=='en' && typeof v==='string' ? v.replace(',', '.') : v); return isFinite(n) ? n : NaN; };   // a decimal comma typed in Russian
const toLocalInput = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,16);
/* A number box takes the decimal sign of the phone's own language, so on a phone that isn't set to Russian a comma
   typed (or pasted) in the app in Russian would be dropped: it goes in as a point instead. English is left alone. */
if(I18N.lang !== 'en') document.addEventListener('beforeinput', e => {
  const el = e.target, d = e.data;
  if(!el || el.tagName !== 'INPUT' || el.type !== 'number' || typeof d !== 'string' || !/^\d*,\d*$/.test(d) || el.inputMode === 'numeric') return;
  const before = el.value, bad = el.validity.badInput;
  setTimeout(() => {      // only when the box didn't take it itself
    if(d.length > 1 && before === '' && !bad){      // a whole number pasted into an empty box
      const want = parseFloat(d.replace(',', '.'));
      if(isFinite(want) && parseFloat(el.value) !== want){ el.value = String(want); el.dispatchEvent(new Event('input', {bubbles:true})); }
      return;
    }
    if(document.activeElement !== el || el.value !== before || el.validity.badInput !== bad) return;
    try{ document.execCommand('insertText', false, d.replace(',', '.')); }catch(err){}
  }, 0);
});
const hm = s => { const [h,m] = String(s||'08:00').split(':').map(Number); return [h||0, m||0]; };

/* Dose units. Amounts are stored in mg (IU is its own scale, stored as the number of IU). */
const UNITS = {mg:[1,'mg',2], mcg:[0.001,'mcg',1], g:[1000,'g',3], iu:[1,'IU',0]};     // g keeps 3 decimals (1.125 g)
const okUnit = u => Object.prototype.hasOwnProperty.call(UNITS, u) ? u : 'mg';
const uF = u => UNITS[okUnit(u)][0], uRaw = u => UNITS[okUnit(u)][1], uL = u => __v(uRaw(u));   // uRaw: for files (CSV) and the AI prompt
function fmtAmt(mg, unit){
  if(mg==null || !isFinite(mg)) return '';
  return `${__n(round(mg/uF(unit), UNITS[okUnit(unit)][2]))} ${uL(unit)}`;
}
/* estimates: whole numbers once they're big enough, so they don't look more exact than they are */
function fmtEst(mg, unit){ if(mg==null) return ''; const v = mg/uF(unit); const r = v>=10 ? Math.round(v) : round(v,1); return `${__n(r)} ${uL(unit)}`; }
function toMg(val, unit){ return val*uF(unit); }
function fromMg(mg, unit){ return mg/uF(unit); }
/* Orals and supplements: form 'oral'. strength = amount per tablet (in mg); the "volume" of a dose is a count of tablets,
   so the vial maths (open "vial" = bottle, sizeMl/remainingMl = tablets) works unchanged. */
const cap1 = x => x ? x[0].toUpperCase() + x.slice(1) : x;
const isOral = c => !!c && c.form==='oral';
/* kept in Stock for later: no schedule, reminders or doses until you start using it */
const inProtocol = c => !!c && !c.stockOnly;
/* supplements don't change hormone levels, so they'd only clutter lab timing and trend tags */
const notSupp = c => !(isOral(c) && c.supplement);
const PIECES = {tablet:['tablet','tablets'], capsule:['capsule','capsules'], softgel:['softgel','softgels'], scoop:['scoop','scoops'], spray:['spray','sprays'], drop:['drop','drops'],
  pump:['pump','pumps'], sachet:['sachet','sachets'], patch:['patch','patches'], pellet:['pellet','pellets']};
/* how a non-injected compound is taken: by mouth, as a nasal spray, under the tongue, on the skin (gel, cream or
   patch) or as an implanted pellet. It's counted in its pieces either way (tablets, pumps, sachets, patches, pellets),
   so stock, reminders and the levels estimate work as for tablets. */
const TAKEN = [['Oral','By mouth'],['Nasal','Nasal spray'],['Sublingual','Under the tongue'],['Skin','On the skin'],['Implant','Implanted pellet']];
const TAKEN_KEYS = new Set(TAKEN.map(x=>x[0]));
const takenRoute = c => c && TAKEN_KEYS.has(c.route) ? c.route : 'Oral';
const ROUTE_LABEL = {Nasal:'Nasal', Sublingual:'Under the tongue', Skin:'On the skin', Implant:'Implant', Oral:'Oral'};
const routeLabel = c => isOral(c) ? (c.supplement ? __('Supplement') : __(ROUTE_LABEL[takenRoute(c)])) : __v(c.route);
/* the piece a route usually comes in, picked for you until you choose one (a tablet by mouth, a pump of gel on the skin…) */
const ROUTE_PIECE = {Nasal:'spray', Sublingual:'drop', Skin:'pump', Implant:'pellet'};
const PIECE_ROUTE = {spray:'Nasal', drop:'Sublingual', pump:'Skin', sachet:'Skin', patch:'Skin', pellet:'Implant'};
const pieceW = (c, n) => { const p = c && Object.prototype.hasOwnProperty.call(PIECES, c.piece) ? PIECES[c.piece] : PIECES.tablet; return __p(n, p[0], p[1]); };
const volUnit = (c, n) => isOral(c) ? pieceW(c, n) : __v('mL');
const contRaw = c => isOral(c) ? (c.piece==='scoop' ? 'tub' : c.piece==='sachet' || c.piece==='patch' || c.piece==='pellet' ? 'pack' : 'bottle') : 'vial';
const contW = c => __v(contRaw(c)), contWn = (c, n) => __p(n, contRaw(c), contRaw(c)+'s');   // "vial", and "1 vial" / "2 vials"
const perDay = c => isOral(c) && c.perDay===2 ? 2 : 1;
const takeText = (c, n) => `${__n(round(n, 2))} ${pieceW(c, round(n, 2))}${c && c.route==='Sublingual' ? __(' under the tongue') : ''}`;
/* what a logged dose used: "0.5 mL (50 u)" for injections, "2 tablets" for orals (also for removed compounds, via log.piece) */
function logVolText(l, c){
  const vol = l.volumeMl ?? (l.strength ? l.dose/l.strength : null); if(!(vol>0)) return '';
  const oc = isOral(c) ? c : l.piece ? {form:'oral', piece:l.piece} : null;
  if(oc) return takeText(oc, vol);
  const sc = scaleFor(c, vol);
  return __`${round(vol,2)} mL${sc.units ? __` (${round(vol*sc.per,1)} u, ${sc.label})` : ''}`;
}
/* an injectable's strength is per mL in mg (mg and mcg doses) or in IU (IU doses: IU never converts to mg) */
const sU = c => __v(c && c.unit==='iu' ? 'IU' : 'mg');
/* one limit for every strength and powder amount (mg or IU per mL, per tablet or per vial), wherever it's entered */
const MAX_STRENGTH = 1000000;
const TOO_LARGE = __('That\u2019s too large. Check the number and the unit.');
/* A slip of the finger (an extra zero, mg for mcg) shows up as an amount nobody could take in one go. Over 10 mL in one
   injection, or 100 pieces at once, is said out loud and needs a second tap; over ten times that isn't saved. This is
   only about what fits in a syringe or a hand: it says nothing about what dose is right. */
function doseSlip(c, vol){
  if(!(vol > 0)) return null;
  const oral = isOral(c), max = oral ? 100 : 10;
  if(vol <= max) return null;
  const what = oral ? takeText(c, vol) : __`${round(vol,1)} mL`;
  return vol > max*10 ? {block:true, text: __`That works out as ${what} at once, so something’s mistyped. Check the dose, the unit and the strength.`}
    : {text: __`That works out as ${what} at once. Check the dose, the unit and the strength. If it’s right, tap save again.`};
}
const strengthText = c => isOral(c) ? __`${fmtAmt(c.strength, c.unit)} per ${pieceW(c, 1)}` : __`${round(c.strength,3)} ${sU(c)}/mL${c && c.blend ? __(' blend') : ''}`;
/* a blend: several compounds in one vial. c.blend = [{name, amt, halfLife?}], amt in mg/mL for an oil and mg in the
   vial for a powder; the strength (or powder) is their total, so each part's share of any dose is amt / total. */
const blendTotal = c => (c.blend||[]).reduce((t, p)=>t + p.amt, 0);
function blendSplit(c, mg){ const tot = blendTotal(c); return tot > 0 ? c.blend.map(p=>({name:p.name, mg: mg*p.amt/tot})) : []; }
const blendSplitText = (c, mg) => blendSplit(c, mg).map(p=>`${fmtAmt(p.mg, c.unit)} ${p.name}`).join(' · ');
/* Syringe types: U-100 insulin syringes (100 units = 1 mL: 0.3, 0.5 or 1 mL), U-40 insulin syringes (40 units = 1 mL)
   and syringes marked in mL. Not chosen: U-100 for a barrel up to 1 mL and mL above it, as before. */
const SYRINGES = {u100:{label:'U-100', name:__('U-100 insulin (units)'), per:100, barrels:['0.3 mL','0.5 mL','1 mL']},
  u40:{label:'U-40', name:__('U-40 insulin (units)'), per:40, barrels:['1 mL']},
  ml:{label:'mL', name:__('Marked in mL'), per:0, barrels:['1 mL','3 mL','5 mL']}};
function syrType(c){
  if(c && Object.prototype.hasOwnProperty.call(SYRINGES, c.syringe)) return c.syringe;
  const b = c && c.barrel ? parseFloat(c.barrel) : NaN;
  return isFinite(b) && b > 1 ? 'ml' : 'u100';
}
/* the scale to read a draw on: {capMl, units (true = insulin units), per (units per mL), label ('U-100', 'U-40', 'mL'), max} */
function scaleFor(c, volMl){
  const type = syrType(c), T = SYRINGES[type];
  const b = c && c.barrel ? parseFloat(c.barrel) : NaN;
  let capMl = isFinite(b) && b>0 ? b : type==='u40' ? 1 : type==='ml' ? Math.max(1, Math.ceil(volMl)) : (volMl<=0.3 ? 0.3 : volMl<=0.5 ? 0.5 : volMl<=1 ? 1 : Math.ceil(volMl));
  if(volMl > capMl) capMl = volMl<=1 ? 1 : Math.ceil(volMl);
  const units = T.per > 0 && capMl <= 1;
  return {capMl, units, per: units ? T.per : 0, label: units ? T.label : 'mL', max: units ? Math.round(capMl*T.per) : capMl};
}
/* "40 units (U-100)" on an insulin syringe, "0.4 mL" on one marked in mL */
function unitsText(c, volMl, short){
  const sc = scaleFor(c, volMl);
  return sc.units ? `${__n(round(volMl*sc.per,1))} ${short ? __('U','syringe') : __('units')} (${sc.label})` : __`${round(volMl,2)} mL`;
}
/* what's in 10 units of this syringe (or 0.1 mL of one marked in mL), for the compound sheet */
function scaleNote(c, strength, unit){
  const sc = scaleFor(c, 0.1);
  return sc.units ? __`10 units (${sc.label}) = ${fmtAmt(strength*10/sc.per, unit)}` : __`0.1 mL = ${fmtAmt(strength*0.1, unit)}`;
}
function drawText(volMl, c){
  if(!(volMl>0)) return '';
  const sc = scaleFor(c, volMl);
  let s = `<b>${__`${round(volMl,2)} mL`}</b>`;
  if(sc.units) s += ` ${__`· <b>${round(volMl*sc.per,1)} units</b> (${sc.label})`}`;
  if(c && c.barrel) s += __` · ${escV(c.barrel)} syringe`;
  return s;
}

/* ================= Data hygiene =================
   Everything loaded from storage or a backup goes through cleanData() first, so a crafted backup can't smuggle
   markup into number fields, break ids, pollute prototypes or crash the app with nulls. */
const NUM_KEYS = new Set(['strength','dosePerInj','dose','volumeMl','took','powderMg','waterMl','halfLife','amt','every','sizeMl','remainingMl',
  'w','r','tr','reps','restSec','distanceM','elapsedSec','movingSec','elevGainM','avg','max','min','lowStockDoses','lockAfter','inc',
  'durMin','heightCm','weightKg','bodyFat','price','leadDays','alertLow','alertHigh','everyWeeks','waist','chest','arm','thigh','hips','neck','calf','kg','activity','hrMax','kcal','steps','lat','lon','alt','acc','dosesLeft','seg','pausedMs']);
const ID_KEYS = new Set(['id','compoundId','exId','wid','templateId','chartCompound']);
function cleanData(v, key, depth=0){
  if(depth > 14) return undefined;
  if(Array.isArray(v)){ const out = []; for(const x of v.slice(0, 500000)){ const c = cleanData(x, key, depth+1); if(c !== undefined) out.push(c); } return out; }
  if(v && typeof v === 'object'){
    const o = {};
    for(const k of Object.keys(v)){
      if(k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const c = cleanData(v[k], k, depth+1); if(c !== undefined) o[k] = c;
    }
    return o;
  }
  if(typeof v === 'string'){
    if(NUM_KEYS.has(key)){ if(v === '') return ''; const n = Number(v); return isFinite(n) ? n : null; }
    if(ID_KEYS.has(key)) return v.replace(/[^\w.:-]/g, '').slice(0, 80);
    return v.length > 20000 ? v.slice(0, 20000) : v;
  }
  if(typeof v === 'number') return isFinite(v) ? v : null;
  if(typeof v === 'boolean' || v === null) return v;
  return undefined;
}
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const validDate = x => typeof x === 'string' && !isNaN(Date.parse(x));
/* the shape checks that stop half-valid entries from crashing screens later */
function cleanCollections(d){
  const objs = a => Array.isArray(a) ? a.filter(isObj) : [];
  d.compounds = objs(d.compounds).filter(c=>c.id && typeof c.name==='string');
  d.logs = objs(d.logs).filter(l=>l.id && validDate(l.date));
  d.labs = objs(d.labs).filter(l=>l.id && typeof l.marker==='string' && l.marker.trim() && typeof l.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(l.date) && !isNaN(Date.parse(l.date)) && isFinite(+l.value) && l.value!==null && l.value!=='')
    .map(l=>{ const o = {...l, marker: l.marker.slice(0, 80), value: +l.value};
      ['unit','qual','refText','notes','flag'].forEach(k=>{ if(o[k]!=null && typeof o[k]!=='string') o[k] = String(o[k]); });
      if(o.time!=null && !(typeof o.time==='string' && /^\d{1,2}:\d{2}$/.test(o.time))) delete o.time;
      return o; });
  d.exercises = objs(d.exercises).filter(e=>e.id && typeof e.name==='string');
  d.templates = objs(d.templates).filter(t=>t.id).map(t=>({...t, name: String(t.name||__('Template')), items: objs(t.items).filter(i=>i.exId).map(i=>({...i, sets: Math.min(20, Math.max(1, Math.round(+i.sets) || 3))}))}));
  d.workouts = objs(d.workouts).filter(w=>w.id && validDate(w.start)).map(w=>({...w, items: objs(w.items).map(it=>({...it, sets: objs(it.sets)}))}));
  d.activities = objs(d.activities).filter(a=>a.id && validDate(a.start) && ACT_KINDS.includes(a.kind));
  if(d.activeWorkout && !(isObj(d.activeWorkout) && Array.isArray(d.activeWorkout.items) && validDate(d.activeWorkout.start))) d.activeWorkout = null;
  if(d.activeWorkout) d.activeWorkout.items = objs(d.activeWorkout.items).map(it=>({...it, sets: objs(it.sets)}));
  if(d.activeActivity && !(isObj(d.activeActivity) && ACT_KINDS.includes(d.activeActivity.kind) && validDate(d.activeActivity.start))) d.activeActivity = null;
  if(!isObj(d.health) || !isObj(d.health.days)) d.health = {days:{}};
  d.checkins = normaliseCheckins(d.checkins);
  d.programmes = normaliseProgrammes(d.programmes);
  d.measures = normaliseMeasures(d.measures);
  d.weights = normaliseWeights(d.weights);
  d.bps = normaliseBps(d.bps);
  d.supplies = normaliseSupplies(d.supplies);
  if(!isObj(d.settings)) d.settings = {};
  return d;
}
const ACT_KINDS = ['run','treadmill','walk','hike'];

/* ================= Storage ================= */
async function rawGet(key){
  if(DEMO){ if(key===STORE_KEY && !demoMem.has(key)) demoMem.set(key, JSON.stringify(demoData())); return demoMem.has(key) ? demoMem.get(key) : null; }
  const Pref = plugin('Preferences');
  if(Pref){ try{ const r = await Pref.get({key}); if(r && r.value) return r.value; }catch(e){} }
  try{ return localStorage.getItem(key); }catch(e){ return null; }
}
async function rawSet(key, val){
  if(DEMO){ demoMem.set(key, val); return; }
  const Pref = plugin('Preferences');
  let ok = false;
  if(Pref){ try{ await Pref.set({key, value:val}); ok = true; }catch(e){} }
  try{ localStorage.setItem(key, val); ok = true; }catch(e){}
  if(!ok && key===STORE_KEY && !storageWarned){ storageWarned = true; setTimeout(()=>toast(__`Couldn\u2019t save: ${thisDev()}\u2019s storage for the app is full. Export a backup now.`), 0); }
}

let saveTimer = null, modeSaveT = null, storageWarned = false;
let _loadMap = null;    // day -> training load; cleared by save() and render()
let _setsCache = null;   // training sets index; cleared by save(), rebuilt when the workout list changes
let _hdCache = null;     // watch data with your own weigh-ins merged in; cleared by save()
function save(){
  _setsCache = null; _hdCache = null; _tlCache.clear(); _tlFull.clear(); _loadMap = null; _logIdx = null; _labTestsCache = null;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(()=>{ persist(); scheduleReminders(); scheduleAutoBackup(); launcherPublish(); widgetPublish(); }, 120);
}
/* write without triggering reminders/backup again (used by the backup itself) */
function persistQuiet(){ persist(); }

/* ================= Home-screen launcher bridge ================= */
/* The companion launcher shows a "today" card from this summary. Native side: LauncherSummaryProvider reads it
   from Capacitor Preferences and only hands it to apps the user has allowed (READ_LAUNCHER_SUMMARY, a runtime
   permission). Off until turned on in Setup > App settings; compound names are left out unless that's on too. */
const LAUNCHER_KEY = 'ets-launcher-summary';
let lastLauncherSig = null;
function launcherSummary(){
  const s = db.settings, today = dayStart(new Date()), names = !!s.launcherNames;
  const doses = db.compounds.filter(c=>!c.archived && hasSchedule(c)).map(c=>{
    const st = statusFor(c);
    // open doses: missed in the last week, due today, planned for the next 3 weeks (taken/skipped ones are left out,
    // so the launcher can tell what is still to do even if this app isn't opened again for a while)
    const open = st.paused || st.finished ? [] : timeline(c, addDays(today, -7), addDays(today, 21))
      .filter(t=>t.status==='missed' || t.status==='due' || t.status==='planned').slice(0, 12)
      .map(t=>({d: ymd(t.day), s: t.slot===0 || t.slot===1 ? t.slot : null}));
    return {id: c.id, name: names ? c.name : null, supp: !!c.supplement, time: c.time==='night' ? 'night' : 'morning',
      paused: !!st.paused, open};
  });
  let training = null;
  
  return {v: 1, app: 'ETS', edition: EDITION === 'free' ? 'free' : 'premium', updatedAt: new Date().toISOString(),
    names, morning: s.morning, night: s.night, doses, training};
}
/* ================= Home-screen widget =================
   The ETS widget (android-extras/java/EtsWidget.java) shows what's due today. The app works the text out here, in the
   chosen language, for today and the next 7 days, and keeps it in this app's own storage (key ets-widget); the widget
   picks the line for the day it is, so it stays right for a week without the app being opened. Compound names only
   with Setup > App settings > Widget > Show compound names, and never while App lock is on. Nothing leaves the phone. */
const WIDGET_KEY = 'ets-widget';
let lastWidgetSig = null;
function widgetData(){
  const today = dayStart(new Date()), names = !!db.settings.widgetNames && !db.settings.lockEnabled;
  const items = [];
  db.compounds.filter(c=>!c.archived && inProtocol(c) && hasSchedule(c)).forEach(c=>{
    const st = statusFor(c); if(st.paused || st.finished) return;
    // the draw for each dose; the site only for the next one (the ones after depend on where that goes)
    let first = true;
    timeline(c, today, addDays(today, 21)).forEach(t=>{
      const open = t.status==='due' || t.status==='missed' || t.status==='planned';
      let how = '';
      if(names && open && c.strength > 0){ const mg = doseOn(c, t.day), v = mg > 0 ? mg/c.strength : 0;
        if(v) how = isOral(c) ? takeText(c, v) : unitsText(c, v, true).replace(/ \([^)]*\)$/, '') + (first ? ' · ' + __v(suggestSite(c.route, c)) : '');
        first = false; }
      items.push({k: ymd(t.day), time: slotTime(c, t), name: __v(c.name), how, open});
    });
  });
  const dow = d => DOW[parseYmd(d).getDay()];
  const timeW = x => x==='night' ? __('night') : __('morning');
  const days = [];
  for(let i = 0; i < 8; i++){
    const k = ymd(addDays(today, i)), mine = items.filter(x=>x.k===k), open = mine.filter(x=>x.open);
    const next = items.filter(x=>x.open && x.k > k).sort((a,b)=>a.k<b.k ? -1 : a.k>b.k ? 1 : a.time==='morning' ? -1 : 1)[0];
    const nextText = next ? (names ? __`Next: ${next.name}, ${dow(next.k)} ${timeW(next.time)}` : __`Next: ${dow(next.k)} ${timeW(next.time)}`) : __('Nothing else planned in the next 3 weeks');
    let head, sub;
    if(open.length){
      head = __`${open.length} ${__p(open.length, 'dose', 'doses')} due today`;
      const times = [...new Set(open.map(x=>x.time))];
      sub = names ? open.map(x=>x.how && open.length <= 2 ? `${x.name} · ${x.how}` : x.name).join(', ') : times.length > 1 ? __('Morning and night') : times[0]==='night' ? __('Tonight') : __('This morning');
    } else { head = mine.length ? __('All done for today') : __('Nothing due today'); sub = nextText; }
    days.push({d: k, head, sub});
  }
  return {v: 1, days, stale: __('Open ETS to update')};
}
function widgetPublish(){
  if(!isNative || webApp()) return;
  let json = '';
  try{ json = JSON.stringify(widgetData()); }catch(e){ return; }
  if(json === lastWidgetSig) return;
  lastWidgetSig = json;
  rawSet(WIDGET_KEY, json);
}
function launcherPublish(){
  if(!isNative || webApp() || playStore()) return;      // the Play copy has no launcher provider
  let json = '';
  if(db.settings.launcherShare){ try{ json = JSON.stringify(launcherSummary()); }catch(e){ return; } }
  const sig = json.replace(/"updatedAt":"[^"]*",?/, '');     // only write when something actually changed
  if(sig === lastLauncherSig) return;
  lastLauncherSig = sig;
  rawSet(LAUNCHER_KEY, json);
}

/* Set when the saved log couldn't be read at start-up: 'copy' = the phone's second copy was used instead, 'damaged' =
   neither could be, so the app opened empty (the damaged text is kept under badLog.key). Today says so and offers a
   restore; nothing is written over the log until something is changed or restored. */
let badLog = null;
const BAD_KEY = 'ets-badlog';          // remembers it between launches, until a backup is restored or you choose to start fresh
function clearBadLog(){ badLog = null; rawSet(BAD_KEY, ''); }
const logEmpty = () => !['compounds','logs','labs','checkins','workouts','activities','weights','bps','measures','supplies'].some(k=>(db[k]||[]).length) && !db.activeWorkout;
/* write the log, except when that would put an empty one over a damaged one (background saves run within seconds of opening) */
function persist(){ if(badLog && badLog.kind==='damaged' && logEmpty()) return Promise.resolve(); return rawSet(STORE_KEY, JSON.stringify(db)); }
async function load(){
  let raw = await rawGet(STORE_KEY);
  let data = null;
  try{ data = raw ? JSON.parse(raw) : null; }catch(e){
    data = null; let key = null;
    try{ const was = JSON.parse(await rawGet(BAD_KEY) || 'null'); if(was && await rawGet(was.key) === raw) key = was.key; }catch(x){}   // the same damage as last time: one copy is enough
    if(!key){ key = STORE_KEY + '-unreadable-' + Date.now(); try{ await rawSet(key, raw); }catch(x){} }                       // keep a copy rather than overwrite it
    badLog = {kind:'damaged', key};
    // in the Android app every save goes to two places: if the first is damaged, the second may be whole
    if(isNative){ try{ const b = JSON.parse(localStorage.getItem(STORE_KEY)); if(isObj(b) && Array.isArray(b.logs)){ data = b; badLog = {kind:'copy', key}; } }catch(x){} }
    if(badLog.kind==='damaged') rawSet(BAD_KEY, JSON.stringify(badLog));
  }
  if(!badLog){ try{ const was = JSON.parse(await rawGet(BAD_KEY) || 'null'); if(isObj(was) && was.kind==='damaged' && typeof was.key==='string') badLog = was; }catch(x){} }
  if(!isObj(data)) data = {};
  data = cleanCollections(cleanData(data));
  db.compounds = Array.isArray(data.compounds) ? data.compounds : [];
  db.logs = Array.isArray(data.logs) ? data.logs : [];
  db.labs = Array.isArray(data.labs) ? data.labs : [];
  db.checkins = data.checkins || [];
  db.programmes = data.programmes || [];
  db.measures = data.measures || [];
  db.weights = data.weights || [];
  db.bps = data.bps || [];
  db.supplies = data.supplies || [];
  db.health = data.health && typeof data.health.days==='object' ? data.health : {days:{}};
  db.exercises = Array.isArray(data.exercises) ? data.exercises : [];
  db.templates = Array.isArray(data.templates) ? data.templates : [];
  db.workouts = Array.isArray(data.workouts) ? data.workouts : [];
  db.activities = Array.isArray(data.activities) ? data.activities : [];
  db.assistant = isObj(data.assistant) ? data.assistant : null;   // the assistant's chats (licence edition)
  db.activeActivity = data.activeActivity && data.activeActivity.kind ? data.activeActivity : null;
  db.activeWorkout = data.activeWorkout && Array.isArray(data.activeWorkout.items) ? data.activeWorkout : null;
  db.settings = Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
  migrate();
}

/* Bring every compound/log to the current shape. Safe to run repeatedly. */
function migrate(){
  const now = Date.now();
  db.compounds.forEach((c, i)=>{
    if(c.needle !== undefined){ if(c.barrel===undefined) c.barrel = c.needle; delete c.needle; }
    // schedule
    if(Array.isArray(c.schedule)){ // oldest shape: [{day, time}]
      if(c.schedule[0] && c.schedule[0].time) c.time = c.schedule[0].time;
      c.days = c.schedule.map(s=>s.day); delete c.schedule;
    }
    if(!c.schedule){
      let days = [];
      if(Array.isArray(c.days)) days = c.days;
      c.schedule = { type:'weekly', days:[...new Set(days.map(Number))].filter(d=>d>=0&&d<=6).sort() };
    }
    if(Array.isArray(c.times)) { c.time = c.times[0]; }
    if(c.time==='bedtime') c.time='night';
    if(c.time!=='night') c.time = 'morning';
    // dose per injection (older versions stored a weekly total)
    if(c.dosePerInj===undefined){
      const per = perWeek(c);
      c.dosePerInj = (c.weeklyDose && per) ? c.weeklyDose/per : null;
    }
    delete c.days; delete c.times; delete c.weeklyDose; delete c.frequencyDays;
    c.unit = okUnit(c.unit);
    c.form = c.form==='powder' || c.form==='oral' ? c.form : 'oil';
    if(c.form==='oral'){
      c.route = takenRoute(c);
      c.perDay = c.perDay===2 ? 2 : 1;
      c.piece = Object.prototype.hasOwnProperty.call(PIECES, c.piece) ? c.piece : 'tablet';
      c.supplement = c.supplement === true;
    } else {
      c.route = c.route==='SubQ' ? 'SubQ' : 'IM';
      delete c.perDay; delete c.piece; delete c.supplement;
      if(c.unit==='g') c.unit = 'mg';            // g is for tablets and scoops; IU stays (hCG, HGH: IU/mL)
    }
    if(c.createdAt && isNaN(Date.parse(c.createdAt))) delete c.createdAt;     // a damaged date is rebuilt below
    if(!c.createdAt){
      const first = db.logs.filter(l=>l.compoundId===c.id).map(l=>+new Date(l.date)).sort((a,b)=>a-b)[0];
      c.createdAt = new Date(Math.min(first || now, now)).toISOString();
    }
    if(c.halfLife!==undefined && !(c.halfLife>0)) c.halfLife = null;
    // compounds saved without a half-life get the published figure for their name, once (if you clear it later,
    // it stays cleared)
    if(c.hlChecked !== true){
      c.hlChecked = true;
      if(!(c.halfLife > 0) && !c.blend){ const h = halfLifeFor(c.name); if(h){ c.halfLife = h[1]; hlFilled.push(c.name); } }
    }
    // 1.0.4 split the ventrogluteal site into upper and lower
    if(Array.isArray(c.sites)) c.sites = [...new Set(c.sites.flatMap(x=>/^Ventroglute [LR]$/.test(x) ? [__`Ventroglute upper ${x.slice(-1)}`, __`Ventroglute lower ${x.slice(-1)}`] : [x]))];
    if(!Array.isArray(c.pauses)) c.pauses = [];
    if(!Array.isArray(c.doseHistory)) c.doseHistory = c.dosePerInj>0 ? [{from: ymd(c.createdAt), dose: c.dosePerInj}] : [];
    normaliseCompound(c);
  });
  db.logs.forEach(l=>{
    if(l.unit!=null) l.unit = okUnit(l.unit);
    if(l.piece!=null && !Object.prototype.hasOwnProperty.call(PIECES, l.piece)) delete l.piece;
    if(l.slot!==0 && l.slot!==1) delete l.slot;
    if(typeof l.needle==='number') delete l.needle;
    if(l.labFix!=null && !(isObj(l.labFix) && +l.labFix.dose >= 0 && +l.labFix.strength > 0)) delete l.labFix;   // the dose as first logged, before a lab test corrected it      // twice-daily: logged from the morning (0) or night (1) reminder
    if(l.compoundName!=null) l.compoundName = String(l.compoundName).slice(0, 80);
    ['batch','barrel','needle'].forEach(k=>{ if(l[k]!=null){ if(typeof l[k]==='string' && l[k].trim()) l[k] = l[k].trim().slice(0, 40); else delete l[k]; } });
    if(l.react!=null){ const r = Array.isArray(l.react) ? [...new Set(l.react.filter(i=>SITE_ISSUES.some(x=>x[0]===i)))] : []; if(r.length) l.react = r; else delete l.react; }
    const c = db.compounds.find(c=>c.id===l.compoundId);
    if(c){
      if(!l.compoundName) l.compoundName = c.name;
      if(l.strength==null) l.strength = c.strength;
      if(l.unit==null) l.unit = c.unit;
    }
    if(l.volumeMl==null && l.strength) l.volumeMl = l.dose / l.strength;
  });
  if(db.settings) fixTimes(db.settings);
}

/* ================= Schedule engine ================= */
/* Pauses: [{from:'YYYY-MM-DD', to:'YYYY-MM-DD'|null}] — no doses from `from` up to (not including) `to`. */
function isPausedOn(c, d){ const k = ymd(d); return (c.pauses||[]).some(p=>k>=p.from && (!p.to || k<p.to)); }
function currentPause(c){ const k = ymd(new Date()); return (c.pauses||[]).find(p=>k>=p.from && (!p.to || k<p.to)) || null; }
function upcomingPause(c){ const k = ymd(new Date()); return (c.pauses||[]).filter(p=>p.from>k).sort((a,b)=>a.from<b.from?-1:1)[0] || null; }
/* Cycles. c.cycle = {start:'YYYY-MM-DD', days:N, unit:'weeks'|'days'} — doses only from start up to (not including)
   start+days. c.periods = earlier windows [{start|null, end|null, anchor?}] kept so past cycles (and the ongoing
   time before a first cycle) still count in history. c.ongoingFrom = when an ongoing run started after a cycle.
   No cycle and no periods = no limits (the normal ongoing schedule). */
const cycleEndOf = cy => ymd(addDays(parseYmd(cy.start), cy.days));
const cycleEnd = c => c.cycle ? cycleEndOf(c.cycle) : null;
function activeWindows(c){
  const w = (c.periods||[]).slice();
  if(c.cycle) w.push({start:c.cycle.start, end:cycleEnd(c), anchor:c.cycle.start});
  else if(w.length || c.ongoingFrom) w.push({start:c.ongoingFrom || null, end:null, anchor:c.ongoingFrom || null});
  return w;
}
function inCycle(c, d){
  const w = activeWindows(c); if(!w.length) return true;
  const k = ymd(d); return w.some(p=>(!p.start || k>=p.start) && (!p.end || k<p.end));
}
/* Every field a screen relies on gets a safe shape: enums to known values, dates to YYYY-MM-DD, counts to integers.
   (Backups can be edited by hand or crafted; anything odd is dropped rather than shown.) */
// a real calendar day (2026-13-45 would roll over into another date)
const okYmd = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(parseYmd(v)) && ymd(parseYmd(v)) === v;
/* reminder times: HH:MM, the morning from 4 am (a dose logged before 4 am counts for the night before) and the
   night after the morning */
const HM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function fixTimes(s){
  if(!HM_RE.test(s.morning || '')) s.morning = '08:00';
  if(!HM_RE.test(s.night || '')) s.night = '21:00';
  if(s.morning < '04:00') s.morning = '04:00';
  if(s.night <= s.morning) s.night = s.morning < '21:00' ? '21:00' : '23:59';
}
function normaliseCompound(c){
  c.name = String(c.name).slice(0, 80);
  const s = c.schedule;
  if(!isObj(s)) c.schedule = {type:'weekly', days:[]};
  else if(s.type==='interval') c.schedule = {type:'interval', every: Math.min(365, Math.max(1, +s.every || 7)), start: okYmd(s.start) ? s.start : null};
  else c.schedule = {type:'weekly', days: [...new Set((Array.isArray(s.days) ? s.days : []).map(Number))].filter(d=>Number.isInteger(d) && d>=0 && d<=6).sort()};
  if(c.cycle){
    const cy = c.cycle, days = Math.round(+cy.days);
    c.cycle = isObj(cy) && okYmd(cy.start) && days>=1 && days<=730 ? {start:cy.start, days, unit: cy.unit==='days' ? 'days' : 'weeks'} : null;
    if(!c.cycle) delete c.cycle;
  }
  c.periods = (Array.isArray(c.periods) ? c.periods : []).filter(isObj).map(p=>({start: okYmd(p.start) ? p.start : null, end: okYmd(p.end) ? p.end : null, ...(okYmd(p.anchor) ? {anchor:p.anchor} : {})}));
  if(c.ongoingFrom!=null && !okYmd(c.ongoingFrom)) c.ongoingFrom = null;
  c.pauses = c.pauses.filter(p=>isObj(p) && okYmd(p.from)).map(p=>({...p, from:p.from, to: okYmd(p.to) ? p.to : null}));
  c.doseHistory = c.doseHistory.filter(e=>isObj(e) && okYmd(e.from) && +e.dose>0).map(e=>({from:e.from, dose:+e.dose}));
  if(c.stock!=null){
    // sealed vials: {id, count, sizeMl, strength} for oil, {id, count, powderMg} for powder
    const pos = (v, max) => { v = +v; return v>0 && v<=max ? v : null; };
    c.stock = (Array.isArray(c.stock) ? c.stock : []).filter(isObj).map(x=>({
      id: typeof x.id==='string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : uid(),
      count: Math.min(999, Math.max(0, Math.round(+x.count) || 0)),
      sizeMl: pos(x.sizeMl, 10000), strength: pos(x.strength, MAX_STRENGTH), powderMg: pos(x.powderMg, MAX_STRENGTH),
      price: pos(x.price, 1000000), expiry: okYmd(x.expiry) ? x.expiry : null, batch: typeof x.batch==='string' ? x.batch.trim().slice(0, 40) : '',
      ...(cleanTested(x.tested) ? {tested: cleanTested(x.tested)} : {})
    })).filter(x=>x.powderMg || (x.sizeMl && x.strength)).slice(0, 20);
    pruneStock(c);
  }
  if(isObj(c.vial)){
    const v = c.vial;
    if(v.price!=null && !(+v.price>0 && +v.price<=1000000)) delete v.price;
    if(v.expiry!=null && !okYmd(v.expiry)) delete v.expiry;
    if(v.batch!=null) v.batch = String(v.batch).trim().slice(0, 40);
    if(v.tested!=null){ const t = cleanTested(v.tested); if(t) v.tested = t; else delete v.tested; }
  } else if(c.vial!=null) c.vial = null;
  if(c.orderedAt!=null && !okYmd(c.orderedAt)) delete c.orderedAt;
  if(c.blend!=null){
    const parts = (Array.isArray(c.blend) ? c.blend : []).filter(isObj).map(p=>({name: String(p.name||'').trim().slice(0, 60), amt: +p.amt,
      ...(+p.halfLife > 0 && +p.halfLife <= 400 ? {halfLife: +p.halfLife} : {})})).filter(p=>p.name && p.amt > 0 && p.amt <= MAX_STRENGTH).slice(0, 8);
    // each part has its own half-life, so a single one on the compound would never be used
    if(parts.length >= 2 && c.form !== 'oral'){ c.blend = parts; delete c.halfLife; } else delete c.blend;
  }
  if(c.needleG!=null){ if(typeof c.needleG==='string' && c.needleG.trim()) c.needleG = c.needleG.trim().slice(0, 30); else delete c.needleG; }
  if(c.stockOnly !== true) delete c.stockOnly;
  if(c.syringe!=null && (isOral(c) || !Object.prototype.hasOwnProperty.call(SYRINGES, c.syringe))) delete c.syringe;
}
/* A lab test result on a vial or a sealed line: {label: the label strength (mg/mL, mg per tablet, or mg of powder
   in the vial), at: day tested, note}. The tested amount itself is the vial's strength (or powder) from then on. */
function cleanTested(t){
  if(!isObj(t) || !(+t.label > 0 && +t.label <= 1000000)) return null;
  return {label: +t.label, at: okYmd(t.at) ? t.at : null, note: typeof t.note==='string' ? t.note.slice(0, 80) : ''};
}
/* The vial as entered in the compound sheet. Its "opened" time is the baseline for stock: logs before it don't touch
   the amount left. Saving without changing the vial keeps that time; entering a new amount starts it now. */
function vialFromSheet(ex, sizeMl, remain){
  const remainingMl = remain>=0 && isFinite(remain) ? Math.min(remain, sizeMl) : sizeMl;
  const old = ex && ex.vial;
  const same = old && Math.abs((+old.sizeMl||0) - sizeMl) < 1e-9 && Math.abs(round(+old.remainingMl||0, 3) - round(remainingMl, 3)) < 1e-6;
  if(same) return {...old};                                          // untouched: keep it exactly (with or without an opened time)
  const v = {sizeMl, remainingMl, openedAt: new Date().toISOString()};
  // the same vial with its amount corrected keeps its price, expiry and batch
  if(old && Math.abs((+old.sizeMl||0) - sizeMl) < 1e-9) ['price','expiry','batch','tested'].forEach(k=>{ if(old[k]!=null && old[k]!=='') v[k] = old[k]; });
  return v;
}
/* where the current cycle is today: {state:'before'|'active'|'done', week, weeks, day, days, start, end, lastDay} */
function cycleState(c, now=new Date()){
  if(!c.cycle) return null;
  const k = ymd(now), end = cycleEnd(c), start = c.cycle.start;
  const day = diffDays(now, parseYmd(start));
  return { state: k<start ? 'before' : k>=end ? 'done' : 'active', start, end, lastDay: ymd(addDays(parseYmd(end), -1)),
    day: day+1, days: c.cycle.days, week: Math.floor(day/7)+1, weeks: Math.ceil(c.cycle.days/7), unit: c.cycle.unit || 'weeks' };
}
function cycleDoses(c, cy){ const o = occurrences(c, parseYmd(cy.start), addDays(parseYmd(cycleEndOf(cy)), -1)); return o; }
function cycleLengthText(cy){ const n = Math.round(+cy.days) || 0; return cy.unit==='days' || n%7 ? `${n} ${__p(n,'day','days')}` : `${n/7} ${__p(n/7,'week','weeks')}`; }
function cycleNote(c){
  const cy = cycleState(c); if(!cy) return '';
  if(cy.state==='before') return __` · Cycle starts ${escV(fmtShort(parseYmd(cy.start)))}`;
  if(cy.state==='done') return __` · Cycle ended ${escV(fmtShort(parseYmd(cy.lastDay)))}`;
  const left = diffDays(parseYmd(cy.lastDay), new Date());     // days until the cycle's last day
  return ` · ${cy.unit==='days' || cy.days%7 ? __`Day ${escV(cy.day)} of ${escV(cy.days)}` : __`Week ${escV(cy.week)} of ${escV(cy.weeks)}`}${left<=7 ? ` · ${left<=0 ? __('last day') : left===1 ? __('ends tomorrow') : __`ends in ${left}d`}` : ''}`;
}
/* Dose history: [{from:'YYYY-MM-DD', dose:mg}] — the planned dose per injection from that date on. */
function doseOn(c, d){
  const h = (c.doseHistory||[]).slice().sort((a,b)=>a.from<b.from?-1:1);
  if(!h.length) return c.dosePerInj || null;
  const k = ymd(d);
  let cur = h[0].dose;
  for(const e of h) if(e.from<=k) cur = e.dose;
  return cur;
}
function nextDoseChange(c){ const k = ymd(new Date()); return (c.doseHistory||[]).filter(e=>e.from>k).sort((a,b)=>a.from<b.from?-1:1)[0] || null; }
function syncDoses(){ db.compounds.forEach(c=>{ if(c.doseHistory && c.doseHistory.length) c.dosePerInj = doseOn(c, new Date()); }); }

/* morning or night for a timeline entry (twice-daily compounds have a slot per dose) */
const slotTime = (c, t) => t && t.slot===1 ? 'night' : t && t.slot===0 ? 'morning' : (c.time==='night' ? 'night' : 'morning');
function perWeek(c){
  const s = c.schedule;
  if(!s || c.stockOnly) return 0;                 // stock-only: its schedule is kept for later but nothing is planned
  if(s.type==='interval') return s.every>0 ? 7/s.every * perDay(c) : 0;
  return (s.days||[]).length * perDay(c);
}
function hasSchedule(c){ return perWeek(c) > 0; }

/* Scheduled dose days for compound c between from and to (inclusive), as midnight Dates. */
function occurrences(c, from, to){
  const out = [], s = c.schedule, a = dayStart(from), b = dayStart(to);
  if(!s || c.stockOnly || b < a) return out;
  if(s.type==='interval'){
    if(!(s.every>0) || !s.start) return out;
    // each cycle counts its doses from its own first day; outside cycles the schedule's first dose is the anchor
    const wins = activeWindows(c);
    const segs = wins.length ? wins.map(p=>({anchor:p.anchor || s.start, from:p.start ? parseYmd(p.start) : null, to:p.end ? addDays(parseYmd(p.end), -1) : null}))
      : [{anchor:s.start, from:null, to:null}];
    const seen = new Set();
    segs.forEach(g=>{
      const start = parseYmd(g.anchor);
      const lo = g.from && g.from > a ? g.from : a, hi = g.to && g.to < b ? g.to : b;
      if(hi < lo) return;
      let k = Math.max(0, Math.ceil((diffDays(lo, start) - 1e-9) / s.every));
      const lim = Math.ceil((diffDays(hi, lo) + 2) / s.every) + 2;   // scanning from the schedule's start can be years
      for(let guard=0; guard<lim; guard++, k++){
        const d = dayStart(addDays(start, Math.floor(k*s.every + 1e-9)));   // dayStart: where DST starts at midnight, days begin at 01:00
        if(d > hi) break;
        if(d >= lo && !seen.has(+d)){ seen.add(+d); out.push(d); }
      }
    });
    out.sort((x,y)=>x-y);
    return out.filter(d=>!isPausedOn(c, d));
  }
  const days = s.days || [];
  if(!days.length) return out;
  for(let d = new Date(a); d <= b; d = dayStart(addDays(d,1))) if(days.includes(d.getDay())) out.push(dayStart(d));
  return out.filter(d=>!isPausedOn(c, d) && inCycle(c, d));
}
function nextOccurrence(c, after){
  const o = occurrences(c, addDays(after,1), addDays(after, 60));
  return o[0] || null;
}

/* Match logs to scheduled days. Each log covers one scheduled dose, and can be up to a day early.
   Returns [{day, status:'taken'|'skipped'|'missed'|'due'|'planned', log}] for the requested range. */
const _tlCache = new Map();   // cleared on every render() and save(): timeline() is called many times per screen
function timeline(c, from, to){
  const key = c.id + '|' + (+from) + '|' + (+to);
  const hit = _tlCache.get(key);
  if(hit && hit.c === c) return hit.res;
  const res = timelineCalc(c, from, to);
  _tlCache.set(key, {c, res});
  return res;
}
/* The matching always starts where the schedule does (when the compound was added, or the last schedule change),
   whatever range is asked for, so the same day gets the same answer from every screen. In two passes:
   1. a log on a scheduled day covers that day's dose;
   2. then, dose by dose from the oldest, one still uncovered takes a spare log from the day before it (taken early)
      or, failing that, the first spare one before the next dose (taken late). Going oldest first, a missed dose gets
      a spare log before the next dose can count it as early, and doses still to come never change the ones before
      them. A log on a dose day only counts as early for the next dose if it's a second log that day: the first one
      went to its own day in pass 1. */
const _tlFull = new Map();
function timelineMatch(c, to){
  const today = dayStart(new Date());
  const added = dayStart(c.createdAt || today), since = c.scheduleSince ? dayStart(parseYmd(c.scheduleSince)) : null;
  // from a schedule change (or a parked compound put back in use) the old schedule's logs stay with it: the first dose
  // can't be covered by one from the day before. From when the compound was added it can: its first dose taken the
  // day before and logged afterwards, dated then.
  const fromChange = !!since && since >= added;
  const created = fromChange ? since : added;
  const end = dayStart(new Date(Math.max(+dayStart(to), +today)));
  const key = c.id + '|' + (+created) + '|' + (fromChange ? 1 : 0) + '|' + (+end);
  const hit = _tlFull.get(key);
  if(hit && hit.c === c && hit.idx === _logIdx) return hit.res;
  const occ = occurrences(c, created, end);
  const early = fromChange ? +created : +dayStart(addDays(created, -1));
  // a dose logged before 4 am belongs to the day before (last night's dose, taken after midnight)
  const logs = (logsByCompound().get(c.id) || []).map(e=>({l:e.l, day:dayStart(new Date(+e.t - 4*3600e3))}))
    .filter(x=>+x.day >= early && x.day <= today)
    .sort((x,y)=>x.day-y.day || x.l.date.localeCompare(y.l.date));
  const byDay = new Map();
  logs.forEach(x=>{ const k = +x.day; if(!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(x); });
  const used = new Set();
  const take = k => { const a = byDay.get(k); if(!a) return null; const x = a.find(y=>!used.has(y.l.id)); if(x) used.add(x.l.id); return x || null; };
  const match = new Array(occ.length).fill(null);
  if(perDay(c) === 2){
    // twice a day: a log from the morning or night reminder fills that dose; others fill what's left, first log first
    // (no early matching)
    const res = [];
    occ.forEach(d=>{
      const ls = (byDay.get(+d) || []).slice().sort((a,b)=>new Date(a.l.date)-new Date(b.l.date));
      const slots = [null, null];
      ls.forEach(x=>{ if((x.l.slot===0 || x.l.slot===1) && !slots[x.l.slot]) slots[x.l.slot] = x; });
      const rest = ls.filter(x=>!slots.includes(x));
      for(let slot=0; slot<2; slot++){
        if(!slots[slot]) slots[slot] = rest.shift() || null;
        const m = slots[slot];
        const status = m ? (m.l.skipped ? 'skipped' : 'taken') : d < today ? 'missed' : +d===+today ? 'due' : 'planned';
        res.push({day:d, slot, status, log: m ? m.l : null});
      }
    });
    _tlFull.set(key, {c, idx:_logIdx, res});
    return res;
  }
  // 1. same day
  occ.forEach((d,i)=>{ match[i] = take(+d); });
  // 2. oldest first: a day early, or late up to the day before the next dose (the last one in the range still ends
  //    where the next real dose begins)
  occ.forEach((d,i)=>{
    if(match[i]) return;
    if(!(fromChange && +d === +created)) match[i] = take(+dayStart(addDays(d,-1)));   // dayStart: where DST starts at midnight, days begin at 01:00
    if(match[i]) return;
    const next = occ[i+1] || nextOccurrence(c, d) || addDays(d, 60);
    for(let k = dayStart(addDays(d,1)); k < next && k <= today; k = dayStart(addDays(k,1))){
      const x = take(+k); if(x){ match[i] = x; break; }
    }
  });
  const res = occ.map((d,i)=>{
    const m = match[i];
    const status = m ? (m.l.skipped ? 'skipped' : 'taken') : d < today ? 'missed' : +d===+today ? 'due' : 'planned';
    return {day:d, status, log: m ? m.l : null};
  });
  _tlFull.set(key, {c, idx:_logIdx, res});
  return res;
}
function timelineCalc(c, from, to){
  const a = dayStart(from), b = dayStart(to);
  return timelineMatch(c, to).filter(t=>t.day >= a && t.day <= b);
}

function statusFor(c){
  const today = dayStart(new Date());
  if(!hasSchedule(c)) return {label:__('No schedule'), cls:'tag-muted', due:false};
  const pz = currentPause(c);
  if(pz) return {label: pz.to ? __`Paused until ${fmtShort(parseYmd(pz.to))}` : __('Paused'), cls:'tag-muted', due:false, paused:true};
  const cy = cycleState(c);
  const tl = timeline(c, addDays(today,-60), today);
  const todayItems = tl.filter(t=>+t.day===+today);
  const todayItem = todayItems.find(t=>t.status==='due') || todayItems.find(t=>t.status==='taken') || todayItems[0];
  const twice = todayItems.length === 2, doneToday = todayItems.filter(t=>t.status==='taken' || t.status==='skipped').length;
  // missed doses since the last one taken (skipping one on purpose doesn't hide the others)
  let missed = 0; const missedDays = [];
  for(let i=tl.length-1;i>=0;i--){
    const t = tl[i];
    if(t.status==='taken') break;
    if(t.status==='missed'){ missed++; missedDays.push(ymd(t.day)); }
  }
  if(cy && cy.state==='done'){
    // doses missed at the end of a cycle stay visible for a few days, then the cycle just shows as finished
    if(missed && diffDays(today, parseYmd(cy.end)) < 3) return {label:__`${missed} missed · cycle ended`, cls:'tag-late', due:true, missed, missedDays};
    return {label:__`Cycle finished ${fmtShort(parseYmd(cy.lastDay))}`, cls:'tag-muted', due:false, finished:true};
  }
  const next = nextOccurrence(c, today);
  const nextIn = next ? diffDays(next, today) : null;
  const lastOfCycle = cy && cy.state==='active' && !next;
  if(todayItem && todayItem.status==='due'){
    // twice a day with the morning dose done: the night one waits until later in the day
    if(twice && doneToday===1 && !nightReady(todayItems)){
      if(missed) return {label:__`${missed} missed · night dose later`, cls:'tag-late', due:true, missed, missedDays, waitNight:true};
      return {label:__('Morning done · night later'), cls:'tag-ok', due:false, waitNight:true};
    }
    const when = twice ? (doneToday ? (todayItems[0].status==='due' ? __('morning') : __('night')) : __('morning and night')) : c.time==='night' ? __('night') : __('morning');
    return {label: missed ? __`Due today · ${missed} missed` : lastOfCycle ? __('Due today · last of cycle') : __`Due today · ${when}`, cls: missed?'tag-late':'tag-due', due:true, dueToday:true, missed, missedDays};
  }
  if(missed) return {label:__`${missed} missed`, cls:'tag-late', due:true, missed, missedDays};
  const nextTxt = nextIn!=null ? __`next in ${nextIn}d` : lastOfCycle ? __('cycle complete') : __('none planned');
  if(todayItem && todayItem.status==='taken') return {label:__`Done · ${nextTxt}`, cls:'tag-ok', due:false};
  if(todayItem && todayItem.status==='skipped') return {label:__`Skipped · ${nextTxt}`, cls:'tag-muted', due:false};
  if(nextIn==null && lastOfCycle) return {label:__`No more doses · ends ${fmtShort(parseYmd(cy.lastDay))}`, cls:'tag-muted', due:false};
  if(nextIn==null && cy && cy.state==='before') return {label:__`Cycle starts ${fmtShort(parseYmd(cy.start))}`, cls:'tag-muted', due:false};
  if(nextIn==null) return {label:__('Nothing planned'), cls:'tag-muted', due:false};
  return {label: nextIn===1 ? __('Due tomorrow') : __`Due in ${nextIn}d`, cls:'tag-ok', due:false};
}

/* the night dose of a twice-daily compound can be taken 6 h after the morning one, or from 3 h before the night reminder */
function nightReady(todayItems){
  const first = todayItems.find(t=>t.slot===0 && t.log);
  if(!first) return true;
  const now = new Date(), [h,m] = hm(db.settings.night), at = new Date(now); at.setHours(h, m, 0, 0);
  return now - new Date(first.log.date) >= 6*3600e3 || now >= new Date(+at - 3*3600e3);
}
function scheduleLabel(c){
  const s = c.schedule;
  if(!hasSchedule(c)) return __('No schedule');
  const t = perDay(c)===2 ? __('morning and night') : c.time==='night' ? __('night') : __('morning');
  if(s.type==='interval'){
    const e = s.every;
    const name = e===1 ? __('Every day') : e===2 ? __('Every other day') : __`Every ${e} days`;
    return `${name} · ${t}`;
  }
  const days = s.days.slice().sort((a,b)=>DOW_ORDER.indexOf(a)-DOW_ORDER.indexOf(b));
  if(days.length===7) return __`Every day · ${t}`;
  return `${days.map(d=>DOW[d]).join(', ')} · ${t}`;
}

/* ================= Stock & sites ================= */
function plannedVol(c){ return (c.dosePerInj>0 && c.strength>0) ? c.dosePerInj / c.strength : null; }
function stockInfo(c){
  if(!c.vial || !(c.vial.sizeMl>0)) return null;
  const rem = Math.max(0, c.vial.remainingMl ?? c.vial.sizeMl);
  const pv = plannedVol(c);
  const dosesLeft = pv ? Math.floor(rem/pv + 1e-9) : null;
  const pct = Math.min(1, rem / c.vial.sizeMl);
  const low = (dosesLeft!==null && dosesLeft <= (db.settings.lowStockDoses ?? 3)) || pct < 0.1;
  return {rem, pct, dosesLeft, low};
}
/* when: the dose's date. Doses from before the current vial was opened belong to an earlier vial and don't change it. */
/* whether a dose at `when` came out of the open vial (or bottle), not an earlier one. Compared to the minute: log
   times from the time picker have no seconds, so a dose logged straight after "Start new vial" comes off the new vial. */
const fromOpenVial = (c, when) => !(when && c && c.vial && c.vial.openedAt && +new Date(when) < Math.floor(+new Date(c.vial.openedAt)/60000)*60000);
function adjustStock(compoundId, deltaMl, when){
  const c = db.compounds.find(c=>c.id===compoundId);
  if(!c || !c.vial || !(c.vial.sizeMl>0) || !isFinite(deltaMl)) return;
  if(!fromOpenVial(c, when)) return;
  const was = c.vial.remainingMl ?? c.vial.sizeMl;
  c.vial.remainingMl = Math.max(0, Math.min(c.vial.sizeMl, round(was + deltaMl, 3)));
  return was - c.vial.remainingMl;           // what really came out
}
/* A dose bigger than what was left empties the vial: the log keeps what really came out (took), so deleting or editing
   it puts that back and not more. */
function takeDose(l){ const got = adjustStock(l.compoundId, -(l.volumeMl||0), l.date); if(got!=null && got < (l.volumeMl||0) - 0.0015) l.took = round(Math.max(0, got), 3); else delete l.took; }
const tookOf = l => l.took!=null && +l.took >= 0 ? +l.took : (l.volumeMl||0);
function putDoseBack(l){ adjustStock(l.compoundId, tookOf(l), l.date); }
/* What a dose came out of and went in with, kept on the log so a site reaction can be traced back later: the open
   vial's (or bottle's) batch, and the syringe and needle set on the compound when it was logged. */
function logStamp(c, when){
  if(!c) return {};
  const o = {};
  // a dose dated before this vial was opened came out of an earlier one (the same rule as adjustStock)
  const earlier = !fromOpenVial(c, when);
  if(c.vial && c.vial.sizeMl > 0 && c.vial.batch && !earlier) o.batch = c.vial.batch;
  if(!isOral(c)){ if(c.barrel) o.barrel = c.barrel; if(c.needleG) o.needle = c.needleG; }
  return o;
}
/* ---------- Supplies: needles, syringes, swabs, bacteriostatic water and the sharps bin ----------
   db.supplies = [{id, kind, name, count, perInj, lowAt, capacity?, fill?}]. Each injection you log takes perInj off
   the count (0 = counted by hand), and goes into the sharps bin (fill, out of capacity injections; count is the
   spare bins). What a dose took is kept on the log (l.sup) so deleting or undoing it puts exactly that back.
   Doses logged more than 2 days after they happened don't touch supplies: they were used long ago. */
const SUPPLY_KINDS = {
  needle:  {name:__('Injection needles'), perInj:1, lowAt:10, unit:['needle','needles']},
  draw:    {name:__('Drawing needles'), perInj:1, lowAt:10, unit:['needle','needles']},
  syringe: {name:__('Syringes'), perInj:1, lowAt:10, unit:['syringe','syringes']},
  swab:    {name:__('Alcohol swabs'), perInj:1, lowAt:20, unit:['swab','swabs']},
  water:   {name:__('Bacteriostatic water'), perInj:0, lowAt:1, unit:['vial','vials']},
  sharps:  {name:__('Sharps bin'), perInj:0, lowAt:0, unit:['spare bin','spare bins'], capacity:100},
  other:   {name:__('Other'), perInj:0, lowAt:0, unit:['item','items']}
};
function normaliseSupplies(list){
  const int = (v, lo, hi, d) => { v = Math.round(+v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  return (Array.isArray(list) ? list : []).filter(isObj).map(x=>{
    const kind = Object.prototype.hasOwnProperty.call(SUPPLY_KINDS, x.kind) ? x.kind : 'other', K = SUPPLY_KINDS[kind];
    const o = {id: typeof x.id==='string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : uid(), kind,
      name: (typeof x.name==='string' && x.name.trim() ? x.name.trim() : K.name).slice(0, 40),
      count: int(x.count, 0, 99999, 0), perInj: int(x.perInj, 0, 5, K.perInj), lowAt: int(x.lowAt, 0, 9999, K.lowAt)};
    if(kind==='sharps'){ o.capacity = int(x.capacity, 5, 2000, K.capacity); o.fill = int(x.fill, 0, o.capacity, 0); o.perInj = 0; }
    return o;
  }).slice(0, 30);
}
const supUnit = (x, n) => { const u = SUPPLY_KINDS[x.kind].unit; return __p(n, u[0], u[1]); };
const isInjLog = l => !!l && !l.skipped && !l.piece && (+l.volumeMl > 0 || !!l.site);
function useSupplies(l){
  if(!db.supplies || !db.supplies.length || !isInjLog(l) || Date.now() - new Date(l.date) > 2*DAY) return;
  const sup = {};
  db.supplies.forEach(x=>{
    if(x.kind==='sharps'){ if(x.fill < x.capacity){ x.fill++; sup[x.id] = 1; } return; }
    const n = Math.min(x.perInj, x.count); if(n > 0){ x.count -= n; sup[x.id] = n; }
  });
  if(Object.keys(sup).length) l.sup = sup;
}
function returnSupplies(l){
  if(!l || !isObj(l.sup)) return;
  Object.entries(l.sup).forEach(([id, n])=>{ const x = (db.supplies||[]).find(s=>s.id===id); n = Math.round(+n) || 0; if(!x || n <= 0) return;
    if(x.kind==='sharps') x.fill = Math.max(0, x.fill - n); else x.count = Math.min(99999, x.count + n); });
  delete l.sup;
}
/* injections a week across the injectables in your protocol (for how long supplies last) */
const injectionsPerWeek = () => db.compounds.filter(c=>inProtocol(c) && !isOral(c) && !currentPause(c)).reduce((t, c)=>t + perWeek(c), 0);
function supplyState(x){
  if(x.kind==='sharps'){ const pct = x.fill / x.capacity, low = pct >= 0.9;
    return {low, text: __`${Math.round(pct*100)}% full (${x.fill} of about ${x.capacity} injections)${x.count ? ` · ${x.count} ${supUnit(x, x.count)}` : ''}`, alert: low ? (x.fill >= x.capacity ? __('full') : __('nearly full')) + (x.count ? '' : __(', and no spare bin')) : ''}; }
  const pw = injectionsPerWeek(), weeks = x.perInj > 0 && pw > 0 ? x.count / x.perInj / pw : null;
  const low = x.lowAt > 0 ? x.count <= x.lowAt : weeks != null && weeks < 2;
  return {low, weeks, text: `${x.count} ${supUnit(x, x.count)}${weeks!=null ? __` · about ${weeks < 2 ? `${Math.floor(weeks*7)} ${__p(Math.floor(weeks*7),'day','days')}` : __`${Math.floor(weeks)} weeks`}` : ''}`, alert: low ? __`${x.count} left` : ''};
}
function suppliesHtml(){
  const list = db.supplies || [];
  let h = `<div class="section-label">${__`Supplies`}</div>`;
  if(!list.length) return h + `<div class="card"><p class="small muted" style="margin:0 0 10px">${__`Needles, syringes, swabs, bacteriostatic water and your sharps bin. Each injection you log takes them off, and you get a warning before you run out.`}</p><button class="btn btn-outline btn-block" data-action="supply-add">${__`Add supplies`}</button></div>`;
  return h + `<div class="card" style="padding-top:2px; padding-bottom:2px">${list.map(x=>{ const st = supplyState(x);
    return `<div class="list-item tap-row" data-action="supply-edit" data-id="${esc(x.id)}"><div class="list-main"><div class="list-title">${escV(x.name)}</div>
      <div class="list-sub">${escV(st.text)}${x.kind!=='sharps' ? (x.perInj ? __` · ${x.perInj} per injection` : __(' · counted by hand')) : ''}</div></div>${st.low ? `<span class="tag tag-late">${x.kind==='sharps' ? __('Nearly full') : __('Low')}</span>` : ''}</div>`; }).join('')}</div>
    <button class="btn btn-outline btn-block" data-action="supply-add" style="margin-top:8px">${__`Add supplies`}</button>`;
}
function suppliesAlertHtml(){
  const low = (db.supplies||[]).map(x=>({x, st:supplyState(x)})).filter(o=>o.st.low);
  if(!low.length) return '';
  return `<div class="alert"><span class="alert-code">${__`SUPPLIES · ${escV(low.map(o=>o.x.name.toUpperCase()).join(', '))}`}</span>
    <div>${low.map(o=>`${esc(o.x.name)}: ${esc(o.st.alert)}`).join('. ')}.</div>
    <div class="foot-btns"><button class="btn btn-outline" data-action="go-stock">${__`Open Stock`}</button></div></div>`;
}
function openSupplySheet(id){
  const ex = id ? (db.supplies||[]).find(x=>x.id===id) : null;
  const have = new Set((db.supplies||[]).map(x=>x.kind));
  let kind = ex ? ex.kind : (['needle','syringe','swab','sharps','draw','water'].find(k=>!have.has(k)) || 'other');
  const K = () => SUPPLY_KINDS[kind];
  openSheet(`<h2>${ex ? escV(ex.name) : __('Add supplies')}</h2>
    ${ex ? '' : `<div class="field"><span class="field-label">${__`What`}</span>${segHtml('suKind', Object.entries(SUPPLY_KINDS).map(([k, v])=>[k, esc(v.name)]), kind)}</div>`}
    <div class="field"><label for="suName">${__`Name`}</label><input id="suName" maxlength="40" autocomplete="off" value="${esc(ex ? ex.name : K().name)}"></div>
    <div class="field"><label for="suCount" id="suCountL"></label><input id="suCount" type="number" inputmode="numeric" min="0" max="99999" step="1" value="${esc(ex ? ex.count : '')}"></div>
    <div id="suNotSharps">
      <div class="field"><span class="field-label">${__`Each injection uses`}</span>${segHtml('suPer', [['0',__('None (I count them)')],['1','1'],['2','2']], String(ex ? Math.min(2, ex.perInj) : K().perInj))}</div>
      <div class="field"><label for="suLow">${__`Warn me when this many are left`}</label><input id="suLow" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${esc(ex ? ex.lowAt : K().lowAt)}"><div class="hint">${__`0 means warn when less than two weeks' worth is left.`}</div></div>
    </div>
    <div id="suSharps">
      <div class="field"><label for="suCap">${__`A bin holds about this many injections`}</label><input id="suCap" type="number" inputmode="numeric" min="5" max="2000" step="1" value="${esc(ex && ex.capacity || 100)}"><div class="hint">${__`A 1-litre bin holds roughly 100 needles and small syringes. You're warned at 90% full.`}</div></div>
      ${ex && ex.kind==='sharps' ? `<div class="calc" style="margin-bottom:12px">${__`This bin: ${escV(supplyState(ex).text)}`}<br><button type="button" class="btn btn-outline" id="suSwap" style="margin-top:8px; width:100%">${__`I've started a new bin`}</button></div>` : ''}
    </div>
    <div class="sheet-actions"><button class="btn btn-block" id="suSave">${ex ? __('Save') : __('Add')}</button><div class="form-err" id="suErr" role="alert" style="margin-top:6px; min-height:0"></div></div>
    ${ex ? `<button class="btn btn-danger btn-block" style="margin-top:10px" id="suDel">${__`Remove`}</button>` : ''}`);
  const f = i => document.getElementById(i);
  const apply = () => { const sh = kind==='sharps'; f('suNotSharps').hidden = sh; f('suSharps').hidden = !sh;
    f('suCountL').textContent = sh ? __('Spare bins (not counting the one in use)') : __`How many ${K().unit[1]} you have`; };
  if(!ex) bindSeg('suKind', v=>{ const old = K(); kind = v; if(!f('suName').value.trim() || f('suName').value.trim()===old.name) f('suName').value = K().name;
    document.querySelectorAll('#suPer .opt').forEach(o=>{ const on = o.dataset.v===String(K().perInj); o.classList.toggle('active', on); o.setAttribute('aria-pressed', String(on)); });
    f('suLow').value = K().lowAt; apply(); });
  apply();
  if(f('suSwap')) f('suSwap').addEventListener('click', ()=>{ ex.fill = 0; if(ex.count > 0) ex.count--; save(); closeSheet(); render(); toast(ex.count ? __`New bin started. ${ex.count} ${supUnit(ex, ex.count)} left.` : __('New bin started')); });
  f('suSave').addEventListener('click', ()=>{
    const err = f('suErr'); err.textContent = '';
    const name = f('suName').value.trim(), count = num(f('suCount').value);
    if(!name) return err.textContent = __('Enter a name.');
    if(!(count >= 0 && count <= 99999 && Number.isInteger(count))) return err.textContent = kind==='sharps' ? __('Enter how many spare bins you have (0 is fine).') : __('Enter how many you have, as a whole number.');
    const o = {...(ex || {id:uid(), fill:0}), kind, name, count, perInj: kind==='sharps' ? 0 : +(segVal('suPer') || 0), lowAt: kind==='sharps' ? 0 : Math.max(0, Math.round(num(f('suLow').value) || 0))};
    if(kind==='sharps'){ const cap = Math.round(num(f('suCap').value)); if(!(cap >= 5 && cap <= 2000)) return err.textContent = __('Enter how many injections a bin holds (5 to 2000).'); o.capacity = cap; }
    const clean = normaliseSupplies([o])[0];
    db.supplies = ex ? db.supplies.map(x=>x.id===ex.id ? clean : x) : (db.supplies||[]).concat([clean]);
    save(); closeSheet(); render(); toast(ex ? __('Saved') : __`${clean.name} added`);
  });
  if(ex) f('suDel').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to remove'), ()=>{ db.supplies = db.supplies.filter(x=>x.id!==ex.id); save(); closeSheet(); render(); toast(__`${ex.name} removed`); }));
}
/* ---------- Stock: the open vial plus sealed vials on hand (c.stock) ---------- */
const stockLines = c => Array.isArray(c.stock) ? c.stock : [];
const stockTracked = c => stockLines(c).length > 0;
/* sealed lines that are used up (count 0) go, except the last one left: it keeps the compound's stock tracked so
   "no sealed vials left" can still be said, and shows as "used up" */
function pruneStock(c){
  if(!Array.isArray(c.stock)) return;
  const live = c.stock.filter(x=>x.count > 0);
  c.stock = live.length ? live : c.stock.slice(-1);
  if(!c.stock.length) delete c.stock;
}
const sealedCount = c => stockLines(c).reduce((n,x)=>n + x.count, 0);
const isPowder = c => c.form==='powder';
function sealedMg(c, x){ return isPowder(c) ? (+x.powderMg || 0) : (+x.sizeMl || 0) * (+x.strength || 0); }
function lineLabel(c, x){ return isPowder(c) ? __`${round(x.powderMg,3)} ${sU(c)} powder` : isOral(c) ? __`${round(x.sizeMl,2)} ${pieceW(c, x.sizeMl)} · ${fmtAmt(x.strength, c.unit)} each` : __`${round(x.sizeMl,2)} mL · ${round(x.strength,3)} ${sU(c)}/mL`; }
function strengthLabel(c){ return isPowder(c) ? __`Powder${c.blend ? __(' blend') : ''}, mixed to ${round(c.strength,3)} ${sU(c)}/mL` : strengthText(c); }
/* totals: whole numbers with thousands separators once they're big enough */
function fmtStock(mg, unit){ const v = mg/uF(unit); const r = v>=10 ? Math.round(v) : round(v,1); return `${r.toLocaleString(LOC)} ${uL(unit)}`; }
/* expired vials don't count toward how long stock lasts, when to reorder or what it's worth */
const notExpired = k => !k || k >= ymd(new Date());
function onHand(c){
  const st = stockInfo(c);
  const openMg = st && notExpired(c.vial.expiry) ? st.rem * (+c.strength || 0) : 0;
  const good = stockLines(c).filter(x=>notExpired(x.expiry));
  const sealed = good.reduce((n,x)=>n + x.count * sealedMg(c, x), 0);
  return {openMg, sealedMg: sealed, totalMg: openMg + sealed, sealed: good.reduce((n,x)=>n + x.count, 0), expired: sealedCount(c) - good.reduce((n,x)=>n + x.count, 0)};
}
/* How far the stock on hand goes at the planned doses (dose changes, pauses and cycles included):
   {doses, last: date of the last dose it covers, short: date of the first dose it doesn't (null = covers all planned doses), spareMg} */
/* stock in the order it's used: the open vial or bottle, then sealed ones soonest expiry first (see byExpiry) */
function stockChunks(c){
  const st = stockInfo(c), out = [];
  if(st && notExpired(c.vial.expiry)) out.push({mg: st.rem * (+c.strength || 0), exp: c.vial.expiry || null});
  byExpiry(stockLines(c).filter(x=>x.count > 0 && notExpired(x.expiry))).forEach(x=>out.push({mg: x.count * sealedMg(c, x), exp: x.expiry || null}));
  return out.filter(x=>x.mg > 0);
}
function stockRunway(c){
  const today = dayStart(new Date());
  const chunks = stockChunks(c);
  // today's doses still to take, as the timeline sees them (a night dose logged after midnight belongs to yesterday)
  const leftToday = timeline(c, today, today).filter(t=>t.status==='due' || t.status==='planned').length;
  const per = perDay(c);
  const occ = occurrences(c, today, addDays(today, 730));
  if(!occ.length) return null;
  // stock that expires before a dose day can't be used for it (an expiry date is the last usable day)
  const usable = dk => chunks.filter(x=>!x.exp || x.exp >= dk);
  const leftOn = dk => usable(dk).reduce((t,x)=>t + x.mg, 0);
  const take = (dk, mg) => { for(const x of usable(dk)){ const u = Math.min(x.mg, mg); x.mg -= u; mg -= u; if(mg <= 1e-9) break; } };
  let n = 0, last = null;
  for(const d of occ){
    const dose = doseOn(c, d); if(!(dose>0)) continue;
    const times = +d===+today ? leftToday : per;     // doses already logged today don't need stock again
    const dk = ymd(d);
    for(let k=0; k<times; k++){
      if(leftOn(dk) + 1e-6 < dose) return {doses:n, last, short:d, spareMg:leftOn(dk)};
      take(dk, dose); n++; last = d;
    }
  }
  return n ? {doses:n, last, short:null, spareMg:leftOn(ymd(occ[occ.length-1])), horizon: occ[occ.length-1]} : null;
}
function runwayText(c, r){
  if(!r) return '';
  if(!r.doses) return __('not enough for the next dose');
  if(r.short){
    const days = diffDays(r.last, new Date());
    const when = fmtShortY(r.last);
    const span = days >= 140 ? __` · about ${Math.round(days/30.44)} months` : days >= 14 ? __` · ${Math.floor(days/7)} weeks` : '';
    return __`until ${when} · ${r.doses} ${__p(r.doses,'dose','doses')}${span}`;
  }
  const cy = cycleState(c);
  return cy && cy.state!=='done' ? __`the rest of the cycle${r.spareMg>0.5 ? __` · ${fmtStock(r.spareMg, c.unit)} spare` : ''}` : __('2 years or more');
}
/* money, in the currency symbol from Setup */
/* money as plain text (for textContent); fmtMoney is the same, escaped for HTML */
function moneyText(n){
  const cur = String(db.settings.currency || '$').slice(0, 4);
  const v = n >= 100 ? Math.round(n).toLocaleString(LOC) : __n(n.toFixed(2));
  return `${cur}${v}`;
}
function fmtMoney(n){ return esc(moneyText(n)); }
/* cost per mg: the open vial's price if it has one, otherwise the sealed vials' average */
function costPerMg(c){
  const v = c.vial;
  if(v && v.price>0 && v.sizeMl>0){ const mg = isPowder(c) ? (+c.powderMg || 0) : v.sizeMl * (+c.strength || 0); if(mg>0) return v.price / mg; }
  let money = 0, mg = 0;
  stockLines(c).forEach(x=>{ if(x.price>0){ const m = sealedMg(c, x); if(m>0){ money += x.price * Math.max(1, x.count); mg += m * Math.max(1, x.count); } } });
  return mg>0 ? money / mg : null;
}
/* planned mg per week, from the next four weeks of the schedule (dose changes, pauses and cycles included) */
function weeklyMg(c){
  const today = dayStart(new Date());
  const occ = occurrences(c, today, addDays(today, 27));
  return occ.reduce((t,d)=>t + (doseOn(c, d) || 0), 0) * perDay(c) / 4;
}
function costInfo(c){
  const ppm = costPerMg(c); if(ppm==null) return null;
  const week = weeklyMg(c) * ppm, oh = onHand(c);
  return {week, month: week * 52 / 12, value: oh.totalMg * ppm};
}
/* reorder: order by the day that leaves the delivery time before the stock runs out */
const leadDays = () => Math.min(120, Math.max(0, Math.round(+db.settings.leadDays) || 0));
function reorderInfo(c){
  if(!(c.vial || stockTracked(c)) || !hasSchedule(c)) return null;
  const r = stockRunway(c); if(!r || !r.short) return null;
  const by = dayStart(addDays(r.short, -leadDays()));
  const today = dayStart(new Date());
  const ordered = c.orderedAt && diffDays(today, parseYmd(c.orderedAt)) <= leadDays() + 14 ? c.orderedAt : null;
  return {by, due: by <= today, ordered, runway: r};
}
/* sealed vials (or the open one) expiring within 30 days */
function expiringSoon(c){
  const soon = ymd(addDays(new Date(), 30)), out = [];
  stockLines(c).forEach(x=>{ if(x.count>0 && x.expiry && x.expiry <= soon) out.push({line:x, expiry:x.expiry, count:x.count, batch:x.batch}); });
  if(c.vial && c.vial.expiry && c.vial.expiry <= soon && (c.vial.remainingMl ?? c.vial.sizeMl) > 0) out.push({open:true, expiry:c.vial.expiry, count:1, batch:c.vial.batch || ''});
  return out.sort((a,b)=>a.expiry<b.expiry?-1:1);
}
const expText = k => { const d = diffDays(parseYmd(k), dayStart(new Date())); return d < 0 ? __`expired ${fmtShort(parseYmd(k))}` : d === 0 ? __('expires today') : __`expires ${fmtShort(parseYmd(k))}`; };
function siteHistory(route){
  const last = {};
  SITES[route].forEach(s=>last[s]=null);
  db.logs.forEach(l=>{ if(l.site && l.site in last){ const t=+new Date(l.date); if(!last[l.site] || t>last[l.site]) last[l.site]=t; } });
  return last;
}
/* The sites a compound rotates through: the ones you picked, else the ones you've actually used
   (so it never pushes delts or quads on someone who only uses glutes), else all of them. */
function sitesFor(c){
  const route = c && c.route==='SubQ' ? 'SubQ' : 'IM';
  const all = SITES[route];
  if(c && Array.isArray(c.sites) && c.sites.filter(s=>all.includes(s)).length) return all.filter(s=>c.sites.includes(s));
  const used = new Set(db.logs.filter(l=>l.site && all.includes(l.site)).map(l=>l.site));
  return used.size >= 2 ? all.filter(s=>used.has(s)) : all;
}
function suggestSite(route, c){
  const last = siteHistory(route);
  const pool = c ? sitesFor(c) : SITES[route];
  // least recently used within your rotation; never-used first, in list order
  return pool.slice().sort((a,b)=>(last[a]||0)-(last[b]||0))[0];
}

/* ================= Body map =================
   Where each injection site sits on a simple front and back outline (viewBox 120 x 260 per view). Front view is
   drawn facing you, so the person's right side is on your left; the back view is as you'd see their back. */
const SITE_POS = {
  'Delt R':['front',30,50], 'Delt L':['front',90,50],
  'Abdomen R':['front',52,100], 'Abdomen L':['front',68,100],
  'Love handle R':['front',37,107], 'Love handle L':['front',83,107],
  'Ventroglute upper R':['front',37,123], 'Ventroglute upper L':['front',83,123],
  'Ventroglute lower R':['front',41,138], 'Ventroglute lower L':['front',79,138],
  'Quad R':['front',48,158], 'Quad L':['front',72,158],
  'Thigh R':['front',49,182], 'Thigh L':['front',71,182],
  'Lat L':['back',38,80], 'Lat R':['back',82,80],
  'Glute L':['back',47,138], 'Glute R':['back',73,138],
};
const BODY_SHAPES = `<circle cx="60" cy="20" r="13"/><rect x="54" y="30" width="12" height="12"/>
  <path d="M34 42 Q60 36 86 42 L92 52 L88 92 L85 120 Q60 130 35 120 L32 92 L28 52 Z"/>
  <path d="M31 45 L20 54 L14 100 L11 140 L20 141 L24 102 L32 66 Z"/><path d="M89 45 L100 54 L106 100 L109 140 L100 141 L96 102 L88 66 Z"/>
  <path d="M35 116 L60 123 L58 180 L56 248 L43 248 L39 182 Z"/><path d="M85 116 L60 123 L62 180 L64 248 L77 248 L81 182 Z"/>`;
/* rest state from days since last use: just used (0-2 days), resting (3-6), rested (7+ or never) */
function siteRest(t){
  if(!t) return {k:'rested', label:__('Not used yet'), days:null};
  const d = diffDays(new Date(), t);
  return d <= 2 ? {k:'recent', label: d===0 ? __('Used today') : d===1 ? __('Used yesterday') : __`Used ${d} days ago`, days:d}
       : d <= 6 ? {k:'resting', label:__`Used ${d} days ago`, days:d}
       : {k:'rested', label:__`Used ${d} days ago`, days:d};
}
const ROUTE_NAME = {IM:__('Intramuscular'), SubQ:__('Subcutaneous')};
const siteRoute = s => SITES.SubQ.includes(s) ? 'SubQ' : SITES.IM.includes(s) ? 'IM' : null;
/* the last use of every site, across every compound (a site needs rest whatever went into it) */
function siteLastUse(){
  const last = {};
  db.logs.forEach(l=>{ if(l.site && !l.skipped){ const t = +new Date(l.date); if(!last[l.site] || t > last[l.site]) last[l.site] = t; } });
  return last;
}
/* sites: [{name, rest, inRot, sug, sel}]  ->  front and back views side by side */
function bodyMapSvg(sites, opts={}){
  const views = ['front','back'].map(v=>{
    const here = sites.filter(x=>SITE_POS[x.name] && SITE_POS[x.name][0]===v);
    const dots = here.map(x=>{
      const [,cx,cy] = SITE_POS[x.name];
      const cls = ['bm-site', 'bm-'+x.rest.k, x.inRot ? '' : 'bm-out', x.sel ? 'bm-sel' : ''].join(' ');
      const label = `${__v(x.name)}: ${x.rest.label}${x.inRot ? '' : __(', not in your rotation')}${x.sug ? __(', suggested next') : ''}${x.sel ? __(', selected') : ''}`;
      return `<g class="${cls}" role="button" tabindex="0"${opts.pick ? '' : ' data-action="site-open"'} data-s="${esc(x.name)}" aria-label="${escV(label)}">
        <title>${escV(label)}</title><circle class="bm-hit" cx="${cx}" cy="${cy}" r="10"/>${x.sug ? `<circle class="bm-sug" cx="${cx}" cy="${cy}" r="10.5"/>` : ''}<circle class="bm-dot" cx="${cx}" cy="${cy}" r="6.5"/></g>`;
    }).join('');
    // which side is which: front view mirrors (their right on your left)
    const [lt, rt] = (v==='front' ? ['R','L'] : ['L','R']).map(__v);
    return `<figure class="bm-view"><svg viewBox="0 0 120 262" aria-hidden="false" role="group" aria-label="${__`${v==='front'?__('Front'):__('Back')} of the body`}">
      <g class="bm-outline">${BODY_SHAPES}</g><g class="bm-fill">${BODY_SHAPES}</g>
      <text x="6" y="258" class="bm-side">${lt}</text><text x="114" y="258" class="bm-side" text-anchor="end">${rt}</text>${dots}</svg>
      <figcaption>${v==='front'?__('Front'):__('Back')}</figcaption></figure>`;
  }).join('');
  return `<div class="bm">${views}</div>`;
}
const BM_HEAT_LEGEND = `<div class="bm-legend"><span><i class="bm-k-heat0"></i>${__`No reactions noted`}</span><span><i class="bm-k-heat1"></i>${__`Now and then`}</span><span><i class="bm-k-heat2"></i>${__`Often`}</span><span><i class="bm-k-heat3"></i>${__`Most times`}</span></div>`;
const BM_LEGEND = `<div class="bm-legend"><span><i class="bm-k-recent"></i>${__`Used in the last 2 days`}</span><span><i class="bm-k-resting"></i>${__`Resting (3–6 days)`}</span><span><i class="bm-k-rested"></i>${__`Rested (7+ days)`}</span><span><i class="bm-k-sug"></i>${__`Suggested next`}</span><span><i class="bm-k-out"></i>${__`Not in your rotation`}</span></div>`;
/* the injectable compounds the Sites view is about: the History filter's, else everything injected in your protocol */
function siteViewCompounds(){
  const inj = db.compounds.filter(c=>!isOral(c) && inProtocol(c));
  if(ui.histFilter && ui.histFilter!=='all' && ui.histFilter!=='removed'){ const c = db.compounds.find(x=>x.id===ui.histFilter); return c && !isOral(c) ? [c] : []; }
  return inj;
}
function siteStates(comps, opts={}){
  const routes = comps.length ? [...new Set(comps.map(c=>c.route==='SubQ' ? 'SubQ' : 'IM'))] : ['IM','SubQ'];
  const last = siteLastUse();
  const sug = new Set(opts.noSug ? [] : comps.map(c=>suggestSite(c.route==='SubQ' ? 'SubQ' : 'IM', c)));
  const rot = new Set(comps.flatMap(c=>sitesFor(c)));
  return routes.flatMap(r=>SITES[r].map(name=>({name, route:r, rest:siteRest(last[name]), inRot: !comps.length || rot.has(name), sug: sug.has(name), sel: opts.sel===name})));
}
function renderSites(){
  const comps = siteViewCompounds();
  const anyReact = reactionStats(comps).reacted > 0, heat = anyReact && ui.siteHeat === true;
  let st = siteStates(comps);
  if(heat){
    const by = {}; reactionStats(comps).list('site').forEach(o=>{ by[o.key] = o; });
    st = st.map(x=>{ const o = by[x.name], h = heatStep(o && o.reacted, o && o.uses);
      return {...x, sug:false, rest:{k:'heat'+h, label: o ? __`${HEAT_LABEL[h]} (${o.reacted} of ${o.uses} injections)` : __('Not used yet')}}; });
  }
  const byRoute = r => st.filter(x=>x.route===r);
  const reacts = siteReactions();
  const row = x => {
    const n = (reacts[x.name] || []).length;
    const tag = x.rest.k==='recent' ? ('<span class="tag tag-due">'+__('Resting')+'</span>') : x.sug ? ('<span class="tag tag-ok">'+__('Next')+'</span>') : '';
    return `<div class="list-item tap-row" data-action="site-open" data-s="${esc(x.name)}">
      <span class="bm-chip bm-${x.rest.k}${x.inRot ? '' : ' bm-out'}" aria-hidden="true"></span>
      <div class="list-main"><div class="list-title">${escV(x.name)}</div>
        <div class="list-sub">${escV(x.rest.label)}${x.inRot ? '' : __(' · not in your rotation')}${n ? __` · ${n} reaction${n===1?'':'s'} noted` : ''}</div></div>${tag}</div>`;
  };
  let html = comps.length ? '' : `<p class="small muted">${__`Sites for every route. Add an injectable compound to see its rotation.`}</p>`;
  html += `<div class="card bm-card">${anyReact ? `<div class="seg bm-mode" role="group" aria-label="${__`Body map shows`}"><button class="${heat?'':'active'}" data-action="site-heat" data-v="0" aria-pressed="${!heat}">${__`Rest`}</button><button class="${heat?'active':''}" data-action="site-heat" data-v="1" aria-pressed="${heat}">${__`Reactions`}</button></div>` : ''}${bodyMapSvg(st)}${heat ? BM_HEAT_LEGEND : BM_LEGEND}</div>`;
  for(const r of ['IM','SubQ']){ const list = byRoute(r); if(list.length) html += `<div class="section-label">${ROUTE_NAME[r]}</div><div class="card">${list.map(row).join('')}</div>`; }
  // sites logged by name that aren't on the map (older names or ones typed in a backup)
  const known = new Set([...SITES.IM, ...SITES.SubQ]);
  const other = [...new Set(db.logs.filter(l=>l.site && !l.skipped && !known.has(l.site)).map(l=>l.site))];
  if(other.length){
    const last = siteLastUse();
    html += `<div class="section-label">${__`Other sites in your log`}</div><div class="card">${other.map(s=>`<div class="list-item tap-row" data-action="site-open" data-s="${esc(s)}"><div class="list-main"><div class="list-title">${escV(s)}</div><div class="list-sub">${escV(siteRest(last[s]).label)}</div></div></div>`).join('')}</div>`;
  }
  html += reactionCardHtml(comps);
  return html + `<p class="small muted">${__`A site needs a few days to recover. The suggestion picks the one in your rotation that's rested longest. Note a sore spot or lump on the dose (tap it in History) or in the daily check-in, and it shows here.`}</p>`;
}
/* site reactions by the site of the injection they belong to: noted on the dose itself (Edit dose) or in a check-in
   linked to it. One entry per injection, with the issues from both put together. */
function reactionsByLog(){
  const out = new Map(), byId = {};
  db.logs.forEach(l=>{ byId[l.id] = l; if(l.site && !l.skipped && l.react && l.react.length) out.set(l.id, {date: ymd(new Date(l.date)), issues: [...l.react], log:l}); });
  (db.checkins||[]).forEach(x=>{
    if(!x.site || !x.site.issues || !x.site.issues.length) return;
    const l = byId[x.site.logId]; if(!l || !l.site || l.skipped) return;
    const r = out.get(l.id);
    if(r){ r.issues = [...new Set([...r.issues, ...x.site.issues])]; if(x.date > r.date) r.date = x.date; }
    else out.set(l.id, {date:x.date, issues:[...x.site.issues], log:l});
  });
  return out;
}
function siteReactions(){
  const out = {};
  reactionsByLog().forEach(r=>{ (out[r.log.site] = out[r.log.site] || []).push(r); });
  Object.values(out).forEach(a=>a.sort((p,q)=>p.date<q.date?1:-1));
  return out;
}
/* How often injections led to a reaction, grouped by what they had in common: the site, the vial batch, the needle,
   the syringe, the volume and the compound. Only injections logged with a site count. It's a record of what you
   noted, side by side; it draws no conclusions. */
const VOL_BANDS = [[0, 0.5, __('Under 0.5 mL')], [0.5, 1, __('0.5 to 1 mL')], [1, 2, __('1 to 2 mL')], [2, Infinity, __('2 mL or more')]];
function reactionStats(comps){
  const ids = comps && comps.length ? new Set(comps.map(c=>c.id)) : null;
  const reacts = reactionsByLog(), byC = {}; db.compounds.forEach(c=>{ byC[c.id] = c; });
  const inj = db.logs.filter(l=>!l.skipped && l.site && !l.piece && (!ids || ids.has(l.compoundId)));
  const groups = {site:{}, batch:{}, needle:{}, barrel:{}, vol:{}, comp:{}};
  const add = (g, k, l) => { if(!k) return; const o = groups[g][k] = groups[g][k] || {key:k, uses:0, reacted:0, issues:{}};
    o.uses++; const r = reacts.get(l.id); if(r){ o.reacted++; r.issues.forEach(i=>{ o.issues[i] = (o.issues[i]||0) + 1; }); } };
  inj.forEach(l=>{
    add('site', l.site, l); add('batch', l.batch, l); add('needle', l.needle, l); add('barrel', l.barrel, l);
    const v = +l.volumeMl; if(v > 0){ const b = VOL_BANDS.find(([lo, hi])=>v >= lo - 1e-9 && v < hi - 1e-9); if(b) add('vol', b[2], l); }
    add('comp', (byC[l.compoundId] && byC[l.compoundId].name) || l.compoundName, l);
  });
  const list = g => Object.values(groups[g]).map(o=>({...o, rate: o.uses ? o.reacted/o.uses : 0}));
  return {total: inj.length, reacted: inj.filter(l=>reacts.has(l.id)).length, list, reacts};
}
/* the share of a site's injections that led to a reaction, as a step for the heat map: none, some, often, most */
const heatStep = (reacted, uses) => !uses || !reacted ? 0 : reacted/uses < 0.15 ? 1 : reacted/uses < 0.4 ? 2 : 3;
const HEAT_LABEL = [__('No reactions noted'), __('Now and then'), __('Often'), __('Most times')];
function reactionCardHtml(comps){
  const st = reactionStats(comps);
  if(!st.total) return '';
  if(!st.reacted) return `<div class="section-label">${__`Reactions`}</div><div class="card"><p class="small muted" style="margin:0">${__`None noted in ${st.total} ${__p(st.total,'injection','injections')}. If a site gets sore, lumpy or red, tap the dose in History and note it, or add it in the daily check-in.`}</p></div>`;
  const pct = r => `${Math.round(r*100)}%`;
  const block = (g, title) => {
    const rows = st.list(g).filter(o=>o.uses).sort((a,b)=>b.rate-a.rate || b.uses-a.uses);
    if(rows.length < 2 && g!=='site') return '';       // one needle or one batch: nothing to set side by side
    return `<div class="rx-group"><div class="rx-h">${escV(title)}</div>${rows.slice(0, 8).map(o=>`<div class="rx-row"><span class="rx-k">${escV(o.key)}</span>
      <span class="rx-bar" aria-hidden="true"><i style="width:${Math.max(2, o.rate*100).toFixed(1)}%"></i></span>
      <span class="rx-v">${o.reacted}/${o.uses} · ${pct(o.rate)}</span></div>`).join('')}</div>`;
  };
  const top = {}; st.reacts.forEach(r=>{ if(!comps || !comps.length || comps.some(c=>c.id===r.log.compoundId)) r.issues.forEach(i=>{ top[i] = (top[i]||0) + 1; }); });
  const issues = Object.entries(top).sort((a,b)=>b[1]-a[1]).map(([i, n])=>`${siteIssueLabel(i)} ${n}`).join(' · ');
  return `<div class="section-label">${__`Reactions`}</div><div class="card rx-card">
    <p class="small" style="margin:0 0 4px">${__`<b>${st.reacted} of ${st.total}</b> injections had a reaction noted (${pct(st.reacted/st.total)}).`}</p>
    <p class="small muted" style="margin:0 0 10px">${escV(issues)}</p>
    ${block('site', __('By site'))}${block('batch', __('By vial batch'))}${block('needle', __('By needle'))}${block('barrel', __('By syringe'))}${block('vol', __('By volume'))}${block('comp', __('By compound'))}
    <p class="small muted" style="margin:10px 0 0">${__`What you noted, side by side. Small numbers can mislead: a few injections with one sore day can look like a lot. Batches, needles and syringes are saved with each dose from now on.`}</p></div>`;
}
function openSiteSheet(name){
  const route = siteRoute(name);
  const uses = db.logs.filter(l=>l.site===name && !l.skipped).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const rest = siteRest(uses[0] ? +new Date(uses[0].date) : null);
  const reacts = siteReactions()[name] || [];
  const byId = {}; db.compounds.forEach(c=>{ byId[c.id] = c; });
  const comps = route ? db.compounds.filter(c=>!isOral(c) && inProtocol(c) && (c.route==='SubQ' ? 'SubQ' : 'IM')===route) : [];
  const restText = rest.k==='recent' ? __('Give it a few more days before using it again.') : rest.k==='resting' ? __('Resting. Fine to use if your other sites are busier.') : __('Rested and ready.');
  const draw = () => {
    const html = `<h2>${escV(name)}</h2>
      <p class="muted" style="margin-top:-8px">${route ? ROUTE_NAME[route] : __('Not on the body map')} · ${escV(rest.label)}${uses[0] ? `, ${escV(fmtDate(uses[0].date))}` : ''}</p>
      <p class="small">${restText}</p>
      <div class="section-label">${__`Last uses`}</div>
      <div class="card">${uses.length ? uses.slice(0,5).map(l=>`<div class="kv"><span>${escV(fmtDate(l.date))}</span><span>${escV((byId[l.compoundId] && byId[l.compoundId].name) || l.compoundName || '')} · ${escV(fmtAmt(l.dose, l.unit))}</span></div>`).join('') : ('<div class="empty">'+__('Not used yet.')+'</div>')}</div>
      <div class="section-label">${__`Reactions`}</div>
      <div class="card">${reacts.length ? reacts.slice(0,8).map(r=>`<div class="kv"><span>${escV(fmtShortY(parseYmd(r.date)))}</span><span>${__`${escV(r.issues.map(siteIssueLabel).join(', '))} · injected ${escV(fmtShort(r.log.date))}${r.log.batch ? __` · batch ${escV(r.log.batch)}` : ''}${r.log.needle ? ` · ${escV(r.log.needle)}` : ''}`}</span></div>`).join('') : ('<p class="small muted" style="margin:0">'+__('None noted. If a site is sore, lumpy or red, note it on the dose (tap it in History) or in the daily check-in.')+'</p>')}</div>
      ${comps.length ? `<div class="section-label">${__`In your rotation`}</div><div class="card">${comps.map(c=>`<div class="switch-row"><div class="list-title">${escV(c.name)}</div>
        <label class="switch"><input type="checkbox" data-rot="${esc(c.id)}" ${sitesFor(c).includes(name)?'checked':''} aria-label="${__`${escV(name)} in the ${escV(c.name)} rotation`}"><span></span></label></div>`).join('')}
        <div class="form-err" id="siteErr" role="alert" style="min-height:0"></div></div>` : ''}`;
    openSheet(html);
    document.querySelectorAll('#sheetRoot [data-rot]').forEach(inp=>inp.addEventListener('change', ()=>{
      const c = db.compounds.find(x=>x.id===inp.dataset.rot); if(!c) return;
      const cur = sitesFor(c), r = c.route==='SubQ' ? 'SubQ' : 'IM';
      const next = inp.checked ? SITES[r].filter(s=>cur.includes(s) || s===name) : cur.filter(s=>s!==name);
      if(!next.length){ inp.checked = true; $('#siteErr').textContent = __('A rotation needs at least one site.'); return; }
      c.sites = next; save(); render();
      toast(inp.checked ? __`${name} added to the ${c.name} rotation` : __`${name} taken out of the ${c.name} rotation`);
    }));
  };
  draw();
}

/* ================= Edition & sections =================
   Two editions are built from this file. Code between the premium markers (training, labs, health) is left out
   of the free edition entirely by scripts/make-edition.mjs; code between the free markers is left out of the premium one.
   In the premium edition those sections also need an active licence. */
const REST_NOTIF_ID = 1900000001;
const WEEKLY_NOTIF_ID = 1900000301;
const ASSIST_NOTIF_ID = 1900000302;   // the assistant's morning follow-up
const INJ_TABS = [['today',__('Today')],['calendar',__('Calendar')],['history',__('History')],['stock',__('Stock')],['labs',__('Labs')],['setup',__('Setup')]];


const EDITION = 'free';
function premiumOn(){ return false; }

function tabsFor(m){
  if(m==='train') return [['tpromo',__('Training')]];
  if(m==='health') return [['hpromo',__('Health')]];
  return playStore() && !premiumOn() ? INJ_TABS.filter(t=>t[0]!=='labs') : INJ_TABS;
}
const FIRST_TAB = { inj:'today', get train(){ return premiumOn() ? 'workout' : 'tpromo'; }, get health(){ return premiumOn() ? (webApp() ? 'hweek' : 'hoverview') : 'hpromo'; } };
const PROMO = {
  labs: {title:__('Blood tests'), lead:__('Keep every blood test next to your protocol.'), points:[__('Import the PDF report from your pathology lab, or add results by hand'),__('See each marker over time, with anything outside the lab range flagged'),__('Blood tests shown on your estimated levels chart, with the time since your last dose'),__('Blood tests in the doctor report')]},
  train: {title:__('Training'), lead:__('Log your lifting and cardio in the same app as your protocol.'), points:[__('Workouts from your own templates, with a rest timer that works with the phone locked'),__('Personal bests, estimated one-rep max and progression suggestions'),__('GPS runs, walks and hikes with maps, splits and elevation, plus treadmill runs'),__('Import your history from the Strong app')]},
  health: {title:__('Health'), lead:__('Your watch data, recovery and body numbers alongside everything else.'), points:[__('Sleep, resting heart rate, HRV, steps and more from Health Connect'),__('A daily readiness score and a weekly report'),__('Live heart rate from a Bluetooth band during workouts'),__('BMI, calories and macro targets from your profile')]},
};
function renderPromo(kind){
  const p = kind==='health' && webApp() ? {title:__('Health'), lead:__('Your week and your body numbers alongside everything else.'), points:[__('A weekly report: doses taken and missed, training volume and records'),__('Body profile: BMI, calorie and protein targets for your goal'),__('Watch data (sleep, heart rate, readiness) is in the Android app')] } : PROMO[kind];
  return `<div class="card promo"><div class="alert-code">${premiumOn() ? '' : __('WITH A LICENCE')}</div>
    <h3 style="margin:6px 0 6px">${escV(p.title)}</h3><p class="small" style="margin:0 0 10px">${escV(p.lead)}</p>
    <ul class="promo-list">${p.points.map(t=>`<li>${escV(t)}</li>`).join('')}</ul>${premiumCta()}</div>
    <p class="small muted" style="margin:10px 2px">${__`Your protocol (injections, orals and supplements), reminders, levels, the doctor report and backups are free. A licence adds training, blood tests and health.`}</p>`;
}

function premiumCta(){
  const link = buyLink();
  return link ? `<a class="btn btn-block" href="${esc(link)}" target="_blank" rel="noopener" style="margin-top:12px">${__`See what a licence includes`}</a>` : `<p class="small muted" style="margin:12px 0 0">${__`Get a licence from the Enhanced Training Studio website.`}</p>`;
}


/* leaving the app: write anything still waiting, so nothing typed is lost if Android closes it */
let wkSaveT = null;
let reloading = false;
function flushPending(){
  if(reloading) return;
  if(saveTimer){ clearTimeout(saveTimer); saveTimer = null; persistQuiet(); scheduleReminders(); }
  if(wkSaveT){ clearTimeout(wkSaveT); wkSaveT = null; persistQuiet(); }
  if(modeSaveT){ clearTimeout(modeSaveT); modeSaveT = null; persistQuiet(); }
}
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) flushPending(); });
window.addEventListener('pagehide', flushPending);

/* All notification settings live in one card in App settings; each Setup screen links to it with a one-line summary. */
function notifLinkHtml(){
  const s = db.settings;
  const bits = [s.reminders ? __`Dose reminders ${fmtTimeStr(s.morning)} and ${fmtTimeStr(s.night)}` : __('Dose reminders off'), ].filter(Boolean);
  return `<div class="list-item tap-row" data-action="app-settings" data-notif-link>
    <div class="list-main"><div class="list-title">${__`Notifications`}</div><div class="list-sub">${escV(bits.join(' · '))}</div></div>
    <svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></div>`;
}
function fmtTimeStr(hm){ const [h,m] = String(hm||'').split(':').map(Number); if(!(h>=0 && h<24 && m>=0 && m<60)) return String(hm||''); const d = new Date(); d.setHours(h,m,0,0); return fmtTime(d); }
function notifCardHtml(){
  const s = db.settings;
  return `<div class="section-label">${__`Notifications`}</div><div class="card" id="notifCard">
    <div class="switch-row"><div><div class="list-title">${__`Dose reminders`}</div><div class="list-sub">${isNative ? __('Notification on each scheduled day') : __('Available in the Android app')}</div></div>
      <label class="switch"><input type="checkbox" id="setRem" ${s.reminders?'checked':''} ${isNative?'':'disabled'} aria-label="${__`Dose reminders`}"><span></span></label></div>
    <div class="row2" style="margin-top:10px">
      <div class="field"><label for="setMorning">${__`Morning time`}</label><input type="time" id="setMorning" value="${esc(s.morning)}"></div>
      <div class="field"><label for="setNight">${__`Night time`}</label><input type="time" id="setNight" value="${esc(s.night)}"></div>
    </div>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`The evening before`}</div><div class="list-sub">${__`Also remind you at your night time the day before each injection`}</div></div>
      <label class="switch"><input type="checkbox" id="setRemEve" ${s.remindEve?'checked':''} ${isNative?'':'disabled'} aria-label="${__`Remind the evening before an injection`}"><span></span></label></div>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Remind me again`}</div><div class="list-sub">${__`Two hours later, if the dose still isn’t logged`}</div></div>
      <label class="switch"><input type="checkbox" id="setRemAgain" ${s.remindAgain?'checked':''} ${isNative?'':'disabled'} aria-label="${__`Remind me again if a dose isn’t logged`}"><span></span></label></div>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Private reminders`}</div><div class="list-sub">${__`Say "Reminder" without compound names or doses`}</div></div>
      <label class="switch"><input type="checkbox" id="setPrivNotif" ${s.privateNotifs?'checked':''} aria-label="${__`Private reminders`}"><span></span></label></div>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Stock and planning`}</div><div class="list-sub">${__`When to reorder, stock about to expire${''}`}</div></div>
      <label class="switch"><input type="checkbox" id="setPlanNotif" ${s.planNotifs!==false?'checked':''} aria-label="${__`Stock and planning reminders`}"><span></span></label></div>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Check-in reminder`}</div><div class="list-sub">${__`At your night time, on days you haven't checked in`}</div></div>
      <label class="switch"><input type="checkbox" id="setCiRem" ${s.checkinRemind?'checked':''} aria-label="${__`Check-in reminder`}"><span></span></label></div>${''}
    ${isNative?`<button class="btn btn-outline btn-block" data-action="rem-test" style="margin-top:8px">${__`Send a test notification`}</button>`:''}
  </div>`;
}

/* ================= Rendering ================= */
const TAB_META = {
  today:   {title:__('Today')},
  calendar:{title:__('Calendar')},
  history: {title:__('History')},
  stock:   {title:__('Stock')},
  labs:    {title:__('Labs')},
  setup:   {title:__('Setup')},
  workout: {title:__('Workout')},
  thistory:{title:__('History')},
  records: {title:__('Records')},
  templates:{title:__('Templates')},
  hoverview:{title:__('Health')},
  htrends:{title:__('Trends')},
  hweek:{title:__('Weekly')},
  hbody:{title:__('Body')},
  tpromo:{title:__('Training')},
  hpromo:{title:__('Health')},
  app:{title:__('App settings')}
};
/* bottom tabs for the current section */
function renderTabbar(){
  const tabs = tabsFor(ui.mode);
  const bar = $('#tabbar');
  const sig = ui.mode + tabs.map(t=>t[0]).join();
  if(bar.dataset.sig !== sig){
    bar.innerHTML = tabs.map(([k,l])=>`<button class="tab-btn" data-tab="${esc(k)}"><span data-full="${esc(l)}" data-short="${esc(I18N.short(l))}">${l}</span></button>`).join('');
    bar.dataset.sig = sig;
    bar.style.gridTemplateColumns = `repeat(${tabs.length}, minmax(0,1fr))`;
    bar.classList.toggle('many', tabs.length > 5);
  }
  document.querySelectorAll('.tab-btn').forEach(b=>{
    const on = b.dataset.tab===ui.tab || (ui.tab==='app' && b.dataset.tab==='setup');
    b.classList.toggle('active', on); b.setAttribute('aria-current', on ? 'page' : 'false');
  });
  const mb = document.querySelector('.modebar'); if(mb) mb.style.display = playStore() ? 'none' : '';
  document.querySelectorAll('.mode-btn').forEach(b=>{ const on = b.dataset.mode===ui.mode; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
}
function setMode(m){
  if(ui.mode===m) return;
  ui.lastTab[ui.mode] = ui.tab;
  ui.mode = m; ui.tab = ui.lastTab[m] || FIRST_TAB[m] || 'today';
  db.settings.mode = m; clearTimeout(modeSaveT); modeSaveT = setTimeout(()=>{ modeSaveT = null; persistQuiet(); }, 1500);
  
  render();
   $('#main').scrollTop = 0;
}
const TWO_COL_TABS = new Set(['today','stock','labs','setup','app','workout','records','templates','hoverview','htrends','hweek','hbody']);
function curWkSafe(){ try{ return  null; }catch(e){ return null; } }
const PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';

function lockShellOn(){ try{ return lock.shell; }catch(e){ return false; } }    // (lock is declared further down)
function render(){
  if(lockShellOn()) return;             // locked since start-up: drawn after the unlock (hideLock)
  _tlCache.clear(); _tlFull.clear(); _loadMap = null; _logIdx = null; _labTestsCache = null;
  syncDoses();
  if(!FIRST_TAB[ui.mode] || (playStore() && ui.mode!=='inj')) ui.mode = 'inj';
  // however you arrive in Training (a licence just activated, a reminder, a started workout), the starters are there
  
  if(ui.tab!=='app' && !tabsFor(ui.mode).some(t=>t[0]===ui.tab)) ui.tab = FIRST_TAB[ui.mode];
  renderTabbar();
  
  $('#pageTitle').textContent = TAB_META[ui.tab].title;
  const sub = $('#pageSub'), meta = $('#pageMeta'), top = $('#topAction');
  meta.textContent = ''; meta.style.color = '';
  top.hidden = true; top.innerHTML = PLUS; top.dataset.action = '';
  let html = '';
  if(ui.tab==='tpromo' || ui.tab==='hpromo' || (ui.tab==='labs' && !premiumOn())){
    const kind = ui.tab==='labs' ? 'labs' : ui.tab==='tpromo' ? 'train' : 'health';
    sub.textContent = ui.tab==='labs' ? __('Blood tests') : kind==='train' ? __('Workouts · cardio') : __('Watch data · recovery');
    html = renderPromo(kind);
  } else if(ui.tab==='today'){
    sub.textContent = fmtDate(new Date()).replace(/,/g,'');
    const sts = db.compounds.filter(inProtocol).map(statusFor);
    const due = sts.filter(x=>x.dueToday).length, missed = sts.reduce((n,x)=>n+(x.missed||0),0);
    $('#pageTitle').textContent = !db.compounds.some(inProtocol) ? __('Get started') : due ? __`${due} due today` : missed ? __`${missed} missed` : __('All clear');
    if(missed && due){ meta.textContent = __`${missed} missed`; meta.style.color = 'var(--signal)'; }
    else { const n = db.compounds.filter(c=>{ const cy = cycleState(c); return inProtocol(c) && (!cy || cy.state!=='done'); }).length; meta.textContent = n ? __`${n} active` : ''; meta.style.color = ''; }
    html = renderToday();
    if(db.compounds.some(inProtocol)){ top.hidden=false; top.dataset.action='log'; top.innerHTML = PLUS + ('<span>'+__('Log')+'</span>'); top.setAttribute('aria-label',__('Log a dose')); }
  } else if(ui.tab==='calendar'){
    sub.textContent = __('Taken · missed · planned');
    html = renderCalendar();
  } else if(ui.tab==='history'){
    sub.textContent = __('Dose log'); meta.textContent = `${db.logs.length} ${__p(db.logs.length,'entry','entries')}`;
    html = renderHistory();
    if(db.compounds.some(inProtocol)){ top.hidden=false; top.dataset.action='log'; top.innerHTML = PLUS + ('<span>'+__('Log')+'</span>'); top.setAttribute('aria-label',__('Log a dose')); }
  } else if(ui.tab==='stock'){
    sub.textContent = __('On hand');
    const n = db.compounds.reduce((t,c)=>t + sealedCount(c), 0);
    meta.textContent = n ? __`${n} sealed` : '';
    html = renderStock();
    if(db.compounds.length){ top.hidden=false; top.dataset.action='stock-add'; top.innerHTML = PLUS + ('<span>'+__('Add')+'</span>'); top.setAttribute('aria-label',__('Add stock')); }
  } else if(ui.tab==='app'){
    sub.textContent = __('Notifications · lock · backup');
    html = renderAppSettings();
  } else {
    sub.textContent = ui.mode==='train' ? __('Training · exercises · import') : ui.mode==='health' ? __('Heart rate · Health Connect') : __('Compounds · stock · check-in');
    html = (renderSetup()) + appSettingsLink();
  }
  
  html = demoBannerHtml() + webUpdateBannerHtml() + html;
  // tablet mode: screens made of separate cards can sit in two columns when the screen is wide enough (styles.css);
  // lists read in date order (History) and step-by-step screens (a running workout, the calendar) stay in one
  const live = (ui.tab==='workout' && (curWkSafe() || db.activeActivity)) || (ui.tab==='templates' && ui.tplEdit);
  $('#main').dataset.cols = !live && TWO_COL_TABS.has(ui.tab) ? '2' : '1';
  $('#main').innerHTML = html;
  markTapRows($('#main'));
  markColumns($('#main'));
  
  fitTabLabels(); fitTitle();
  if(ui.tab==='today') drawLevels();
  
}

/* Tab labels all fit their cells at one size. The steps, in order: the mono face as designed; a touch tighter; the
   narrower sans face (six tabs on a small phone); cells as wide as their own words rather than all the same (a
   language with longer words); the language's shorter label for the ones still too long (its dictionary's "short"
   list; English has none); and only then smaller type (large system text sizes). */
let _fitSig = '';
function fitTabLabels(force){
  const bar = $('#tabbar'), spans = [...document.querySelectorAll('.tab-btn span')];
  if(!bar || !spans.length) return;
  // only re-measure when the tab set, window width or text size changed (measuring forces a layout)
  const sig = (bar.dataset.sig||'') + '|' + innerWidth;
  if(!force && sig === _fitSig) return;
  _fitSig = sig;
  const cols = own => { bar.classList.toggle('own', own); bar.style.gridTemplateColumns = `repeat(${spans.length}, ${own ? 'auto' : 'minmax(0,1fr)'})`; };
  bar.classList.remove('tight', 'narrow'); cols(false);
  spans.forEach(s=>{ s.style.fontSize = ''; if(s.dataset.full) s.textContent = s.dataset.full; });
  const en = I18N.lang === 'en';      // other alphabets are wider letter for letter: their labels keep a little air inside the selected tab's block
  const wide = s => s.scrollWidth > s.parentElement.clientWidth - (bar.classList.contains('own') ? 7 : en ? 2 : 6);
  const tooWide = ()=>spans.some(wide);
  const shorter = spans.some(s=>s.dataset.short && s.dataset.short !== s.dataset.full);
  bar.classList.add('measuring');
  (()=>{
    if(!tooWide()) return;
    bar.classList.add('tight'); if(!tooWide()) return;
    bar.classList.add('narrow'); if(!tooWide()) return;
    if(!en && getComputedStyle(bar).display === 'grid'){
      cols(true); if(!tooWide()) return;
      cols(false);
      if(shorter){
        spans.filter(wide).forEach(s=>{ if(s.dataset.short) s.textContent = s.dataset.short; }); if(!tooWide()) return;
        cols(true); if(!tooWide()) return;
        spans.forEach(s=>{ if(s.dataset.short) s.textContent = s.dataset.short; }); if(!tooWide()) return;
        cols(false); if(!tooWide()) return;
      }
    }
    let size = parseFloat(getComputedStyle(spans[0]).fontSize) || 11;
    for(let i=0; i<12 && tooWide(); i++){ size *= 0.95; spans.forEach(s=>{ s.style.fontSize = size+'px'; }); }
  })();
  bar.classList.remove('measuring');
}
/* The page title never runs under the buttons beside it. It keeps its full size while its longest word fits the room
   it has; otherwise it steps down (a long word, a narrow phone, large system text), and a long name such as a workout's
   drops a size so it takes two lines rather than four. */
function fitTitle(){
  const h = $('#pageTitle'); if(!h) return;
  const bar = h.closest('.topbar'); bar.classList.remove('long');
  h.style.fontSize = '';
  let room = h.clientWidth; if(!room) return;
  const full = parseFloat(getComputedStyle(h).fontSize) || 30, floor = Math.min(full, 20);
  const wordW = ()=>{ h.style.width = 'min-content'; h.style.flex = 'none'; h.style.overflowWrap = 'normal'; const w = h.offsetWidth; h.style.width = ''; h.style.flex = ''; h.style.overflowWrap = ''; return w; };
  const lines = ()=>Math.round(h.offsetHeight / (parseFloat(getComputedStyle(h).lineHeight) || 1));
  let size = full;
  const shrink = min=>{ for(let i=0; i<16 && size > min && (wordW() > room || lines() > 2); i++){ size = Math.max(min, size * 0.93); h.style.fontSize = size + 'px'; } };
  shrink(floor);
  if(lines() > 2){   // still too long beside the buttons: a line of its own, at a size that keeps it to two lines if it can
    bar.classList.add('long'); h.style.fontSize = ''; size = Math.min(full, 26); h.style.fontSize = size + 'px'; room = h.clientWidth; shrink(floor);
  }
}
window.addEventListener('resize', fitTitle);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle);
window.addEventListener('resize', ()=>fitTabLabels(true));
/* labels change width once the bundled fonts finish loading */
if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>fitTabLabels(true));
setTimeout(()=>fitTabLabels(true), 600);

/* ---------- Today ---------- */
/* The syringe drawn to the scale in use (scaleFor): insulin syringes in units, others in mL. */
function syringeSvg(c, volMl, alert){
  const sc = scaleFor(c, volMl), W = 320, val = sc.units ? volMl*sc.per : volMl;
  const fill = Math.max(0, Math.min(1, val / sc.max)) * W;
  const minor = sc.units ? (sc.max<=50 ? 1 : 2) : (sc.max<=1 ? 0.02 : sc.max<=3 ? 0.1 : 0.2);
  const major = sc.units ? (sc.max<=50 ? 5 : 10) : (sc.max<=1 ? 0.1 : sc.max<=3 ? 0.5 : 1);
  let ticks = '';
  let step = 1; while(sc.max / (minor*step) > 200) step *= 10;      // a huge number mustn't draw a million lines
  const n = Math.round(sc.max / (minor*step));
  for(let i=0;i<=n;i++){
    const v = i*minor*step, x = (v/sc.max*W).toFixed(1);
    const isMajor = Math.abs(v/(major*step) - Math.round(v/(major*step))) < 1e-6;
    ticks += `<line class="tick" x1="${x}" y1="30" x2="${x}" y2="${isMajor?42:35}"></line>`;
  }
  const labels = [0, sc.max/2, sc.max].map((v,i)=>`<text x="${(v/sc.max*W).toFixed(1)}" y="56" text-anchor="${['start','middle','end'][i]}">${sc.units ? Math.round(v) : __n(round(v,2))}${i===2 ? (sc.units ? __` U · ${sc.label}` : __(' mL')) : ''}</text>`).join('');
  const readout = sc.units ? __`${round(val,1)} units` : __`${round(val,2)} mL`;
  return `<svg class="scale ${alert?"scale-alert":""}" viewBox="0 -2 ${W} 62" role="img" aria-label="${__`Syringe: draw to ${readout} on a ${sc.units ? __`${sc.max}-unit ${sc.label}` : sc.capMl+__(' mL')} scale`}">
    <rect class="barrel" x="0" y="4" width="${W}" height="22"></rect>
    <rect class="fill" x="1" y="5" width="${Math.max(0,fill-1).toFixed(1)}" height="20"></rect>
    <line class="plunger" x1="${fill.toFixed(1)}" y1="-1" x2="${fill.toFixed(1)}" y2="31"></line>
    ${ticks}${labels}</svg>`;
}
/* Shown on the first screen and in About, in every edition (Google Play asks health apps to say it). */
const NOT_ADVICE = __('ETS is a tracker, not medical advice. Talk to your doctor about your treatment.');
function badLogHtml(){
  if(!badLog) return '';
  const copy = badLog.kind==='copy';
  return `<div class="alert" id="badLog"><span class="alert-code">${copy ? __`LOG RECOVERED` : __`YOUR LOG COULDN’T BE OPENED`}</span>
    <div>${copy ? __`The saved log was damaged, so the app opened its second copy. Check that your last few doses are there. If something is missing, restore your newest backup.`
      : __`The saved log is damaged, so the app started empty. Nothing has been deleted: the damaged file is kept. Restore your newest backup to get your log back${isNative ? __(' (look in Documents/ETS or your Google Drive)') : ''}. Until you do, automatic backups are paused so your good ones aren’t replaced.`}</div>
    <div class="foot-btns">${copy ? `<button class="btn btn-outline" data-action="badlog-ok">${__`It’s all there`}</button>` : `<button class="btn btn-outline" data-action="badlog-fresh">${__`Start fresh`}</button><button class="btn btn-outline" data-action="badlog-share">${__`Save the damaged file`}</button>`}<button class="btn" data-action="import">${__`Restore a backup`}</button></div></div>`;
}
/* The first screen of a new install: what to do first, how to bring an existing log over, and what happens to the data. */
function welcomeHtml(){
  const step = (act, title, sub, main) => `<button type="button" class="wel-row${main ? ' main' : ''}" data-action="${act}"><span><b>${title}</b><small>${sub}</small></span><svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`;
  return `<div class="card welcome"><h3>${__`Set up in about a minute`}</h3>
      <p class="small muted">${__`Add what you take and how often. The app works out what’s due, how much to draw, which site is next and when to reorder.`}</p>
      ${step('compound-add', __`Add your first compound`, __`An injection, a tablet, a gel or a supplement`, true)}
      ${step('import', __`Restore a backup`, __`Moving from another phone, or from the ${webApp() ? __('Android app') : __('web app')}`)}
      ${step('dose-import', __`Import from another app`, __`A spreadsheet (CSV) of your past doses`)}
    </div>
    <div class="card welcome-notes"><div class="kv"><span>${__`Your data`}</span><span>${webApp() ? __('Stays in this browser') : __('Stays on this phone')}</span></div>
      <div class="kv"><span>${__`Account`}</span><span>${__`None needed`}</span></div>${''}</div>
    <p class="small muted" style="margin:10px 2px">${escV(NOT_ADVICE)}</p>`;
}
function renderToday(){
  const webTop = webInstallHtml() + badLogHtml();
  if(!db.compounds.length && !db.logs.length) return webTop + welcomeHtml();
  if(!db.compounds.some(inProtocol)){
    return webTop + `<div class="card"><div class="empty">${__`Nothing in your protocol yet.${db.compounds.length ? __(' Things you keep for later are in the Stock tab.') : ''}`}<br><br>
      <button class="btn" data-action="compound-add">${__`Add a compound`}</button></div></div><p class="small muted" style="margin:10px 2px">${escV(NOT_ADVICE)}</p>`;
  }
  let html = webTop + calNudgeHtml();
  const bAge = db.settings.lastBackupAt ? diffDays(new Date(), db.settings.lastBackupAt) : null;
  if(db.logs.length && (bAge===null || bAge >= 7 || (isNative && db.settings.lastBackupError))){
    const why = isNative && db.settings.lastBackupError ? __('The automatic backup could not be saved.') : bAge===null ? __('Your data has never been backed up.') : __`Last backup was ${bAge} days ago.`;
    html += `<div class="alert"><span class="alert-code">${__`BACKUP NEEDED`}</span><div>${__`${why} Everything is stored only on ${thisDev()}.`}</div>
      <button class="btn btn-outline" data-action="${isNative?'backup-now':'export'}">${__`Back up now`}</button></div>`;
  }
  db.compounds.forEach(c=>{
    const s = inProtocol(c) ? stockInfo(c) : null;
    if(s && s.low){
      const tracked = stockTracked(c), n = sealedCount(c), last = tracked && !n;
      const cw = contW(c), CW = cw.toUpperCase();
      html += `<div class="alert"><span class="alert-code">${last ? __`LAST ${CW}` : __`${CW} LOW`} · ${escV(c.name.toUpperCase())}</span>
        <div>${__`${round(s.rem,2)} ${escV(volUnit(c, round(s.rem,2)))} left${s.dosesLeft!==null?`${__`, about <b>${s.dosesLeft} ${__p(s.dosesLeft,'dose','doses')}</b>`}`:''}.${tracked ? (n ? __` ${n} sealed ${contWn(c, n)} in Stock.` : ` ${__`<b>No sealed ${cw}s left</b> in Stock.`}`) : ''}`}</div>
        <div class="foot-btns">${last ? `<button class="btn btn-outline" data-action="stock-add" data-id="${esc(c.id)}">${__`Add ${cw}s`}</button>` : ''}<button class="btn btn-outline" data-action="vial-new" data-id="${esc(c.id)}">${last ? __`New ${cw}` : __`Start new ${cw}`}</button></div></div>`;
    }
  });
  db.compounds.forEach(c=>{
    const ro = reorderInfo(c);
    if(ro && ro.due && !ro.ordered){
      const r = ro.runway;
      html += `<div class="alert"><span class="alert-code">${__`REORDER · ${escV(c.name.toUpperCase())}`}</span>
        <div>${__`${r.doses ? `${__`Your stock lasts until <b>${escV(fmtShortY(r.last))}</b> (${r.doses} ${__p(r.doses,'dose','doses')}).`}` : (__('<b>Not enough stock</b> for the next dose.'))} Delivery takes about ${leadDays()} days.`}</div>
        <div class="foot-btns"><button class="btn btn-outline" data-action="stock-ordered" data-id="${esc(c.id)}">${__`I’ve ordered`}</button><button class="btn btn-outline" data-action="stock-add" data-id="${esc(c.id)}">${__`Add ${contW(c)}s`}</button></div></div>`;
    }
    const ex = expiringSoon(c);
    if(ex.length){
      const e = ex[0], more = ex.length - 1;
      html += `<div class="alert"><span class="alert-code">${diffDays(parseYmd(e.expiry), dayStart(new Date()))<0 ? __('EXPIRED') : __('EXPIRES SOON')} · ${escV(c.name.toUpperCase())}</span>
        <div>${e.open ? __`Your open ${contW(c)}` : __`${e.count} sealed ${contWn(c, e.count)}`}${e.batch ? __` (batch ${escV(e.batch)})` : ''} ${escV(expText(e.expiry))}${more ? __`, and ${more} more ${__p(more,'batch','batches')} soon after` : ''}.</div>
        <div class="foot-btns"><button class="btn btn-outline" data-action="go-stock">${__`Open Stock`}</button></div></div>`;
    }
  });
  html += suppliesAlertHtml();
  
  html += checkinCardHtml();
  html += usageCardHtml();
  
  const withStatusAll = db.compounds.filter(inProtocol).map(c=>({c, st:statusFor(c)}));
  const supps = withStatusAll.filter(x=>isOral(x.c) && x.c.supplement && !x.st.finished);
  const withStatus = withStatusAll.filter(x=>!supps.includes(x));
  const due = withStatus.filter(x=>x.st.due), rest = withStatus.filter(x=>!x.st.due && !x.st.finished), done = withStatus.filter(x=>x.st.finished);
  const full = ({c, st})=>{
    const oral = isOral(c), pv = plannedVol(c), stock = stockInfo(c), site = oral ? '' : suggestSite(c.route, c);
    const unitsTxt = oral ? (pv ? takeText(c, pv) : '—') : pv ? unitsText(c, pv, true) : '—';
    return `<div class="dose">
      <div class="dose-head">
        <div><div class="dose-name">${escV(c.name)}</div><div class="dose-sched">${escV(scheduleLabel(c))}${doseChangeNote(c)}${cycleNote(c)}</div></div>
        <span class="tag ${st.cls}">${escV(st.label)}</span>
      </div>
      ${st.missedDays && st.missedDays.length ? (()=>{ const uniq = [...new Set(st.missedDays)], d = uniq[0], moreDays = uniq.length-1, n = st.missedDays.length;
        return `<div class="missed-row"><div><span class="alert-code">${__`MISSED`}</span> ${escV(fmtDate(parseYmd(d)))}${n > uniq.length ? ` <span class="muted">${__`${n} doses`}</span>` : ''}${moreDays?` <span class="muted">${__`+${moreDays} earlier ${__p(moreDays,'day','days')}`}</span>`:''}</div>
          <div class="foot-btns">${n > 1 ? `<button class="btn btn-outline" data-action="skip-all" data-id="${esc(c.id)}">${__`Skip all ${n}`}</button>` : `<button class="btn btn-outline" data-action="skip" data-id="${esc(c.id)}" data-day="${esc(d)}">${__`Skip it`}</button>`}<button class="btn btn-outline" data-action="log" data-id="${esc(c.id)}" data-day="${esc(d)}">${__`Log late`}</button></div></div>`; })() : ''}
      ${oral ? '' : pv ? syringeSvg(c, pv, !!st.missed) : `<div class="small muted">${__`Set a planned dose (Setup) to see the draw on the syringe.`}</div>`}
      <div class="readout">
        <div><span>${__`Dose`}</span><span>${c.dosePerInj ? fmtAmt(c.dosePerInj, c.unit) : '—'}</span></div>
        <div><span>${oral ? __('Take') : __('Draw')}</span><span>${escV(unitsTxt)}</span></div>
        <div><span>${oral ? __('When') : __('Site')}</span><span>${oral ? (perDay(c)===2 ? __('AM + PM') : c.time==='night' ? __('Night') : __('Morning')) : escV(site)}</span></div>
      </div>
      <div class="dose-foot">
        <span class="vial-line ${stock&&stock.low?'low':''}">${stock ? `${cap1(contW(c))} ${__n(round(stock.rem,2))} / ${__n(round(c.vial.sizeMl,2))} ${escV(volUnit(c, 2))}${stock.dosesLeft!==null?__` · ≈${stock.dosesLeft} doses`:''}${stockTracked(c)?__` · +${sealedCount(c)} sealed`:''}${labTested(c) ? __(' · lab-tested') : ''}` : (oral ? '' : pv ? __`${round(pv,2)} mL${c.barrel?' · '+escV(c.barrel)+__(' syringe'):''}` : '')}</span>
        <div class="foot-btns">${st.waitNight ? `<span class="small muted">${__`Tonight's dose later`}</span>` : `<button class="btn btn-outline" data-action="skip" data-id="${esc(c.id)}">${__`Skip`}</button><button class="btn" data-action="log" data-id="${esc(c.id)}">${__`Log dose`}</button>`}</div>
      </div>
    </div>`;
  };
  const compact = ({c, st})=>{
    const pv = plannedVol(c);
    return `<div class="dose compact-wrap">
      <div class="dose compact">
        <div class="grow"><div class="dose-name">${escV(c.name)}</div>
          <div class="dose-sched">${c.dosePerInj?fmtAmt(c.dosePerInj,c.unit)+' · ':''}${isOral(c) ? (pv ? escV(takeText(c, pv))+' · ' : '') : pv && scaleFor(c, pv).units ? escV(unitsText(c, pv, true))+' · ' : ''}${escV(scheduleLabel(c))}${doseChangeNote(c)}${cycleNote(c)}</div>
          <div style="margin-top:8px"><span class="tag ${st.cls}">${escV(st.label)}</span></div></div>
        <button class="btn btn-outline" data-action="log" data-id="${esc(c.id)}" aria-label="${__`Log ${escV(c.name)}`}">${__`Log`}</button>
      </div>
      ${pv && !st.paused && !isOral(c) ? `<div class="scale-slim">${syringeSvg(c, pv, false)}</div>` : ''}
    </div>`;
  };
  // supplements: one compact checklist, ticked off in a tap
  const suppHtml = ()=>{
    if(!supps.length) return '';
    const dueS = supps.filter(x=>x.st.dueToday);
    const today = dayStart(new Date());
    const doneToday = c => { const t = timeline(c, today, today); return t.length > 0 && t.every(x=>x.status==='taken' || x.status==='skipped'); };
    const doneN = supps.filter(x=>doneToday(x.c)).length, todayN = supps.filter(x=>x.st.dueToday || x.st.waitNight || doneToday(x.c)).length;
    return `<div class="section-label">${__`Supplements${todayN ? __` · ${doneN} of ${todayN} done` : ''}`}</div><div class="card supp-card">${supps.map(({c, st})=>{
      const pv = plannedVol(c);
      // missed doses have their own line below, so the status here doesn't repeat the count
      const label = st.missed ? (st.dueToday ? __('Due today') : st.waitNight ? __('Night dose later') : '') : st.label;
      return `<div class="list-item supp-row">
        <div class="list-main tap-row" data-action="log" data-id="${esc(c.id)}" aria-label="${escV(__`Log ${c.name}${label ? `, ${label}` : ''}`)}"><div class="list-title">${escV(c.name)}</div>
          <div class="list-sub">${[c.dosePerInj ? esc(fmtAmt(c.dosePerInj, c.unit)) : '', pv ? esc(takeText(c, pv)) : '', perDay(c)===2 ? __('twice a day') : '', label ? esc(label) : ''].filter(Boolean).join(' · ')}</div></div>
        ${st.dueToday ? `<button class="btn supp-take" data-action="supp-take" data-id="${esc(c.id)}" aria-label="${escV(__`Take ${c.name}`)}">${__`Take`}</button>` : st.waitNight ? `<span class="supp-later small muted">${__`Tonight`}</span>` : doneToday(c) ? `<span class="supp-ok" role="img" aria-label="${__`Done`}">✓</span>` : ''}
      </div>${st.missed ? `<div class="supp-missed small"><span class="trend-up">${__`${st.missed} missed`}</span><button type="button" class="chip-btn" data-action="log" data-id="${esc(c.id)}" data-day="${esc(st.missedDays[0])}">${__`Log late`}</button><button type="button" class="chip-btn" data-action="skip-all" data-id="${esc(c.id)}">${__`Skip missed`}</button></div>` : ''}`; }).join('')}
      ${dueS.length > 1 ? `<button class="btn btn-block" data-action="supp-all" style="margin-top:10px">${__`Take all ${dueS.length}`}</button>` : ''}</div>`;
  };
  if(due.length) html += `<div class="section-label">${__`Due now`}</div>${due.map(full).join('')}`;
  html += suppHtml();
  if(rest.length) html += `<div class="section-label">${due.length?__('Coming up'):__('Schedule')}</div>${rest.map(compact).join('')}`;
  if(done.length) html += `<div class="section-label">${__`Finished cycles`}</div><div class="card">${done.map(({c})=>{ const cy = cycleState(c);
      return `<div class="list-item"><div class="list-main"><div class="list-title">${escV(c.name)}</div>
        <div class="list-sub">${escV(cycleLengthText(c.cycle))} · ${escV(fmtShort(parseYmd(cy.start)))} – ${escV(fmtShort(parseYmd(cy.lastDay)))}</div></div>
        <button class="btn btn-outline" data-action="cycle-next" data-id="${esc(c.id)}">${__`New cycle`}</button></div>`; }).join('')}</div>`;

  const hl = db.compounds.filter(c=>hasLevels(c) && inProtocol(c));
  html += `<div class="section-label">${__`Estimated levels`}</div>`;
  if(!hl.length){
    html += `<div class="card"><div class="empty small">${__`Add a compound's half-life to see roughly how much remains from your doses over time.${(()=>{ const c0 = db.compounds.find(c=>inProtocol(c) && !(isOral(c) && c.supplement)); return c0 ? `<br><br><button class="btn btn-outline" data-action="compound-edit" data-id="${esc(c0.id)}">${__`Add half-life to ${escV(c0.name)}`}</button>` : ''; })()}`}</div></div>`;
    const fs = feelSvg();
    if(fs) html += `<div class="section-label">${__`How you've felt`}</div><div class="card">${fs}</div>`;
  } else {
    if(!hl.find(c=>c.id===ui.chartCompound)) ui.chartCompound = hl[0].id;
    const cur = hl.find(c=>c.id===ui.chartCompound);
    html += `<div class="card">
      <div class="card-head">
        ${hl.length>1 ? `<div class="chips" style="margin:0">${hl.map(c=>`<button class="chip ${c.id===ui.chartCompound?'active':''}" data-action="chart-compound" data-id="${esc(c.id)}">${escV(c.name)}</button>`).join('')}</div>` : `<span class="dose-sched" style="margin:0">${escV(cur.name)} · ${cur.blend ? __`blend of ${cur.blend.length}` : __`t½ ${cur.halfLife} d`}</span>`}
        <div class="seg" role="group" aria-label="${__`Range`}">${[[4,'4W'],[12,'12W'],[52,'1Y']].map(([w,l])=>`<button class="${ui.chartWeeks===w?'active':''}" data-action="chart-weeks" data-w="${esc(w)}">${l}</button>`).join('')}</div>
      </div>
      ${feelChipsHtml()}
      <div class="chart-wrap" id="chartWrap"><canvas id="levels" role="img" aria-label="${__`Estimated amount remaining over time`}"></canvas><div class="chart-tip" id="chartTip" hidden></div></div>
      <div class="chart-note" id="chartNote"></div>
    </div>`;
  }
  return html;
}

function doseChangeNote(c){
  const n = nextDoseChange(c);
  return n ? __` · ${escV(fmtAmt(n.dose, c.unit))} from ${escV(fmtShort(parseYmd(n.from)))}` : '';
}
/* Record a dose as skipped on purpose (covers that scheduled dose; no volume used). */
function skipDose(cid, dayKey, slot){
  const c = db.compounds.find(c=>c.id===cid); if(!c) return;
  const today = ymd(new Date());
  const when = dayKey && dayKey!==today ? (()=>{ const d = parseYmd(dayKey); d.setHours(12,0,0,0); return d; })() : new Date();
  // twice a day: skip the dose asked for, or the first one still open that day (not tonight's by accident)
  let sl = {};
  if(perDay(c)===2){
    const k = dayKey || ymd(new Date(+when - 4*3600e3)), d = parseYmd(k);
    const s = slot===0 || slot===1 ? slot : (timeline(c, d, d).find(t=>t.status!=='taken' && t.status!=='skipped') || {}).slot;
    if(s===0 || s===1) sl = {slot:s};
  }
  const log = {id:uid(), compoundId:c.id, compoundName:c.name, skipped:true, dose:0, unit:c.unit, volumeMl:0, date:when.toISOString(), site:null, notes:'', ...sl};
  db.logs.push(log); save(); render(); haptic();
  toast(__`${c.name} marked skipped`, {label:__('Undo'), fn:()=>{ db.logs = db.logs.filter(l=>l.id!==log.id); save(); render(); toast(__('Undone')); }});
}

/* Mark every missed dose of a compound as skipped on purpose, with one undo. */
function skipAllMissed(cid){
  const c = db.compounds.find(c=>c.id===cid); if(!c) return;
  const st = statusFor(c); const days = st.missedDays || []; if(!days.length) return;
  const made = days.map(k=>{ const d = parseYmd(k); d.setHours(12,0,0,0);
    return {id:uid(), compoundId:c.id, compoundName:c.name, skipped:true, dose:0, unit:c.unit, volumeMl:0, date:d.toISOString(), site:null, notes:''}; });
  db.logs.push(...made); save(); render(); haptic();
  const ids = new Set(made.map(l=>l.id));
  toast(__`${made.length} missed ${__p(made.length,'dose','doses')} of ${c.name} marked skipped`, {label:__('Undo'), fn:()=>{ db.logs = db.logs.filter(l=>!ids.has(l.id)); save(); render(); toast(__('Undone')); }});
}

/* ---------- Levels chart ---------- */
/* What the levels model decays: the compound itself, or each part of a blend with its own half-life (its share of
   every dose). Blend parts without a half-life are left out of the curve, and the chart note says so. */
function levelParts(c){
  if(!c) return null;
  if(c.blend && c.blend.length){ const tot = blendTotal(c); return tot > 0 ? c.blend.filter(p=>p.halfLife > 0).map(p=>({name:p.name, frac:p.amt/tot, k:Math.LN2/(p.halfLife*DAY), hl:p.halfLife})) : null; }
  return c.halfLife > 0 ? [{name:c.name, frac:1, k:Math.LN2/(c.halfLife*DAY), hl:c.halfLife}] : null;
}
const hasLevels = c => { const p = levelParts(c); return !!(p && p.length); };
function levelKernel(c){ const ps = levelParts(c) || []; return (mg, dt) => { let v = 0; for(const p of ps) v += mg*p.frac*Math.exp(-p.k*dt); return v; }; }
/* "an" before a number said with a vowel sound: 8, 11, 18, 80–89, 800s, 11 000 …; "a" otherwise */
const aAn = x => { const s = String(x), i = s.split('.')[0]; return /^8/.test(s) || (/^1[18]/.test(i) && i.length % 3 === 2) ? 'an' : 'a'; };
const hlText = c => c.blend ? __`the half-lives of its parts (${(levelParts(c)||[]).map(p=>__`${p.name} ${p.hl} d`).join(', ')})` : __`${aAn(c.halfLife)} ${c.halfLife}-day half-life`;
let chartState = null;
function levelSeries(c, weeks){
  const now = Date.now();
  const start = now - weeks*7*DAY, end = now + 14*DAY;
  const kern = levelKernel(c), parts = c.blend ? levelParts(c) || [] : [];
  const past = db.logs.filter(l=>l.compoundId===c.id && !l.skipped && l.dose>0).map(l=>({t:+new Date(l.date), mg:l.dose}));
  const firstT = past.length ? Math.min(...past.map(d=>d.t)) : now;
  // projected doses from the schedule, using the planned dose in effect on each day
  const proj = [];
  if(hasSchedule(c)){
    timeline(c, dayStart(now), new Date(end)).forEach(t=>{
      if(t.status==='taken' || t.status==='skipped') return;
      const mg = doseOn(c, t.day); if(!(mg>0)) return;
      const [h,m] = hm(slotTime(c, t)==='night' ? db.settings.night : db.settings.morning);
      const at = new Date(t.day); at.setHours(h,m,0,0);
      proj.push({t: Math.max(+at, now), mg});
    });
  }
  // an even grid, plus the moment before and at every dose in range, so each peak and trough is drawn however short
  // the half-life and however long the range (a fixed grid missed most peaks of a short half-life over a year)
  const N = 280, pts = [];
  const partPts = parts.map(p=>({name:p.name, pts:[]}));
  const ts = new Set();
  for(let i=0;i<=N;i++) ts.add(start + (end-start)*i/N);
  ts.add(now);
  for(const d of past.concat(proj)) if(d.t > start && d.t < end){ ts.add(d.t - 1); ts.add(d.t); }
  for(const t of [...ts].sort((a,b)=>a-b)){
    let v = 0;
    for(const d of past) if(d.t<=t) v += kern(d.mg, t-d.t);
    if(t>now) for(const d of proj) if(d.t<=t) v += kern(d.mg, t-d.t);
    pts.push({t, v: t < firstT ? null : v});   // no estimate before the first logged dose
    parts.forEach((p, j)=>{ let w = 0; for(const d of past) if(d.t<=t) w += d.mg*p.frac*Math.exp(-p.k*(t-d.t)); if(t>now) for(const d of proj) if(d.t<=t) w += d.mg*p.frac*Math.exp(-p.k*(t-d.t)); partPts[j].pts.push({t, v: t < firstT ? null : w}); });
  }
  let nowV = 0; for(const d of past) if(d.t<=now) nowV += kern(d.mg, now-d.t);
  const partNow = parts.map(p=>({name:p.name, v: past.reduce((w, d)=> d.t<=now ? w + d.mg*p.frac*Math.exp(-p.k*(now-d.t)) : w, 0)}));
  const estAt = t => t < firstT ? null : past.reduce((v,d)=> d.t<=t ? v + kern(d.mg, t-d.t) : v, 0);
  return {pts, start, end, now, nowV, firstT, estAt, parts: partPts, partNow};
}
function niceMax(v){
  if(v<=0) return 1;
  const p = 10**Math.floor(Math.log10(v)), n = v/p;
  return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p;
}
/* ================= Levels calibrated to blood tests (licence) =================
   The levels model gives the amount (mg) remaining. For testosterone, logged Total testosterone results turn that into an
   estimate in the lab's units: each result divided by the model's estimate at the time the blood was taken gives a
   scale, and the average scale converts the curve. It's an estimate, never a result, and it gives no dosing advice.
   Rules: results in nmol/L or ng/dL (1 nmol/L = 28.84 ng/dL); at least 2 half-lives of logged doses before the
   test (so the estimate has built up); a test without a time is taken as 7 am (blood tests are usually morning,
   before that day's dose); tests within a day of an injection are near a peak, which the simple model gets wrong
   (oil peaks over 1-3 days), so they're used only when there's no other test. The last 4 usable tests count. */
const T_ESTERS = new Set(['Testosterone cypionate','Testosterone enanthate','Testosterone propionate','Testosterone undecanoate (injection)']);
function levelCalib(c){ return null; }

const fmtLab = (v, unit) => unit==='ng/dL' ? String(Math.round(v)) : String(v >= 10 ? Math.round(v) : __n(round(v, 1)));
/* the words under the chart (and in the doctor report) for a calibrated chart */
function calibText(S, cal){
  if(!cal) return '';
  if(!cal.ok) return cal.why==='none' ? __('Add your Total testosterone blood test results and this chart can also estimate your level in nmol/L.')
    : __('Your Total testosterone results were taken before 2 half-lives of logged doses, so they can’t calibrate this chart yet.');
  const fut = S.pts.filter(p=>p.v!=null && p.t > S.now + DAY/2);
  const u = cal.unit, now = S.nowV*cal.f;
  let t = __`Calibrated to ${cal.n === 1 ? __('your blood test') : __`your ${cal.n} blood tests`}: about ${fmtLab(now, u)} ${u} now`;
  if(cal.n > 1 && cal.spread > 0.05) t += __` (${fmtLab(S.nowV*cal.lo, u)}–${fmtLab(S.nowV*cal.hi, u)} going by each test)`;
  if(fut.length > 4){ const vs = fut.map(p=>p.v); t += __`. On your current schedule, lows around ${fmtLab(Math.min(...vs)*cal.f, u)} and highs around ${fmtLab(Math.max(...vs)*cal.f, u)} ${u}`; }
  t += __('. An estimate from the model, not a blood result.');
  if(cal.spread > 0.3) t += __` Your tests don’t agree closely (${Math.round(cal.spread*100)}% apart): a different lab, test time or product strength can do this, so treat these numbers loosely.`;
  if(cal.onlyPeak) t += __(' Your tests were taken within a day of an injection, near a peak: a test just before a dose calibrates this better.');
  return t;
}
/* Paint the levels chart onto any canvas (the live chart, or an off-screen one for the PDF report). */
function paintLevels(cv, c, weeks, W, H, dpr, col, MONO){
  cv.width = W*dpr; cv.height = H*dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle = col('--card'); g.fillRect(0,0,W,H);
  const S = levelSeries(c, weeks);
  const unit = c.unit;
  const maxV = niceMax(Math.max(1e-9, ...S.pts.filter(p=>p.v!=null).map(p=>p.v))*1.1);
  const cal = levelCalib(c), C = cal && cal.ok ? cal : null;
  const pad = {l:44, r: C ? 50 : 10, t:26, b:24};   // room for the level axis, and the check-in scale outside it
  const x = t => pad.l + (t-S.start)/(S.end-S.start)*(W-pad.l-pad.r);
  const y = v => H - pad.b - v/maxV*(H-pad.t-pad.b);
  g.font = `10px ${MONO}`;
  // grid + y labels
  g.strokeStyle = col('--grid'); g.fillStyle = col('--muted'); g.lineWidth = 1;
  g.textAlign='right'; g.textBaseline='middle';
  for(let i=0;i<=4;i++){
    const v = maxV*i/4, yy = Math.round(y(v))+0.5;
    g.beginPath(); g.moveTo(pad.l, yy); g.lineTo(W-pad.r, yy); g.stroke();
    g.fillText(fmtAmt(v, unit).replace(/ [^\d\s]+$/, ''), pad.l-6, yy);
    if(C && i){ g.textAlign='left'; g.fillText('~'+fmtLab(v*C.f, C.unit), W-pad.r+5, yy); g.textAlign='right'; }
  }
  if(C){ g.textAlign='right'; g.textBaseline='alphabetic'; g.fillText(__v(C.unit), W-2, H-pad.b+14 > H-2 ? H-2 : H-pad.b+14); g.textBaseline='middle'; }
  g.textAlign='right'; g.textBaseline='alphabetic'; g.fillText(uL(unit), pad.l-6, 12); g.textBaseline='middle';
  // x labels weekly
  g.textAlign='center'; g.textBaseline='alphabetic';
  // a label is left out when it would touch the one before it (narrow phones, large text)
  let lastX = -1e9; const xLabel = (txt, xx)=>{ const w = g.measureText(txt).width; if(xx - w/2 < lastX + 10) return; g.fillText(txt, xx, H-6); lastX = xx + w/2; };
  if(weeks >= 40){
    const d0 = new Date(S.start); let m = new Date(d0.getFullYear(), d0.getMonth()+1, 1);
    for(; +m <= S.end; m = new Date(m.getFullYear(), m.getMonth()+2, 1)){
      const xx = x(+m); if(xx < pad.l+14 || xx > W-pad.r-14) continue;
      xLabel(m.toLocaleDateString(LOC,{month:'short'}).toUpperCase(), xx);
    }
  } else {
    const step = weeks>8 ? 14 : 7;
    for(let t = +dayStart(S.start); t <= S.end; t += step*DAY){
      const xx = x(t); if(xx < pad.l+14 || xx > W-pad.r-14) continue;
      xLabel(fmtShort(t), xx);
    }
  }
  // now line
  const nx = Math.round(x(S.now))+0.5;
  g.strokeStyle = col('--muted'); g.setLineDash([2,3]);
  g.beginPath(); g.moveTo(nx, pad.t); g.lineTo(nx, H-pad.b); g.stroke(); g.setLineDash([]);
  // area + line (past solid, future dashed)
  const accent = col('--text'), signal = col('--signal');
  const pastPts = S.pts.filter(p=>p.t<=S.now && p.v!=null), futPts = S.pts.filter(p=>p.t>=S.now && p.v!=null);
  if(pastPts.length>1){
    g.beginPath(); g.moveTo(x(pastPts[0].t), y(0));
    pastPts.forEach(p=>g.lineTo(x(p.t), y(p.v)));
    g.lineTo(x(pastPts[pastPts.length-1].t), y(0)); g.closePath();
    g.fillStyle = accent; g.globalAlpha = 0.07; g.fill(); g.globalAlpha = 1;
  }
  g.lineWidth = 1.6; g.strokeStyle = accent; g.lineJoin='miter';
  const line = (pts, dash)=>{ if(pts.length<2) return; g.setLineDash(dash); g.beginPath(); pts.forEach((p,i)=> i?g.lineTo(x(p.t),y(p.v)):g.moveTo(x(p.t),y(p.v))); g.stroke(); g.setLineDash([]); };
  line(pastPts, []); line(futPts, [5,4]);
  // a blend: each part as a thin line under the total
  if(S.parts && S.parts.length > 1){
    g.save(); g.lineWidth = 1; g.strokeStyle = col('--muted'); g.globalAlpha = 0.8;
    S.parts.forEach(pp=>{ const ps = pp.pts.filter(p=>p.v!=null); if(ps.length<2) return; g.setLineDash([2,3]); g.beginPath(); ps.forEach((p,i)=> i?g.lineTo(x(p.t),y(p.v)):g.moveTo(x(p.t),y(p.v))); g.stroke(); });
    g.restore(); g.setLineDash([]);
  }
  // now marker + direct label
  const ny = y(S.nowV);
  g.fillStyle = col('--card'); g.fillRect(nx-6, ny-6, 12, 12);
  g.fillStyle = signal; g.fillRect(nx-4, ny-4, 8, 8);
  g.fillStyle = col('--text'); g.font = `600 11px ${MONO}`;
  const label = __`NOW ≈ ${fmtEst(S.nowV, unit).toUpperCase()}`;
  const tw = g.measureText(label).width;
  // label sits in the top band, beside the "now" line
  const lx = nx + 6 + tw <= W - pad.r ? nx + 6 : nx - 6 - tw;
  g.textAlign='left'; g.textBaseline='alphabetic'; g.fillText(label, lx, 13);
  // blood tests on the timeline
  const tests = premiumOn() ? labTests().filter(tst=>+tst.at >= S.start && +tst.at <= S.now) : [];
  g.font = `600 9px ${MONO}`; g.textAlign = 'center';
  const marks = tests.map(tst=>{
    const v = S.estAt(+tst.at), mx = x(+tst.at), my = v==null ? H - pad.b : y(v);
    g.fillStyle = col('--card'); g.fillRect(mx-5, my-5, 10, 10);
    g.strokeStyle = signal; g.lineWidth = 2; g.strokeRect(mx-4, my-4, 8, 8);
    g.fillStyle = signal; g.fillText(__('LAB'), mx, Math.max(pad.t+8, my-9));
    return {tst, v, mx, my};
  });
  return {S, x, y, pad, W, H, unit, marks, c, cal};
}
function drawLevels(){
  const cv = $('#levels'); if(!cv) return;
  const c = db.compounds.find(c=>c.id===ui.chartCompound); if(!c) return;
  const css = getComputedStyle(document.documentElement);
  const col = n => css.getPropertyValue(n).trim();
  const MONO = css.getPropertyValue('--mono') || 'monospace';
  chartState = paintLevels(cv, c, ui.chartWeeks, cv.clientWidth, cv.clientHeight, window.devicePixelRatio || 1, col, MONO);
  chartState.feel = drawFeelOverlay(cv, chartState, col);
  const {marks, unit} = chartState;
  const doses = db.logs.filter(l=>l.compoundId===c.id && !l.skipped).length;
  const cal = chartState.cal;
  const S0 = chartState.S, missing = c.blend ? c.blend.filter(p=>!(p.halfLife > 0)).map(p=>p.name) : [];
  let note = __`Estimate from your ${doses} logged ${__p(doses,'dose','doses')} and ${hlText(c)}. Dashed line = planned doses.${S0.parts && S0.parts.length > 1 ? __` Thin lines = each part. Now: ${S0.partNow.map(p=>`${p.name} ≈ ${fmtEst(p.v, unit)}`).join(', ')}.` : ''}${missing.length ? __` ${missing.join(', ')} ${__p(missing.length,'has','have')} no half-life entered, so ${__p(missing.length,'it isn\u2019t','they aren\u2019t')} in the chart.` : ''}${cal && cal.ok ? __(' Left axis: amount remaining; right axis: estimated level.') : __(' It shows amount remaining, not a blood level.')}`;
  const ct = calibText(chartState.S, cal);
  const lines = marks.map(({tst, v})=>`<div class="lab-note">${__`<b>Blood test ${escV(fmtShort(tst.at))}</b> · ${escV(labTimingText(tst.at, c) || __('no dose logged before it'))}${v!=null?__` · est. ${escV(fmtEst(v, unit))} remaining`:''}${tst.key?` · ${escV(tst.key.marker)} ${escV(labValueText(tst.key))} ${escV(tst.key.unit||'')}${tst.key.flag?` (${escV(tst.key.flag)})`:''}`:''}`}</div>`);
  const hidden = !marks.length && premiumOn() && labTests().some(t=>t.at < chartState.S.start) && ui.chartWeeks < 52;
  $('#chartNote').innerHTML = esc(note) + (ct ? `<div class="calib-note${cal.ok ? '' : ' muted'}">${escV(ct)}</div>` : '') + lines.join('') + (hidden ? `<div style="margin-top:8px"><button class="btn btn-outline" data-action="chart-weeks" data-w="52">${__`Show blood tests (1 year)`}</button></div>` : '');
}
function chartHover(ev){
  if(!chartState) return;
  const cv = $('#levels'), tip = $('#chartTip');
  const r = cv.getBoundingClientRect();
  const px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
  const {S, x, y, pad, W} = chartState;
  if(px < pad.l || px > W-pad.r){ tip.hidden = true; return; }
  const mk = (chartState.marks||[]).find(m=>Math.abs(m.mx - px) < 12);
  if(mk){
    const k = mk.tst.key;
    tip.hidden = false;
    tip.innerHTML = `${__`Blood test ${fmtShort(mk.tst.at)}<br>${k?`<b>${escV(k.marker)} ${escV(labValueText(k))} ${escV(k.unit||'')}</b>${k.flag?' '+esc(flagL(k.flag)):''}<br>`:''}${escV(labTimingText(mk.tst.at, chartState.c) || '')}`}`;
    tip.style.left = Math.min(Math.max(mk.mx, 70), W-70)+'px'; tip.style.top = (mk.my-12)+'px';
    return;
  }
  const t = S.start + (px-pad.l)/(W-pad.l-pad.r)*(S.end-S.start);
  let best = null, bi = -1; S.pts.forEach((p, i)=>{ if(p.v!=null && (!best || Math.abs(p.t-t) < Math.abs(best.t-t))){ best = p; bi = i; } });
  if(!best){ tip.hidden = true; return; }
  const partTip = S.parts && S.parts.length > 1 ? S.parts.map(pp=>pp.pts[bi] && pp.pts[bi].v!=null ? `<br>${escV(pp.name)} ${fmtEst(pp.pts[bi].v, chartState.unit)}` : '').join('') : '';
  tip.hidden = false;
  const ci = chartState.feel && chartState.feel.length ? checkinOn(ymd(new Date(best.t))) : null;
  const C = chartState.cal && chartState.cal.ok ? chartState.cal : null;
  tip.innerHTML = `${fmtShort(best.t)}${best.t>S.now?__(' (planned)'):''}<br><i style="background:var(--signal)"></i><b>${fmtEst(best.v, chartState.unit)}</b>${C ? ` · ~${fmtLab(best.v*C.f, C.unit)} ${C.unit}` : ''}${partTip}${ci ? `<br>${__`Felt: ${escV(checkinText(ci))}`}` : ''}`;
  tip.style.left = Math.min(Math.max(x(best.t), 60), W-60)+'px';
  tip.style.top = (y(best.v)-10)+'px';
}

/* ---------- Calendar ---------- */
function calendarItems(from, to){
  // map ymd -> [{c, status, log}]
  const map = {};
  const push = (d, item)=>{ const k=ymd(d); (map[k] = map[k]||[]).push(item); };
  const matched = new Set();
  db.compounds.forEach(c=>{
    timeline(c, from, to).forEach(t=>{
      if(t.log){ matched.add(t.log.id); push(t.log.date, {c, status:t.status, log:t.log, day:t.day, slot:t.slot}); }
      else push(t.day, {c, status:t.status, day:t.day, slot:t.slot});
    });
  });
  db.logs.forEach(l=>{
    if(matched.has(l.id)) return;
    const d = new Date(l.date);
    if(d>=from && d<=addDays(to,1)) push(d, {c:db.compounds.find(c=>c.id===l.compoundId), status:l.skipped?'skipped':'taken', log:l, day:dayStart(d)});
  });
  return map;
}
function renderCalendar(){
  const today = dayStart(new Date());
  if(!ui.calMonth) ui.calMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  if(!ui.calSel) ui.calSel = ymd(today);
  const m0 = ui.calMonth;
  const first = new Date(m0);
  const lead = (first.getDay()+6)%7; // Monday first
  const gridStart = addDays(first, -lead);
  const gridEnd = addDays(gridStart, 41);
  const items = calendarItems(gridStart, gridEnd);
  let cells = DOW_ORDER.map(d=>`<div class="cal-dow">${DOW[d].slice(0,1)}</div>`).join('');
  for(let i=0;i<42;i++){
    const d = addDays(gridStart,i), k = ymd(d);
    const list = items[k] || [];
    const dots = list.slice(0,6).map(it=>`<i class="dot-${it.status}"></i>`).join('');
    const cls = [d.getMonth()!==m0.getMonth()?'out':'', +d===+today?'today':'', k===ui.calSel?'sel':''].join(' ');
    const aria = `${fmtDate(d)}: ${list.length ? list.map(it=>`${it.c?it.c.name:__('Removed')} ${__v(it.status)}`).join(', ') : __('nothing scheduled')}`;
    cells += `<button class="cal-day ${cls}" data-action="cal-sel" data-d="${esc(k)}" aria-label="${escV(aria)}"><span class="d">${d.getDate()}</span><span class="cal-dots">${dots}</span></button>`;
  }
  const monthName = fmtMonth(m0);
  let html = `<div class="card">
    <div class="cal-head">
      <button class="icon-btn" data-action="cal-prev" aria-label="${__`Previous month`}"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
      <h3>${escV(monthName)}</h3>
      <button class="icon-btn" data-action="cal-next" aria-label="${__`Next month`}"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
    </div>
    <div class="cal-grid">${cells}</div>
    <div class="cal-key"><span><i class="dot-taken"></i>${__`Taken`}</span><span><i class="dot-missed"></i>${__`Missed`}</span><span><i class="dot-due"></i>${__`Due`}</span><span><i class="dot-planned"></i>${__`Planned`}</span><span><i class="dot-skipped"></i>${__`Skipped`}</span></div>
  </div>`;
  // selected day detail
  const sel = parseYmd(ui.calSel);
  const list = calendarItems(sel, sel)[ui.calSel] || [];
  html += `<div class="section-label">${escV(fmtDate(sel))}</div><div class="card">`;
  // a dose due this day that was logged early (the day before) shows here too, so the day doesn't look empty
  const earlyHere = [];
  db.compounds.forEach(c=>timeline(c, sel, sel).forEach(t=>{ if(t.log && ymd(t.log.date) !== ui.calSel) earlyHere.push({c, t}); }));
  if(!list.length && !earlyHere.length) html += `<div class="empty small">${__`Nothing scheduled or logged.`}</div>`;
  earlyHere.forEach(({c, t})=>{
    const ld = new Date(t.log.date), early = ld < sel;
    html += `<div class="list-item tap-row" data-action="log-edit" data-id="${esc(t.log.id)}">
      <div class="list-main"><div class="list-title">${escV(c.name)}</div>
      <div class="list-sub">${__`${t.status==='skipped' ? __('Skipped') : __('Taken')} ${early ? __('early') : __('late')} on ${escV(ld.toLocaleDateString(LOC, {weekday:'short'}))} ${escV(fmtShort(ld))}`}</div></div>
      <span class="tag ${t.status==='skipped' ? 'tag-muted' : 'tag-ok'}">${t.status==='skipped' ? __('Skipped') : __('Taken')}</span></div>`;
  });
  list.forEach(it=>{
    const name = it.c ? it.c.name : (it.log && it.log.compoundName) || __('Removed compound');
    if(it.status==='skipped'){
      html += `<div class="list-item tap-row" data-action="log-edit" data-id="${esc(it.log.id)}">
        <div class="list-main"><div class="list-title">${escV(name)}</div><div class="list-sub">${__`Skipped on purpose`}</div></div>
        <span class="tag tag-muted">${__`Skipped`}</span></div>`;
    } else if(it.status==='taken'){
      const l = it.log;
      html += `<div class="list-item tap-row" data-action="log-edit" data-id="${esc(l.id)}">
        <div class="list-main"><div class="list-title">${escV(name)}</div>
        <div class="list-sub">${fmtTime(l.date)}${l.site?' · '+escV(l.site):''}</div></div>
        <div class="list-right"><span class="tag tag-ok">${__`Taken`}</span><div class="small muted" style="margin-top:4px">${fmtAmt(l.dose, l.unit)}</div></div></div>`;
    } else {
      const pill = it.status==='missed' ? ('<span class="tag tag-late">'+__('Missed')+'</span>') : it.status==='due' ? ('<span class="tag tag-due">'+__('Due')+'</span>') : ('<span class="tag tag-muted">'+__('Planned')+'</span>');
      const canLog = it.c && it.day <= today;
      html += `<div class="list-item cal-item"><div class="list-main"><div class="list-title">${escV(name)}</div>
        <div class="list-sub">${it.slot!=null ? __`${it.slot ? __('Night') : __('Morning')} dose of 2` : escV(it.c?scheduleLabel(it.c):'')}</div></div>
        <div class="cal-acts">${pill}${canLog?` <button class="btn btn-tonal" data-action="log" data-id="${esc(it.c.id)}" data-day="${ymd(it.day)}"${it.slot!=null ? ` data-slot="${it.slot}"` : ''} aria-label="${__`Log ${escV(it.c.name)}`}">${__`Log`}</button>`:''}${canLog && it.status!=='planned'?` <button class="btn btn-outline" data-action="skip" data-id="${esc(it.c.id)}" data-day="${ymd(it.day)}"${it.slot!=null ? ` data-slot="${it.slot}"` : ''}>${__`Skip`}</button>`:''}</div></div>`;
    }
  });
  html += `</div>`;
  if(sel <= today && db.settings.checkin !== false){
    const ci = checkinOn(ui.calSel);
    html += ci ? `<div class="card checkin-done tap-row" data-action="checkin-open" data-day="${esc(ui.calSel)}" aria-label="${__`Edit this day's check-in`}"><span class="alert-code" style="color:var(--muted)">${__`CHECK-IN`}</span><span class="small">${escV(checkinText(ci))}${ci.note ? ` · “${escV(ci.note)}”` : ''}</span></div>`
      : `<button class="btn btn-outline btn-block" data-action="checkin-open" data-day="${esc(ui.calSel)}">${__`Add a check-in for this day`}</button>`;
  }
  return html;
}

/* ---------- History ---------- */
function renderHistory(){
  const ids = new Set(db.compounds.map(c=>c.id));
  if(ui.histFilter!=='all' && ui.histFilter!=='removed' && !ids.has(ui.histFilter)) ui.histFilter='all';
  const hasRemoved = db.logs.some(l=>!ids.has(l.compoundId));
  const hasInj = db.compounds.some(c=>!isOral(c)), hasW = (db.weights||[]).length > 0;
  if(!hasInj && ui.histView==='sites') ui.histView = 'doses';
  if(!hasW && ui.histView==='weight') ui.histView = 'doses';
  const vt0 = ui.histView==='sites' || ui.histView==='weight' ? ui.histView : 'doses';
  const viewChip = (v, l) => `<button class="chip ${vt0===v?'active':''}" data-action="hist-view" data-v="${v}" aria-pressed="${vt0===v}">${l}</button>`;
  // Doses, Sites (with injectables) and Weight (once a weight is logged in the check-in)
  const viewTabs = hasInj || hasW ? `<div class="chips hist-view" role="group" aria-label="${__`Show`}">
    ${viewChip('doses', __('Doses'))}${hasInj ? viewChip('sites', __('Sites')) : ''}${hasW ? viewChip('weight', __('Weight')) : ''}</div>` : '';
  if(ui.histView==='weight') return viewTabs + weightViewHtml();
  if(ui.histView==='sites'){
    // the compound filter: injectables only (the map is about injection sites)
    const injIds = new Set(db.compounds.filter(c=>!isOral(c)).map(c=>c.id));
    if(ui.histFilter!=='all' && !injIds.has(ui.histFilter)) ui.histFilter = 'all';
    const injC = db.compounds.filter(c=>!isOral(c) && (inProtocol(c) || db.logs.some(l=>l.compoundId===c.id)));
    return viewTabs + (injC.length > 1 ? `<div class="chips"><button class="chip ${ui.histFilter==='all'?'active':''}" data-action="hist-filter" data-f="all">${__`All`}</button>${injC.map(c=>`<button class="chip ${ui.histFilter===c.id?'active':''}" data-action="hist-filter" data-f="${esc(c.id)}">${escV(c.name)}</button>`).join('')}</div>` : '') + renderSites() + reportBtnHtml();
  }
  // the compound filter only when there's something to choose between
  const filterC = db.compounds.filter(c=>inProtocol(c) || db.logs.some(l=>l.compoundId===c.id));
  let html = viewTabs + (filterC.length + (hasRemoved ? 1 : 0) > 1 || ui.histFilter!=='all' ? `<div class="chips">
    <button class="chip ${ui.histFilter==='all'?'active':''}" data-action="hist-filter" data-f="all">${__`All`}</button>
    ${filterC.map(c=>`<button class="chip ${ui.histFilter===c.id?'active':''}" data-action="hist-filter" data-f="${esc(c.id)}">${escV(c.name)}</button>`).join('')}
    ${hasRemoved?`<button class="chip ${ui.histFilter==='removed'?'active':''}" data-action="hist-filter" data-f="removed">${__`Removed`}</button>`:''}
  </div>` : '');
  const list = db.logs.filter(l=> ui.histFilter==='all' || (ui.histFilter==='removed' ? !ids.has(l.compoundId) : l.compoundId===ui.histFilter))
    .slice().sort((a,b)=>+new Date(b.date) - +new Date(a.date));
  if(!list.length) return html + `<div class="card"><div class="empty">${ui.histFilter==='all' ? `${__`Nothing logged yet. Doses you log appear here, newest first.`}<br><span class="small">${__`Switching from another app?`}</span><br><button class="btn btn-outline" data-action="dose-import" style="margin-top:8px">${__`Import a CSV`}</button>` : __('Nothing logged for this one yet.')}</div></div>` + reportBtnHtml();
  const byId = {}; db.compounds.forEach(c=>{ byId[c.id] = c; });
  const limit = ui.ihLimit || 60;
  let lastDay = null, open = false;
  list.slice(0, limit).forEach(l=>{
    const c = byId[l.compoundId];
    const day = fmtDate(l.date);
    if(day!==lastDay){ if(open) html += '</div>'; html += `<div class="day-label">${escV(day)}</div><div class="card">`; open = true; lastDay = day; }
    const vt = logVolText(l, c);
    html += `<div class="list-item tap-row" data-action="log-edit" data-id="${esc(l.id)}">
      <div class="list-main"><div class="list-title">${escV(c ? c.name : (l.compoundName || __('Removed compound')))}</div>
        <div class="list-sub mono">${fmtTime(l.date)}${vt?` · ${escV(vt)}`:''}${l.site?' · '+escV(l.site):''}${l.labFix ? ` · <span class="lab-tag">${__`lab-corrected (logged as ${escV(fmtAmt(l.labFix.dose, l.unit))})`}</span>` : ''}</div>
        ${l.notes?`<div class="list-note">${escV(l.notes)}</div>`:''}
      </div>
      <div class="list-right">${l.skipped ? ('<span class="tag tag-muted">'+__('Skipped')+'</span>') : `<div class="big">${fmtAmt(l.dose, l.unit || (c&&c.unit))}</div>`}</div>
    </div>`;
  });
  if(open) html += '</div>';
  if(list.length > limit) html += `<button class="btn btn-outline btn-block" data-action="ih-more">${__`Show older doses (${list.length - limit} more)`}</button>`;
  return html + reportBtnHtml();
}
/* The doctor report lives under History in both editions */
function reportBtnHtml(){
  if(!db.compounds.length) return '';
  return `<div class="section-label">${__`Doctor report`}</div><div class="card"><p class="small muted" style="margin:0 0 10px">${__`A PDF of your regimen, adherence, estimated levels${premiumOn() ? __(', blood tests') : ''} and dose log, to share with your doctor.`}</p>
    <button class="btn btn-block" data-action="report">${__`Create doctor report`}</button></div>`;
}

/* ---------- Labs ---------- */
/* One entry per blood test (date + time), with a representative result for labels. */
let _labTestsCache = null;
function labTests(){ return _labTestsCache || (_labTestsCache = labTestsCalc()); }
function labTestsCalc(){
  const by = {};
  db.labs.forEach(r=>{ const k = `${r.date} ${r.time||'12:00'}`; (by[k] = by[k] || []).push(r); });
  const pref = ['Total testosterone','Free testosterone','Oestradiol (E2)','Haematocrit'];
  return Object.entries(by).map(([k, rows])=>{
    const [d, tm] = k.split(' '); const at = parseYmd(d); const [h,m] = hm(tm); at.setHours(h,m,0,0);
    if(!rows.some(r=>r.time)) at.approx = true;      // no time given: timing is only known to the day
    const key = pref.map(p=>rows.find(r=>r.marker===p)).find(Boolean) || rows.find(r=>r.flag) || rows[0];
    return {date:d, at, rows, key};
  }).sort((a,b)=>a.at-b.at);
}
/* Test time unknown: count whole days, and say "same day as" when a dose was logged that day (before or after is unknown). */
function labTimingDays(at, onlyCompound){
  const day = dayStart(at), end = +addDays(day, 1);
  const list = (onlyCompound ? [onlyCompound] : db.compounds.filter(notSupp)).map(c=>{
    const a = (logsByCompound().get(c.id) || []).filter(e=>!e.l.skipped && e.t < end);
    const last = a[a.length-1]; if(!last) return null;
    const d = diffDays(day, dayStart(last.t));
    return d <= 45 ? {c, d} : null;
  }).filter(Boolean);
  return list.map(({c, d})=>d===0 ? __`same day as ${c.name}` : __`${d} d after ${c.name}`).join(', ');
}
/* "2.1 d after Test Cyp" — time since the last logged dose before a blood test. */
/* Logs grouped by compound, oldest first (rebuilt after every change) */
let _logIdx = null;
function logsByCompound(){
  if(_logIdx) return _logIdx;
  const m = new Map();
  for(const l of db.logs){ let a = m.get(l.compoundId); if(!a) m.set(l.compoundId, a = []); a.push({l, t:+new Date(l.date)}); }
  for(const a of m.values()) a.sort((x,y)=>x.t - y.t);
  return _logIdx = m;
}
function labTimingText(at, onlyCompound){
  if(at && at.approx) return labTimingDays(at, onlyCompound);
  const lim = +at;
  const list = (onlyCompound ? [onlyCompound] : db.compounds.filter(notSupp)).map(c=>{
    const a = logsByCompound().get(c.id) || [];
    let lo = 0, hi = a.length - 1, idx = -1;          // last log at or before `at`
    while(lo <= hi){ const mid = (lo+hi) >> 1; if(a[mid].t <= lim){ idx = mid; lo = mid+1; } else hi = mid-1; }
    while(idx >= 0 && a[idx].l.skipped) idx--;
    return idx >= 0 ? {c, hrs:(lim - a[idx].t)/36e5} : null;
  }).filter(x=>x && x.hrs < 24*45);
  if(!list.length) return '';
  return list.map(({c, hrs})=>__`${hrs < 48 ? Math.round(hrs)+__(' h') : __n(round(hrs/24,1))+__(' d')} after ${c.name}`).join(', ');
}
function labGroups(){
  const g = Object.create(null);     // marker names come from imports: no prototype to collide with
  db.labs.forEach(r=>{ (g[r.marker] = g[r.marker] || []).push(r); });
  Object.values(g).forEach(a=>a.sort((x,y)=>parseYmd(x.date)-parseYmd(y.date)));
  return g;
}
function sparkSvg(vals){
  if(vals.length<2) return '';
  const W=84, H=30, p=4, mn=Math.min(...vals), mx=Math.max(...vals), span = (mx-mn)||1;
  const pts = vals.map((v,i)=>[p+i*(W-2*p)/(vals.length-1), H-p-(v-mn)/span*(H-2*p)]);
  const last = pts[pts.length-1];
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-linejoin="round" points="${pts.map(q=>q.map(n=>n.toFixed(1)).join(',')).join(' ')}"/><rect x="${last[0]-3}" y="${last[1]-3}" width="6" height="6" fill="var(--signal)"/></svg>`;
}
function labValueText(r){ return `${r.qual||''}${__n(round(r.value, 3))}`; }
/* a result outside the lab's range: H or L in English (as stored), an arrow in other languages */
const flagL = f => f ? __(f, 'lab flag') : '';
function labFlagTag(r){ return r && r.flag ? `<span class="tag tag-late" title="${__`${r.flag==='H'?__('Above'):__('Below')} the lab's reference range`}">${esc(flagL(r.flag))}</span>` : ''; }

/* ---------- Setup ---------- */
function renderSetup(){
  const s = db.settings;
  let html = `<div class="section-label">${__`Compounds`}</div><div class="card">`;
  if(!db.compounds.some(inProtocol)) html += `<div class="empty small">${__`No compounds in your protocol.`}</div>`;
  db.compounds.filter(inProtocol).forEach(c=>{
    const stock = stockInfo(c);
    html += `<div class="list-item tap-row" data-action="compound-edit" data-id="${esc(c.id)}">
      <div class="list-main"><div class="list-title">${escV(c.name)}</div>
      <div class="list-sub">${escV(strengthText(c))}${c.form==='powder'?__(' (reconstituted)'):''}${labTested(c) ? __(' · lab-tested') : ''} · ${isOral(c) ? routeLabel(c) : escV(c.route)} · ${escV(scheduleLabel(c))}</div>
      <div class="list-sub">${currentPause(c)?(__('<b>Paused</b> ·')+' '):''}${c.dosePerInj?fmtAmt(c.dosePerInj,c.unit)+(isOral(c) ? __(' per dose') : __(' per injection')):__('No planned dose')}${doseChangeNote(c)}${cycleNote(c)}${stock?__` · ${round(stock.rem,2)}/${round(c.vial.sizeMl,2)} ${escV(volUnit(c,2))} in ${contW(c)}`:''}${c.halfLife?__` · t½ ${c.halfLife}d`:''}</div></div>
      <svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>
    </div>`;
  });
  html += `</div><button class="btn btn-block" data-action="compound-add">${__`Add compound`}</button>`;
  const later = db.compounds.filter(c=>!inProtocol(c));
  if(later.length) html += `<div class="section-label">${__`In stock, not in use`}</div><div class="card">${later.map(c=>`<div class="list-item tap-row" data-action="compound-edit" data-id="${esc(c.id)}">
      <div class="list-main"><div class="list-title">${escV(c.name)}</div><div class="list-sub">${escV(strengthLabel(c))}${stockTracked(c) || c.vial ? __` · ${escV(fmtStock(onHand(c).totalMg, c.unit))} on hand` : ''}</div></div>
      <button class="btn btn-outline" data-action="stock-use" data-id="${esc(c.id)}">${__`Start using`}</button></div>`).join('')}</div>`;

  html += `<div class="section-label">${__`Stock`}</div><div class="card">
    <div class="field" style="margin:0"><label for="setLow">${__`Warn when doses left in the open vial or bottle is at or below`}</label>
    <input type="number" id="setLow" min="0" max="20" step="1" inputmode="numeric" value="${esc(s.lowStockDoses)}"></div>
    <div class="row2" style="margin-top:12px">
      <div class="field" style="margin:0"><label for="setLead">${__`Delivery takes (days)`}</label><input type="number" id="setLead" min="0" max="120" step="1" inputmode="numeric" value="${esc(leadDays())}"></div>
      <div class="field" style="margin:0"><label for="setCur">${__`Currency symbol`}</label><input id="setCur" maxlength="4" autocomplete="off" value="${esc(s.currency || '$')}"></div>
    </div>
    <div class="hint" style="margin-top:6px">${__`The Stock tab tells you when to reorder so new vials arrive before you run out.`}</div>
  </div>`;
  html += `<div class="section-label">${__`Check-in`}</div><div class="card">
    <div class="switch-row"><div><div class="list-title">${__`Daily check-in`}</div><div class="list-sub">${__`Rate energy, mood, libido and sleep, and note site reactions. Shown against your estimated levels and in the doctor report.`}</div></div>
      <label class="switch"><input type="checkbox" id="setCheckin" ${s.checkin!==false?'checked':''} aria-label="${__`Daily check-in`}"><span></span></label></div>
    <div class="field" style="margin:10px 0 0"><label for="setWUnit">${__`Body weight in`}</label>
      <select id="setWUnit">${[['kg',__('Kilograms (kg)')],['lb',__('Pounds (lb)')],['st',__('Stones and pounds (st lb)')]].map(([v,l])=>`<option value="${v}" ${wUnit()===v?'selected':''}>${l}</option>`).join('')}</select></div>
  </div>`;

  html += `<p class="small muted" style="text-align:center; margin:18px 8px 4px">${__`Planning tool only. Doses, draw volumes and level estimates come from what you enter. Check them against your prescription.`}</p>`;
  return html;
}

/* ================= Search =================
   The magnifier in the top bar. Finds features by name and by the words people use for them ("scale" finds weigh-ins,
   "E2" finds blood tests), plus your own compounds, exercises, templates and blood test markers, and takes you there:
   it opens the right section and tab, then opens the sheet or scrolls to the setting and highlights it briefly.
   Everything runs on the phone. Licence features are listed in every edition: without a licence they lead to the
   page that explains them. Add an entry here with every new feature (a test opens each one).
   go: m mode, tab, act an action to run (with data), sel/label the setting or section to highlight. p: needs a licence
   (which promo page explains it). on: 'native' (Android app only), 'web' (iPhone web app only) or 'locked' (only
   without a licence). info: a short answer shown instead of going anywhere. opt: the highlighted
   part only shows with some data (check-ins, a profile, no workout running), so you may just land on the tab. */
const SEARCH_FEATURES = [
  // Protocol
  {id:'today', t:__('Today'), w:__('Protocol'), k:'home due doses dashboard skip missed late overdue', go:{m:'inj', tab:'today'}},
  {id:'log', t:__('Log a dose'), w:__('Protocol › Today'), k:'injection shot take record jab pin add dose', go:{m:'inj', tab:'today', act:'log'}},
  {id:'levels', t:__('Estimated levels chart'), w:__('Protocol › Today'), k:'level blood concentration graph serum curve peak trough half life pharmacokinetics', go:{m:'inj', tab:'today', label:__('Estimated levels')}},
  {id:'feel', t:__('How you’ve felt'), w:__('Protocol › Today'), k:'mood energy libido sleep check in chart symptoms', opt:1, go:{m:'inj', tab:'today', label:__('How you')}},
  {id:'checkin', t:__('Daily check-in'), w:__('Protocol › Today'), k:'mood energy libido sleep rate feeling journal reaction site reaction', go:{m:'inj', tab:'today', act:'checkin-open'}},
  {id:'calendar', t:__('Calendar'), w:__('Protocol'), k:'schedule month planned missed taken plan days', go:{m:'inj', tab:'calendar'}},
  {id:'history', t:__('Dose history'), w:__('Protocol › History'), k:'log past injections entries list', go:{m:'inj', tab:'history'}},
  {id:'topical', t:__('Gels, creams, patches and pellets'), w:__('Protocol › Add or edit a compound'), k:'gel cream patch pellet pump sachet topical skin transdermal implant testogel androgel', go:{m:'inj', tab:'setup', act:'compound-add'}},
  {id:'weightchart', t:__('Weight chart with your doses'), w:__('Protocol › History'), k:'weight chart trend bodyweight scale graph loss gain glp-1 semaglutide tirzepatide doses', go:{m:'inj', tab:'history', act:'hist-view', data:{v:'weight'}}},
  {id:'widget', t:__('Home-screen widget'), w:__('Setup › App settings'), k:'widget home screen today due next dose', on:'native', go:{tab:'app', label:__('Home-screen widget')}},
  {id:'sitemap', t:__('Injection site map'), w:__('Protocol › History'), k:'site rotation body map glute delt quad ventroglute where inject', go:{m:'inj', tab:'history', act:'hist-view', data:{v:'sites'}}},
  {id:'reactions', t:__('Site reactions by batch, needle and site'), w:__('Protocol › History › Sites'), k:'reaction sore lump red itchy bruise heat map pip post injection pain batch lot needle gauge', go:{m:'inj', tab:'history', act:'hist-view', data:{v:'sites'}}},
  {id:'report', t:__('Doctor report (PDF)'), w:__('Protocol › History'), k:'pdf share gp physician clinic print summary export report', go:{m:'inj', tab:'history', act:'report'}},
  {id:'stock', t:__('Stock'), w:__('Protocol'), k:'inventory vials bottles supply reorder order run out left remaining', go:{m:'inj', tab:'stock'}},
  {id:'stockadd', t:__('Add stock'), w:__('Protocol › Stock'), k:'new vial bottle bought order delivery inventory', go:{m:'inj', tab:'stock', act:'stock-new'}},
  {id:'supplies', t:__('Supplies (needles, swabs, sharps bin)'), w:__('Protocol › Stock'), k:'needles syringes pins swabs alcohol wipes bac water bacteriostatic sharps bin container run out consumables', go:{m:'inj', tab:'stock', label:__('Supplies')}},
  {id:'batches', t:__('Vial batches'), w:__('Protocol › Stock'), k:'batch lot number vial bottle trace compare bad batch', go:{m:'inj', tab:'stock'}},
  {id:'blend', t:__('Blends (several compounds in one vial)'), w:__('Protocol › Add or edit a compound'), k:'blend '+'sustanon sust '+'mix peptide blend multi ester tri test test blend', go:{m:'inj', tab:'setup', act:'compound-add'}},
  {id:'nasal', t:__('Nasal sprays and under-the-tongue drops'), w:__('Protocol › Add or edit a compound'), k:'nasal spray sublingual under the tongue drops troche spray pen', go:{m:'inj', tab:'setup', act:'compound-add'}},
  {id:'compounds', t:__('Compounds in your protocol'), w:__('Protocol › Setup'), k:'medication medicine drug schedule protocol regimen edit pause cycle stop end break taper delete remove dose change frequency eod twice weekly', go:{m:'inj', tab:'setup', label:__('Compounds')}},
  {id:'compoundadd', t:__('Add a compound'), w:__('Protocol › Setup'), k:'new medication medicine drug testosterone cypionate enanthate propionate undecanoate '+'sustanon '+'hcg gonadotropin anastrozole arimidex letrozole exemestane aromasin tamoxifen nolvadex clomiphene clomid enclomiphene cabergoline '+'nandrolone deca npp trenbolone tren masteron drostanolone primobolan boldenone equipoise eq winstrol stanozolol anavar oxandrolone dianabol metandienone turinabol bpc tb500 ipamorelin cjc '+'peptide tesamorelin hgh growth hormone somatropin igf semaglutide ozempic wegovy tirzepatide mounjaro '+'retatrutide cagrilintide '+'pt141 vitamin d fish oil oral tablet supplement schedule', go:{m:'inj', tab:'setup', act:'compound-add'}},
  {id:'draw', t:__('Syringe draw (mL and units)'), w:__('Protocol › Add or edit a compound'), k:'syringe units ml volume draw how much insulin barrel concentration mg/ml calculator', go:{m:'inj', tab:'setup', label:__('Compounds')}},
  {id:'reconst', t:__('Reconstitution (powder and water)'), w:__('Protocol › Add or edit a compound'), k:'reconstitute bac water bacteriostatic powder peptide mix vial', go:{m:'inj', tab:'setup', act:'compound-add'}},
  {id:'lowstock', t:__('Low stock warning'), w:__('Protocol › Setup › Stock'), k:'reorder warn running out delivery days currency', go:{m:'inj', tab:'setup', sel:'#setLow'}},
  {id:'checkinset', t:__('Check-in on or off'), w:__('Protocol › Setup'), k:'daily check in turn off disable', go:{m:'inj', tab:'setup', sel:'#setCheckin'}},
  {id:'wunit', t:__('Weight units (kg, lb, st)'), w:__('Protocol › Setup'), k:'kilograms pounds lbs lb stones stone st units imperial metric body weight', go:{m:'inj', tab:'setup', sel:'#setWUnit'}},
  {id:'labs', t:__('Blood tests'), w:__('Protocol › Labs'), k:'labs bloodwork blood work results markers e2 estradiol oestradiol hematocrit haematocrit psa lipids cholesterol testosterone level shbg lh fsh prolactin', p:'labs', go:{m:'inj', tab:'labs'}},
  {id:'labimport', t:__('Import a lab PDF'), w:__('Protocol › Labs'), k:'pdf report blood test upload scan results roidsafe', p:'labs', go:{m:'inj', tab:'labs', act:'lab-import'}},
  {id:'labadd', t:__('Add blood test results by hand'), w:__('Protocol › Labs'), k:'enter manual results markers bloodwork', p:'labs', go:{m:'inj', tab:'labs', act:'lab-add'}},
  {id:'labplan', t:__('Blood test plan and reminders'), w:__('Protocol › Labs'), k:'when next blood test schedule reminder bloodwork due', p:'labs', go:{m:'inj', tab:'labs', act:'lab-plan'}},
  {id:'csvimport', t:__('Import doses from a CSV'), w:__('Setup › App settings › Backup'), k:'csv spreadsheet excel import other app switch transfer migrate my trt app regimen shotlee', go:{tab:'app', act:'dose-import'}},
  {id:'csvexport', t:__('Export doses as a CSV'), w:__('Setup › App settings › Backup'), k:'csv spreadsheet excel export sheets download', go:{tab:'app', act:'dose-export'}},
  // Training
  {id:'workout', t:__('Start a workout'), w:__('Training › Workout'), k:'gym lift lifting session train exercise begin', p:'train', go:{m:'train', tab:'workout'}},
  {id:'pastwk', t:__('Log a past workout'), w:__('Training › History'), k:'yesterday forgot add missed earlier session', p:'train', go:{m:'train', tab:'thistory', act:'wk-past'}},
  {id:'cardio', t:__('Run, walk, hike or treadmill'), w:__('Training › Workout'), k:'cardio gps running jog walk hike treadmill route distance pace', p:'train', opt:1, go:{m:'train', tab:'workout', label:__('Cardio')}},
  {id:'chapters', t:__('Chapters: your history in phases'), w:__('Training › History'), k:'chapters phases blocks cycles blast cruise compare cycle protocol periods programme what changed side by side', p:'train', go:{m:'train', tab:'thistory', act:'chapters'}},
  {id:'rewind', t:__('Rewind: your journey'), w:__('Training › History'), k:'rewind time machine timeline journey then and now before after progress compare history look back months ago year ago transformation share milestones timelapse video photos poses', p:'train', go:{m:'train', tab:'thistory', act:'rewind'}},
  {id:'thistory', t:__('Training history'), w:__('Training › History'), k:'past workouts sessions log runs', p:'train', go:{m:'train', tab:'thistory'}},
  {id:'records', t:__('Personal bests'), w:__('Training › Records'), k:'pr pb records one rep max 1rm e1rm strongest best lift', p:'train', go:{m:'train', tab:'records'}},
  {id:'templates', t:__('Workout templates'), w:__('Training › Templates'), k:'routine plan split program workout plan push pull legs', p:'train', go:{m:'train', tab:'templates'}},
  {id:'tplnew', t:__('New template'), w:__('Training › Templates'), k:'create routine plan', p:'train', go:{m:'train', tab:'templates', act:'tpl-new'}},
  {id:'programme', t:__('Programmes and deload weeks'), w:__('Training › Workout'), k:'program programme block periodisation deload weeks plan progression', p:'train', go:{m:'train', tab:'workout', act:'prog-new'}},
  {id:'muscles', t:__('Muscles worked (muscle map)'), w:__('Training › Workout'), k:'muscle map body heatmap volume sets per week weekly undertrained balance chest back legs arms shoulders lagging', p:'train', opt:1, go:{m:'train', tab:'workout', label:__('Muscles worked')}},
  {id:'exmuscles', t:__('Set an exercise\u2019s muscles'), w:__('Training › Setup › Exercises'), k:'muscles worked exercise target primary secondary main helping', p:'train', go:{m:'train', tab:'setup', act:'tr-exlib'}},
  {id:'aiprog', t:__('Paste a programme'), w:__('Training › Templates'), k:'ai import plan program programme coach pdf paste copy templates', p:'train', on:'native', go:{m:'train', tab:'templates', act:'ai-prog'}},
  {id:'catchup', t:__('Catch-up workout'), w:__('Training › Workout'), k:'catch up lagging neglected untrained muscles suggested workout generate plan recommend least trained balance supersets presets favourite exercise never suggest swap', p:'train', opt:1, go:{m:'train', tab:'workout', label:__('Catch-up workout')}},
  {id:'mtargets', t:__('Weekly muscle targets'), w:__('Training › Workout'), k:'target sets per week muscle volume goal how many sets weekly hypertrophy', p:'train', go:{m:'train', tab:'workout', act:'mt-open'}},
  {id:'sore', t:__('Sore muscles today'), w:__('Training › Workout › Catch-up workout'), k:'sore doms aching stiff rest muscle recovery', p:'train', go:{m:'train', tab:'workout', act:'cu-sore'}},
  {id:'rest', t:__('Rest timer'), w:__('Training › Setup'), k:'rest time between sets timer countdown seconds', p:'train', go:{m:'train', tab:'setup', act:'tr-defrest'}},
  {id:'progression', t:__('Weight jump for progression'), w:__('Training › Setup'), k:'increment increase kg progressive overload suggestion', p:'train', go:{m:'train', tab:'setup', sel:'#setTrInc'}},
  {id:'exlib', t:__('Exercises'), w:__('Training › Setup'), k:'exercise library list add custom movement', p:'train', go:{m:'train', tab:'setup', act:'tr-exlib'}},
  {id:'strong', t:__('Import from Strong'), w:__('Training › Setup'), k:'strong app csv import workouts history transfer hevy', p:'train', go:{m:'train', tab:'setup', act:'tr-strong'}},
  {id:'hrlive', t:__('Live heart rate (Bluetooth)'), w:__('Health › Setup'), k:'heart rate monitor chest strap bluetooth band watch broadcast hr zones live bpm', p:'health', on:'native', go:{m:'health', tab:'setup', label:__('Live heart rate')}},
  // Health
  {id:'hoverview', t:__('Health overview'), w:__('Health'), k:'watch data readiness today recovery', p:'health', on:'native', go:{m:'health', tab:'hoverview'}},
  {id:'readiness', t:__('Readiness score'), w:__('Health › Overview'), k:'recovery ready train today score hrv sleep', p:'health', on:'native', go:{m:'health', tab:'hoverview', act:'rd-open'}},
  {id:'trends', t:__('Watch data trends'), w:__('Health › Trends'), k:'charts sleep resting heart rate hrv steps spo2 blood oxygen calories blood pressure', p:'health', on:'native', go:{m:'health', tab:'htrends'}},
  {id:'coach', t:__('Check-in for your coach'), w:__('Health › Weekly'), k:'coach check in weekly update send share photos weight training prep report image', p:'health', go:{m:'health', tab:'hweek', act:'coach-checkin'}},
  {id:'weekly', t:__('Weekly report'), w:__('Health › Weekly'), k:'week summary adherence volume review', p:'health', go:{m:'health', tab:'hweek'}},
  {id:'body', t:__('Body profile'), w:__('Health › Body'), k:'height age sex profile bmi body', p:'health', go:{m:'health', tab:'hbody'}},
  {id:'weighin', t:__('Weigh in'), w:__('Health › Body'), k:'weight scale bodyweight weigh log kg lb', p:'health', go:{m:'health', tab:'hbody', act:'weight-log'}},
  {id:'bp', t:__('Blood pressure'), w:__('Health › Body'), k:'bp systolic diastolic cuff monitor hypertension pulse mmhg', p:'health', go:{m:'health', tab:'hbody', act:'bp-log'}},
  {id:'warmup', t:__('Warm-up sets and plates'), w:__('Training › Workout › ⋯ on an exercise'), k:'warm up warmup plate calculator bar barbell loading ramp', p:'train', go:{m:'train', tab:'workout', act:'warmup-open'}},
  {id:'weighthist', t:__('Weight history'), w:__('Health › Body'), k:'weight trend chart bodyweight scale graph', p:'health', go:{m:'health', tab:'hbody', act:'weight-history'}},
  {id:'measure', t:__('Body measurements'), w:__('Health › Body'), k:'waist chest arms tape measure circumference', p:'health', go:{m:'health', tab:'hbody', act:'meas-add'}},
  {id:'photobooth', t:__('Photo booth: progress photos that line up'), w:__('Health › Body'), k:'camera take progress photo booth ghost outline overlay same pose line up level timer hands free front side back check-in physique', p:'health', go:{m:'health', tab:'hbody', act:'photo-booth'}},
  {id:'photoimport', t:__('Import progress photos'), w:__('Health › Body'), k:'import photos google photos gallery album bulk many old pictures progress check-in physique dates', p:'health', go:{m:'health', tab:'hbody', act:'photo-import'}},
  {id:'photos', t:__('Progress photos'), w:__('Health › Body'), k:'photo picture compare before after physique', p:'health', go:{m:'health', tab:'hbody', label:__('Progress photos')}},
  {id:'macros', t:__('Calories and macros'), w:__('Health › Body'), k:'tdee calories macros protein carbs fat diet nutrition targets cut bulk maintenance', p:'health', opt:1, go:{m:'health', tab:'hbody', label:__('Daily')}},
  {id:'hrmax', t:__('Heart-rate zones and max'), w:__('Health › Setup'), k:'max heart rate zones hr max bpm', p:'health', on:'native', go:{m:'health', tab:'setup', sel:'#setHrMax'}},
  {id:'hc', t:__('Health Connect (watch data)'), w:__('Health › Setup'), k:'watch smartwatch ring scale wearable health connect sync permissions sleep steps import', p:'health', on:'native', go:{m:'health', tab:'setup', label:__('Watch data')}},
  // App settings
  
  {id:'ai', t:__('On-device AI (Gemini Nano)'), w:__('Setup › App settings'), k:'ai gemini nano artificial intelligence smart assistant on device model download', on:'native', pe:'lic', go:{tab:'app', label:__('On-device AI')}},
  {id:'appset', t:__('App settings'), w:__('Setup'), k:'settings preferences options', go:{tab:'app'}},
  {id:'fullapp', t:__('What the full app adds'), w:__('Licence'), k:'premium pro full buy price cost upgrade licence license unlock pay purchase key', on:'locked', go:{m:'train', tab:'tpromo'}},
  {id:'dark', t:__('Dark mode'), w:__('Follows your phone'), k:'dark light mode theme night colours colors appearance', info:__('ETS follows your phone\u2019s light or dark setting. Change it in your phone\u2019s display settings.')},
  {id:'reminders', t:__('Dose reminders'), w:__('Setup › App settings'), k:'notifications notify alert alarm morning night remind', on:'native', go:{tab:'app', sel:'#setRem'}},
  {id:'privnotif', t:__('Private reminders'), w:__('Setup › App settings'), k:'discreet hide compound names notifications privacy', go:{tab:'app', sel:'#setPrivNotif'}},
  {id:'calrem', t:__('Calendar reminders'), w:__('Setup › App settings'), k:'ical calendar reminders iphone apple google calendar events', on:'web', go:{tab:'app', act:'cal-export'}},
  {id:'cirem', t:__('Check-in reminder'), w:__('Setup › App settings'), k:'notification daily check in remind', on:'native', go:{tab:'app', sel:'#setCiRem'}},
  {id:'weeklyrem', t:__('Weekly report notification'), w:__('Setup › App settings'), k:'notification sunday summary', on:'native', pe:1, go:{tab:'app', sel:'#setWeekly'}},
  {id:'lock', t:__('App lock'), w:__('Setup › App settings › Privacy'), k:'fingerprint face pin password biometric secure privacy lock', on:'native', go:{tab:'app', sel:'#setLock'}},
  {id:'screens', t:__('Block screenshots'), w:__('Setup › App settings › Privacy'), k:'screenshot recent apps hide privacy secure', on:'native', go:{tab:'app', sel:'#setSecure'}},
  {id:'backup', t:__('Back up and restore'), w:__('Setup › App settings › Backup'), k:'backup restore export save transfer new phone copy data', go:{tab:'app', label:__('Backup')}},
  {id:'autobackup', t:__('Daily automatic backup'), w:__('Setup › App settings › Backup'), k:'auto backup automatic daily documents', on:'native', go:{tab:'app', sel:'#setAutoBackup'}},
  {id:'bkpass', t:__('Backup password'), w:__('Setup › App settings › Backup'), k:'encrypt encryption password protect backup', go:{tab:'app', act:'backup-pass'}},
  {id:'schedpreview', t:__('See a schedule before changing it'), w:__('Protocol › Setup › a compound'), k:'preview compare schedule frequency split dose levels peak trough what if', go:{m:'inj', tab:'setup'}},
  {id:'remindagain', t:__('Remind me again'), w:__('Setup › App settings'), k:'second reminder repeat nag missed not logged follow up', on:'native', go:{tab:'app', sel:'#setRemAgain'}},
  {id:'restore', t:__('Restore a backup'), w:__('Setup › App settings › Backup'), k:'restore import backup new phone', go:{tab:'app', act:'import'}},
  {id:'gdrive', t:__('Google Drive backups'), w:__('Setup › App settings'), k:'google drive cloud backup sign in account', on:'native', go:{tab:'app', label:__('Google')}},
  {id:'usage', t:__('Anonymous usage count'), w:__('Setup › App settings'), k:'usage statistics analytics privacy tracking turn off', go:{tab:'app', sel:'#setUsage'}},
  {id:'licence', t:__('Licence key'), w:__('Setup › App settings'), k:'licence license key activate unlock full app buy premium devices', go:{tab:'app', label:__('Licence')}},
  {id:'updates', t:__('App updates'), w:__('Setup › App settings'), k:'update new version download upgrade changelog', on:'native', pe:1, go:{tab:'app', label:__('App updates')}},
  {id:'launcher', t:__('Home-screen launcher'), w:__('Setup › App settings'), k:'launcher widget home screen summary', on:'native', go:{tab:'app', label:__('Home-screen launcher')}},
  {id:'about', t:__('About and version'), w:__('Setup › App settings'), k:'version about edition help support contact email feedback bug', go:{tab:'app', label:__('About')}},
];
const SEARCH_SUGGEST = ['log', 'weighin', 'report', 'backup', 'labs', 'workout'];
const srNorm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9а-я.%]+/g,' ').replace(/ae|oe/g,'e').trim();   // haematocrit = hematocrit, oestradiol = estradiol
function srLev1(a, b){        // true when a and b are within one edit (a typo)
  if(Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while(i < a.length && j < b.length){
    if(a[i]===b[j]){ i++; j++; continue; }
    if(++d > 1) return false;
    if(a.length > b.length) i++; else if(b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
function searchFeatureOn(f){
  if(f.on==='native' && (!isNative || webApp())) return false;
  // pe: only in the full app (pe:'lic': with a licence too); its section doesn't exist in the free edition
  if(f.pe){ let has = false;  if(!has) return false; }
  if(f.on==='web' && !webApp()) return false;
  if(f.on==='locked' && premiumOn()) return false;
  if(playStore() && (f.p || f.on==='locked')) return false;
  if(f.id==='licence') return BUILD.edition==='premium' && !!Object.keys(BUILD.licenceKeys || {}).length;
  return true;
}
/* every entry: features plus your own things, each {id, t, w, k, p?, go, kind} */
function searchItems(){
  const out = SEARCH_FEATURES.filter(searchFeatureOn).map(f=>Object.assign({kind:__('Features')}, f));
  db.compounds.forEach(c=>out.push({id:'c:'+c.id, kind:__('Your compounds'), t:c.name, w:inProtocol(c) ? __('In your protocol · edit') : __('In stock, not in use · edit'), k:'compound '+(c.route||''), go:{m:'inj', tab:'setup', act:'compound-edit', data:{id:c.id}}}));
  if(premiumOn()){
    (db.exercises||[]).forEach(e=>out.push({id:'e:'+e.id, kind:__('Exercises'), t:e.name, w:__('Exercise · records and history'), k:'exercise', go:{m:'train', tab:'records', act:'rec-open', data:{id:e.id}}}));
    (db.templates||[]).forEach(t=>out.push({id:'t:'+t.id, kind:__('Templates'), t:t.name, w:__('Workout template'), k:'template routine', go:{m:'train', tab:'templates', act:'tpl-edit', data:{id:t.id}}}));
    [...new Set((db.labs||[]).map(r=>r.marker).filter(Boolean))].forEach(m=>out.push({id:'l:'+m, kind:__('Blood tests'), t:m, w:__('Blood test marker'), k:'lab marker result', go:{m:'inj', tab:'labs', act:'lab-open', data:{m}}}));
  }
  return out;
}
function srPrep(it){
  if(!it._t){ const tv = __v(it.t); it._t = srNorm(tv); it._tw = it._t.split(' '); it._kw = srNorm(it.k + I18N.kw(it.id) + (tv===it.t ? '' : ' ' + it.t)).split(' '); it._ww = srNorm(it.w).split(' '); }
  return it;
}
/* strict: words starting with what you typed. loose (only when strict finds nothing): inside words, and one-letter typos */
function searchScore(it, toks, loose){
  srPrep(it);
  let score = 0;
  for(const q of toks){
    let s = 0;
    if(it._tw.some(w=>w.startsWith(q))) s = 10;
    else if(it._kw.some(w=>w.startsWith(q))) s = 5;
    else if(it._ww.some(w=>w.startsWith(q))) s = 2;
    else if(loose && q.length >= 3 && it._t.includes(q)) s = 4;
    else if(loose && q.length >= 4 && it._tw.concat(it._kw).some(w=>w.length >= 4 && w[0]===q[0] && (srLev1(q, w) || srLev1(q, w.slice(0, q.length))))) s = 2;
    if(!s) return 0;
    score += s;
  }
  const qq = toks.join(' ');
  if(it._t === qq) score += 20; else if(it._t.startsWith(qq)) score += 8;
  return score + Math.min((db.settings.searchUse || {})[it.id] || 0, 5);
}
function searchRun(q, items){
  const toks = srNorm(q).split(' ').filter(Boolean);
  if(!toks.length) return [];
  items = items || searchItems();
  const run = loose => items.map(it=>({it, s:searchScore(it, toks, loose)})).filter(x=>x.s > 0);
  let hits = run(false); if(!hits.length) hits = run(true);
  return hits.sort((a,b)=>b.s - a.s || a.it.t.localeCompare(b.it.t)).slice(0, 30).map(x=>x.it);
}
/* the search list is plain data, written for the phone: on the web, "your phone" reads "your device" */
const devWords = s => webApp() ? String(s).replace(/\byour phone\b/g, 'your device') : s;
function searchRowHtml(it, i){
  const locked = it.p && !premiumOn();
  if(it.info) return `<button type="button" class="list-item sr-row" data-sr="${i}"><span class="list-main"><span class="list-title">${escV(it.t)}</span><span class="list-sub">${escV(devWords(it.w))}</span></span></button>`;
  return `<button type="button" class="list-item sr-row" data-sr="${i}">
    <span class="list-main"><span class="list-title">${escV(it.t)}</span><span class="list-sub">${escV(it.w)}</span></span>
    ${locked ? ('<span class="tag tag-muted">'+__('Full app')+'</span>') : '<svg class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'}</button>`;
}
function openSearch(){
  openSheet(`<h2 style="margin-bottom:10px">${__`Search`}</h2>
    <div class="field" style="margin:0 0 6px"><input type="search" id="srQ" placeholder="${__`Features, compounds, exercises…`}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="${__`Search the app`}"></div>
    <div id="srOut" class="sr-out" aria-live="polite"></div>`);
  const sh = $('#sheetRoot .sheet'); if(sh) sh.classList.add('sheet-search');
  let shown = [];
  const items = searchItems();
  const draw = () => {
    const q = $('#srQ').value;
    if(!q.trim()){
      const by = id => items.find(x=>x.id===id);
      const recent = (db.settings.searchRecent || []).map(by).filter(Boolean).slice(0, 5);
      const sug = SEARCH_SUGGEST.map(by).filter(x=>x && !recent.includes(x));
      shown = recent.concat(sug);
      $('#srOut').innerHTML = (recent.length ? `<div class="section-label">${__`Recent`}</div><div class="card sr-card">${recent.map((it,i)=>searchRowHtml(it, i)).join('')}</div>` : '')
        + `<div class="section-label">${__`Try`}</div><div class="card sr-card">${sug.map((it,i)=>searchRowHtml(it, recent.length + i)).join('')}</div>`;
      return;
    }
    shown = searchRun(q, items);
    const askAi = '';
    if(!shown.length){ $('#srOut').innerHTML = `<div class="card"><div class="empty small">${__`Nothing found for “${escV(q.trim())}”. Try another word, like “weight”, “backup” or a compound’s name.`}</div></div>` + askAi; return; }
    let html = '', kind = null, i = 0;
    for(const it of shown){
      if(it.kind !== kind){ if(kind) html += '</div>'; html += `<div class="section-label">${escV(it.kind)}</div><div class="card sr-card">`; kind = it.kind; }
      html += searchRowHtml(it, i++);
    }
    $('#srOut').innerHTML = html + '</div>' + askAi;
  };
  $('#srQ').addEventListener('input', draw);
  $('#srQ').addEventListener('keydown', e=>{ if(e.key==='Enter' && shown[0]){ e.preventDefault(); searchGo(shown[0]); } });
  $('#srOut').addEventListener('click', e=>{
    
    const b = e.target.closest('[data-sr]'); if(b && shown[+b.dataset.sr]) searchGo(shown[+b.dataset.sr]);
  });
  draw();
  setTimeout(()=>{ const q = $('#srQ'); if(q) q.focus(); }, 60);
}
function searchGo(it){
  const s = db.settings;
  s.searchUse = s.searchUse || {}; s.searchUse[it.id] = (s.searchUse[it.id] || 0) + 1;
  s.searchRecent = [it.id].concat((s.searchRecent || []).filter(x=>x!==it.id)).slice(0, 8);
  persistQuiet();
  closeSheet();
  if(it.info){ toast(devWords(it.info)); return; }
  if(it.p && !premiumOn()){ const g = it.p==='labs' ? {m:'inj', tab:'labs'} : {m:it.p, tab:it.p==='train' ? 'tpromo' : 'hpromo'}; goTo(g); return; }
  goTo(it.go || {});
}
/* go to a place in the app: {m: section, tab, act: an action to press there, data, sel or label to highlight} */
function goTo(g){
  // a template being edited isn't swapped for another one (its changes would be lost)
  if(ui.tplEdit && (g.act==='tpl-new' || (g.act==='tpl-edit' && g.data && g.data.id!==ui.tplEdit.id))){
    g = {m:'train', tab:'templates'}; setTimeout(()=>toast(__('Save or cancel the template you\u2019re editing first.')), 300);
  }
  if(g.m && g.m !== ui.mode) setMode(g.m);
  if(g.tab){ ui.tab = g.tab; render(); }
  $('#main').scrollTop = 0;
  if(g.act) setTimeout(()=>searchAct(g.act, g.data), 40);
  if(g.sel || g.label) setTimeout(()=>searchFlash(g), 60);
}
function searchAct(action, data){
  const b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.action = action;
  Object.entries(data || {}).forEach(([k,v])=>{ b.dataset[k] = v; });
  $('#main').appendChild(b); b.click(); b.remove();
}
/* scroll to a setting (a CSS selector) or a section (its heading's first words), and highlight it for a moment */
function searchFlash(g){
  let el = null;
  if(g.sel){ const x = document.querySelector('#main ' + g.sel); el = x && (x.closest('.switch-row, .field, .list-item') || x); }
  if(!el && g.label){
    const want = g.label.toLowerCase();
    const h = [...document.querySelectorAll('#main .section-label')].find(x=>x.textContent.trim().toLowerCase().startsWith(want));
    el = h && (h.nextElementSibling || h);
  }
  if(!el) return false;
  el.scrollIntoView({block:'center', behavior:'smooth'});
  el.classList.remove('sr-flash'); void el.offsetWidth; el.classList.add('sr-flash');
  setTimeout(()=>el.classList.remove('sr-flash'), 2200);
  return true;
}
function appSettingsLink(){
  return `<div class="section-label">${__`App`}</div><div class="card" style="padding:0 14px">${notifLinkHtml()}<div class="list-item tap-row" data-action="app-settings">
    <div class="list-main"><div class="list-title">${__`App settings`}</div><div class="list-sub">${webApp() ? __('Backups · install · usage count') : __('Google · app lock · backups')}</div></div>
    <svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></div></div>`;
}
/* Version and edition come from build-info.js, which the build script writes. The free edition is an older version published on GitHub. */
const BUILD = Object.assign({ version: 'dev', edition: 'premium', siteUrl: '' }, window.ETS_BUILD || {});
/* ================= Demo (the website's "Try it" button) =================
   app.<domain>/?demo opens the web app with made-up sample data, kept only in memory: nothing is read from or
   written to this browser's storage, so a real log on the same phone is never touched, and a reload starts the
   demo fresh. Licensed sections are open (it's a showroom, and nothing persists); backups, exports, Calendar
   reminders, photos and licence keys are switched off. */
const DEMO = (()=>{ try{ return (BUILD.platform === 'web' || BUILD.version === 'dev') && /[?&]demo(=[^&]*)?(&|$)/.test(location.search); }catch(e){ return false; } })();
const demoMem = new Map();
const DEMO_BLOCK = {
  'export':__('backups'), 'import':__('restoring a backup'), 'dose-export':__('exports'), 'dose-import':__('imports'), 'backup-now':__('backups'), 'backup-pass':__('backups'), 'cal-export':__('Calendar reminders'),
  'gd-signin':__('Google Drive'), 'gd-backup':__('Google Drive'), 'gd-restore':__('Google Drive'), 'photo-add':__('progress photos'),
  'lic-enter':__('licence keys'), 'lic-recheck':__('licence keys'), 'lic-remove':__('licence keys'),
};
function demoBannerHtml(){
  if(!DEMO) return '';
  return `<div class="demo-banner" role="note"><span>${__`<b>Demo:</b> made-up sample data, not a suggested plan. Nothing you do here is saved.`}</span><button type="button" data-action="demo-exit">${__`Exit demo`}</button></div>`;
}
/* sample data, dated from today: 12 weeks of a sample injectable twice a week, a sample tablet and a supplement (made-up names and round amounts: an example of the app, not of a plan),
   three blood tests, check-ins, a site reaction, stock, and 8 weeks of training */
function demoData(){
  let seed = 20261002;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a, b) => a + Math.round(rnd() * (b - a));
  const today = new Date(); today.setHours(0,0,0,0);
  const at = (d, h, m=0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x.toISOString(); };
  const start = addDays(today, -84);
  const testSites = ['Glute L','Glute R','Ventroglute upper L','Ventroglute upper R','Delt L','Delt R'];
  const logs = [], checkins = [], labs = [];
  let si = 0, opened = addDays(today, -28), testSinceOpen = 0, aiSinceOpen = 0;
  for(let d = new Date(start); d < today; d = addDays(d, 1)){
    const dow = d.getDay();
    if(dow===1 || dow===4){
      logs.push({id:'dt'+ymd(d), compoundId:'demoTest', compoundName:__('Sample injectable'), dose:100, strength:250, unit:'mg', volumeMl:0.4, date:at(d, 7, pick(40, 59)), site:testSites[si++ % testSites.length]});
      if(d >= opened) testSinceOpen++;
      logs.push({id:'da'+ymd(d), compoundId:'demoAI', compoundName:__('Sample tablet'), dose:1, strength:1, unit:'mg', volumeMl:1, date:at(d, 20, 5)});
      if(d >= opened) aiSinceOpen++;
    }
    if(diffDays(today, d) > 0) logs.push({id:'dv'+ymd(d), compoundId:'demoD3', compoundName:'Vitamin D3', dose:5000, strength:5000, unit:'iu', volumeMl:1, date:at(d, 8, 10)});
  }
  // a sore spot noted the day after one injection, about 10 days ago
  const sore = logs.filter(l=>l.compoundId==='demoTest').slice(-3)[0];
  const soreDay = sore ? ymd(addDays(new Date(sore.date), 1)) : null;
  for(let i = 34; i >= 1; i--){
    const day = ymd(addDays(today, -i));
    if(rnd() < 0.18 && day !== soreDay) continue;
    const x = {date:day, energy:pick(3,5), mood:pick(3,5), libido:pick(3,5), sleepQ:pick(3,4), site:null, note:''};
    if(day === soreDay) x.site = {logId:sore.id, issues:['sore','lump']};
    checkins.push(x);
  }
  // blood tests on a dose morning, before the injection (a trough): a baseline, then two later
  const thu = n => { let d = addDays(today, -n); while(d.getDay()!==4) d = addDays(d, -1); return ymd(d); };
  const lab = (date, marker, value, unit, lo, hi) => labs.push({id:`dl-${date}-${marker}`, marker, value, unit, refLow:lo, refHigh:hi, date, time:'07:00', panel:__('Male hormone panel')});
  const base = ymd(addDays(start, -5)), mid = thu(42), last = thu(5);
  [[base, 9.8, 210, 82, 45, 31], [mid, 19.6, 420, 104, 46, 29], [last, 21.4, 455, 118, 48, 28]].forEach(([d, tt, ft, e2, hct, shbg])=>{
    lab(d, __('Total testosterone'), tt, 'nmol/L', 8.6, 29); lab(d, __('Free testosterone'), ft, 'pmol/L', 200, 650);
    lab(d, 'Oestradiol (E2)', e2, 'pmol/L', 40, 160); lab(d, 'Haematocrit', hct, '%', 40, 52); lab(d, 'SHBG', shbg, 'nmol/L', 18, 54);
  });
  lab(last, 'PSA', 0.8, 'µg/L', 0, 4);
  // training: push, pull, legs three times a week for 8 weeks, slowly getting stronger; treadmill twice a week
  const ex = ['Bench press','Overhead press','Incline dumbbell press','Triceps pushdown','Deadlift','Barbell row','Lat pulldown','Bicep curl','Squat','Romanian deadlift','Leg press','Leg curl'].map((name, i)=>({id:'dx'+i, name}));
  const exId = n => ex.find(e=>e.name===n).id;
  const plans = [['Push', [['Bench press',4,8,80,1.25],['Overhead press',3,8,47.5,0.5],['Incline dumbbell press',3,10,28,0.5],['Triceps pushdown',3,12,30,0.5]]],
                 ['Pull', [['Deadlift',3,5,150,2.5],['Barbell row',4,8,72.5,1.25],['Lat pulldown',3,10,62.5,1.25],['Bicep curl',3,12,14,0.25]]],
                 ['Legs', [['Squat',4,6,115,2.5],['Romanian deadlift',3,8,95,1.25],['Leg press',3,12,180,5],['Leg curl',3,12,45,1.25]]]];
  const templates = plans.map(([name, items], i)=>({id:'dtp'+i, name, items:items.map(([n,sets,reps])=>({exId:exId(n), sets, reps, restSec:n==='Deadlift'||n==='Squat' ? 180 : 90}))}));
  const workouts = [], activities = [];
  for(let w = 8; w >= 1; w--){
    [[1,0],[3,1],[5,2]].forEach(([dow, pi])=>{
      const d = addDays(today, -w*7 + (dow - today.getDay())); if(d >= today) return;
      const wk = 8 - w, [name, items] = plans[pi];
      const s0 = new Date(d); s0.setHours(17, pick(30,50), 0, 0);
      workouts.push({id:`dw${w}-${dow}`, name, templateId:templates[pi].id, start:s0.toISOString(), end:new Date(+s0 + pick(52,68)*60000).toISOString(),
        items:items.map(([n,sets,reps,w0,inc])=>({exId:exId(n), name:n, restSec:null, sets:Array.from({length:sets}, (_, k)=>({w: w0 + inc*wk, r: Math.max(1, reps - (k===sets-1 && rnd()<0.4 ? 1 : 0)), done:true}))}))});
    });
    [2,6].forEach(dow=>{
      const d = addDays(today, -w*7 + (dow - today.getDay())); if(d >= today) return;
      const s0 = new Date(d); s0.setHours(6, 30, 0, 0); const mins = pick(25, 35);
      activities.push({id:`dr${w}-${dow}`, kind:'treadmill', name:__('Treadmill run'), start:s0.toISOString(), end:new Date(+s0 + mins*60000).toISOString(), elapsedSec:mins*60, movingSec:mins*60, distanceM:Math.round(mins*165 + rnd()*300), elevGainM:0, route:[]});
    });
  }
  const health = {days:{}};
  for(let i = 60; i >= 1; i--) health.days[ymd(addDays(today, -i))] = {restingHeartRate:pick(57,63), hrv:pick(44,60), sleepMin:pick(395,480), steps:pick(6500,12500)};
  // morning weigh-ins on most days, drifting down slowly
  const weights = [];
  for(let i = 60; i >= 0; i--){ if(i && rnd() < 0.2) continue; weights.push({date:ymd(addDays(today, -i)), kg:round(88.9 - (60-i)*0.012 + (rnd()-0.5)*0.9, 1)}); }
  const exp = ymd(addDays(today, 420));
  const out = {
    compounds:[
      {id:'demoTest', name:__('Sample injectable'), strength:250, unit:'mg', route:'IM', schedule:{type:'weekly', days:[1,4]}, time:'morning', dosePerInj:100, halfLife:8, barrel:'1 mL', sites:testSites, hlChecked:true,
        vial:{sizeMl:10, remainingMl:Math.round((10 - testSinceOpen*0.4)*100)/100, openedAt:opened.toISOString(), price:95, batch:'S-2408', expiry:exp},
        stock:[{id:'ds1', count:2, sizeMl:10, strength:250, price:95, batch:'S-2408', expiry:exp}]},
      {id:'demoAI', name:'Sample tablet', form:'oral', piece:'tablet', strength:1, unit:'mg', route:'Oral', schedule:{type:'weekly', days:[1,4]}, time:'night', dosePerInj:1, halfLife:1.9, hlChecked:true,
        vial:{sizeMl:30, remainingMl:30 - aiSinceOpen, openedAt:opened.toISOString(), price:24}},
      {id:'demoD3', name:'Vitamin D3', form:'oral', piece:'softgel', supplement:true, strength:5000, unit:'iu', route:'Oral', schedule:{type:'interval', every:1, start:ymd(start)}, time:'morning', dosePerInj:5000, hlChecked:true},
    ],
    logs, labs, checkins, weights, health, exercises:ex, templates, workouts, activities,
    bps: Array.from({length:12}, (_, i)=>({id:'db'+i, at: new Date(+addDays(today, -(i*5+1)) + 7.5*3600e3).toISOString(), sys: 122 + Math.round(rnd()*9), dia: 74 + Math.round(rnd()*7), pulse: 58 + Math.round(rnd()*8)})),
    measures:[{id:'dm1', date:ymd(addDays(today,-56)), waist:88, chest:106, arm:38.5}, {id:'dm2', date:ymd(addDays(today,-28)), waist:87, chest:107, arm:39}, {id:'dm3', date:ymd(addDays(today,-3)), waist:86, chest:108, arm:39.5}],
    settings:{mode:'inj', checkin:true, currency:'$', wUnit:'kg', lastBackupAt:new Date().toISOString(), installHintOff:true, calNudgeOff:true, trSeeded:true, tplSeeded:true},
  };
  
  return out;
}
/* The Google Play copy of the free edition (make-edition.mjs --store play). Play doesn't allow pointing people to buy
   elsewhere, so it has no licence pages, links or sections; otherwise it's the free edition. */
function playStore(){ return BUILD.store === 'play'; }
function buyLink(){ return playStore() ? '' : siteLink('/pricing/'); }
function siteLink(path){ const u = String(BUILD.siteUrl||''); return /^https:\/\/[\w.-]+\.[a-z]{2,}$/i.test(u) && !/example\.com$/i.test(u) ? u + path : ''; }
/* ================= Web app (iPhone and browsers) =================
   The same app, installed from Safari to the Home Screen. Android-only parts (watch data, Bluetooth, GPS,
   app lock, Google Drive, notifications, the APK updater) are hidden. Reminders go into the phone's Calendar
   instead, and a service worker keeps the app working offline and updates it. */
function webApp(){ return BUILD.platform === 'web'; }

/* ================= Anonymous usage counts =================
   So we know how many phones use the app and how often. At most once a day, while allowed (Setup > App settings),
   the app tells the server it was opened. There's no identifier of any kind: just the edition, the version, whether
   this is the phone's first count / first this week / first this month, how many of the last 7 and 28 days the app
   was opened, and roughly how long ago it was installed. The list of days stays on this phone, and is only kept while
   the count isn't turned off (No thanks, or off in App settings, deletes it). Nothing you've logged is ever sent, and
   nothing at all is sent until you tap Allow: a notice left unanswered never counts as a yes. */
const USAGE_AGE = d => d < 1 ? '0' : d < 7 ? '1-6' : d < 30 ? '7-29' : d < 90 ? '30-89' : '90+';
function usageState(){ return db.settings.usage || (db.settings.usage = {first: ymd(new Date()), days: []}); }
function usageOn(){ return db.settings.usageStats !== false; }
function usageEdition(){
  if(webApp()) return 'web';
  if(playStore()) return 'play';
  if(BUILD.edition === 'free') return 'free';
  
  return 'full';                                     // the full app (e.g. from F-Droid) without a licence
}
const mondayKey = d => { const x = dayStart(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return ymd(x); };
function usageBody(){
  const u = usageState(), now = new Date(), today = ymd(now), k7 = ymd(addDays(now, -6));
  return {v:1, ed:usageEdition(), ver:BUILD.version, d7: Math.max(1, u.days.filter(k=>k >= k7).length), d28: Math.max(1, u.days.length),
    age: USAGE_AGE(diffDays(parseYmd(today), parseYmd(u.first))), first: !u.pinged, wk: u.wk !== mondayKey(now), mo: u.mo !== today.slice(0, 7)};
}
function usageNoticeDue(){ return !DEMO && usageOn() && !db.settings.usageNoticeDone; }
let usageBusy = false;
async function usageTick(){
  if(DEMO || !/^\d+\.\d+\.\d+$/.test(String(BUILD.version))) return;          // never from the demo or dev builds
  if(!usageOn()){ if(db.settings.usage){ delete db.settings.usage; save(); } return; }     // turned off: no list of days kept
  const u = usageState(), now = new Date(), today = ymd(now);
  if(!u.days.includes(today)){ const from = ymd(addDays(now, -27)); u.days = u.days.filter(k=>k >= from).concat(today).slice(-28); save(); }
  if(usageBusy || u.ping === today) return;
  const base = siteLink(''); if(!db.settings.usageNoticeDone || !base) return;    // nothing is sent until you say yes
  const body = usageBody(); usageBusy = true;
  try{
    const r = await fetch(base + '/api/ping', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body), cache:'no-store'});
    if(r.ok || r.status === 400){ u.ping = today; u.pinged = true; u.wk = mondayKey(now); u.mo = today.slice(0, 7); save(); }
  }catch(e){}                                                          // offline: try again next time the app opens
  finally{ usageBusy = false; }
}
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) setTimeout(usageTick, 1500); });
function usageCardHtml(){
  if(!usageNoticeDue()) return '';
  if(!db.settings.usageNoticeAt){ db.settings.usageNoticeAt = new Date().toISOString(); setTimeout(save, 0); }
  return `<div class="card usage-card"><div class="list-title">${__`Anonymous usage count`}</div>
    <p class="small" style="margin:6px 0 10px">${webApp() ? __`To see how many devices use ETS and how often, the app can send one anonymous count a day: the version, and how many days this week it was opened. No ID and nothing you've logged. Nothing is sent unless you tap Allow.` : __`To see how many phones use ETS and how often, the app can send one anonymous count a day: the version, and how many days this week it was opened. No ID and nothing you've logged. Nothing is sent unless you tap Allow.`}</p>
    <div class="foot-btns"><button class="btn btn-outline" data-action="usage-show">${__`What's sent`}</button><button class="btn btn-outline" data-action="usage-off">${__`No thanks`}</button><button class="btn" data-action="usage-ok">${__`Allow`}</button></div></div>`;
}
function openUsageSheet(){
  openSheet(`<h2>${__`Anonymous usage count`}</h2>
    <p class="muted" style="margin-top:-6px">${__`Only if you allow it: at most once a day, when the app is opened and online, it sends exactly this:`}</p>
    <pre class="mono small usage-json">${escV(JSON.stringify(usageBody(), null, 1))}</pre>
    <ul class="small" style="padding-left:18px">
      <li>${playStore() ? __`<b>ed</b>: which app (this one says Google Play). <b>ver</b>: its version.` : __`<b>ed</b>: which app (free edition, Google Play, full app, licensed or web app). <b>ver</b>: its version.`}</li>
      <li>${__`<b>d7</b>, <b>d28</b>: how many of the last 7 and 28 days it was opened. <b>age</b>: roughly how long ago it was installed.`}</li>
      <li>${webApp() ? __`<b>first</b>, <b>wk</b>, <b>mo</b>: whether this is the first count from ${thisDev()}, this week and this month, so devices can be counted without an ID.` : __`<b>first</b>, <b>wk</b>, <b>mo</b>: whether this is the first count from this phone, this week and this month, so phones can be counted without an ID.`}</li>
    </ul>
    <p class="small">${__`There's no device ID, licence key, account or anything you've logged, and the server doesn't keep your IP address. It only adds to daily totals. Turn it on or off any time in Setup > App settings.`}</p>
    <button class="btn btn-block" id="usageClose">${__`Close`}</button>`);
  $('#usageClose').addEventListener('click', closeSheet);
}
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => { try{ return matchMedia(__('(display-mode: standalone)')).matches || navigator.standalone === true; }catch(e){ return false; } };
const web = { swWaiting:null, reloading:false, installEvt:null };
/* A computer (Windows, Mac, Linux, ChromeOS): no touch-first phone or tablet browser. */
/* "this phone" in the Android app; on the web, the computer or the device it's open on */
const thisDev = () => !webApp() ? __('this phone') : isComputer() ? __('this computer') : __('this device');
const isComputer = () => !isIOS() && !/Android|Mobi|Tablet|Silk|Kindle/i.test(navigator.userAgent);
/* Chrome and Edge offer to install the web app as a desktop app: keep the offer for our own Install button. */
if(webApp()){
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); web.installEvt = e; if(!sheetOpen && !editingNowAny()) render(); });
  window.addEventListener('appinstalled', () => { web.installEvt = null; toast(__('Installed. ETS now opens from your Start menu, Dock or app launcher.')); render(); });
}
async function webInstall(){
  const e = web.installEvt;
  if(!e){ toast(webInstallHow()); return; }
  web.installEvt = null;
  try{ await e.prompt(); const r = await e.userChoice; if(r && r.outcome !== 'accepted') toast(__('Not installed. You can install it any time from Setup › App settings.')); }
  catch(err){ toast(webInstallHow()); }
  render();
}
function webInstallHow(){
  if(isIOS()) return __('In Safari, tap Share, then Add to Home Screen.');
  if(isComputer()) return /Firefox/i.test(navigator.userAgent) ? __('Firefox can’t install apps. Open this page in Chrome or Edge, then click Install in the address bar.') : __('Click the Install icon at the right of the address bar, or open the browser menu and choose Install.');
  return __('Open your browser’s menu and choose Install app or Add to Home screen.');
}
/* Save or share a file from the browser: the share sheet when there is one (iPhone: Save to Files, Mail…), otherwise a download. */
async function webSaveFile(blob, name, title){
  const file = new File([blob], name, {type: blob.type || 'application/octet-stream'});
  try{
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title: title || name}); return true; }
  }catch(e){ if(e && e.name === 'AbortError') return false; }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 60000);
  return true;
}
/* ---- Reminders as Calendar events (the web can't schedule notifications without a server) ---- */
const CAL_DAYS = 90;
function calSig(){
  const s = db.settings;
  return JSON.stringify([s.morning, s.night, s.privateNotifs, db.compounds.map(c=>[c.id, c.name, c.unit, c.time, c.schedule, c.cycle, c.periods, c.ongoingFrom, c.archived, c.paused, c.dosePerInj, c.doseHistory, c.perDay, c.supplement]), s.labPlan || null, s.labPlan ? db.labs.length : 0]);
}
function calGroups(){
  const now = new Date(), today = dayStart(now), until = addDays(today, CAL_DAYS), groups = {};
  db.compounds.forEach(c=>{
    if(!hasSchedule(c)) return;
    timeline(c, today, until).forEach(t=>{
      if(t.status==='taken' || t.status==='skipped') return;
      const tm = slotTime(c, t);
      const [h,m] = hm(tm==='night' ? db.settings.night : db.settings.morning);
      const at = new Date(t.day); at.setHours(h,m,0,0);
      if(at <= now) return;
      const key = `${ymd(t.day)}|${tm}`;
      const g = (groups[key] = groups[key] || {at, items:[]});
      const dd = doseOn(c, t.day);
      g.items.push(`${c.name}${dd?' '+fmtAmt(dd,c.unit):''}`);
    });
  });
  return Object.entries(groups).sort((a,b)=>a[1].at-b[1].at);
}
function icsText(){
  // RFC 5545 text: escape \ ; , and turn every kind of line break into \n (a raw CR/LF would start a new property)
  const esc2 = s => String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r\n|\r|\n/g,'\\n').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'');
  const utc = d => d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const fold = l => { const out = []; let s = l; while(s.length > 73){ out.push(s.slice(0,73)); s = ' ' + s.slice(73); } out.push(s); return out.join('\r\n'); };
  const priv = db.settings.privateNotifs, stamp = utc(new Date());
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0',__('PRODID:-//Enhanced Training Studio//Reminders//EN'),'CALSCALE:GREGORIAN','METHOD:PUBLISH',__('X-WR-CALNAME:ETS reminders')];
  const groups = calGroups();
  groups.forEach(([key, g])=>{
    const title = priv ? __('ETS reminder') : __`ETS · ${g.items.length>1 ? __`${g.items.length} doses due` : __('Dose due')}`;
    const desc = priv ? __('Open the app to see what’s due.') : g.items.join(' · ') + __('\nLog it in Enhanced Training Studio.');
    lines.push('BEGIN:VEVENT', `UID:ets-${key.replace('|','-')}@enhancedtraining.app`, `DTSTAMP:${stamp}`, `DTSTART:${utc(g.at)}`, 'DURATION:PT15M',
      `SUMMARY:${esc2(title)}`, `DESCRIPTION:${esc2(desc)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc2(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  });
  let extra = 0;
  
  lines.push('END:VCALENDAR');
  return {text: lines.map(fold).join('\r\n') + '\r\n', count: groups.length + extra};
}
async function calExport(){
  if(!db.compounds.some(hasSchedule)) return toast(__('Add a schedule to a compound first.'));
  const {text, count} = icsText();
  if(!count) return toast(__('Nothing is due in the next 90 days.'));
  const blob = new Blob([text], {type:'text/calendar'});
  if(isIOS()){
    // Safari opens a calendar file with an "Add All" screen
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 120000);
  } else await webSaveFile(blob, 'ets-reminders.ics', __('ETS reminders'));
  db.settings.calUntil = ymd(addDays(new Date(), CAL_DAYS)); db.settings.calSig = calSig(); db.settings.calCount = count; save();
  if(!sheetOpen) render();
  toast(__`${count} reminders ready: tap Add All`);
}
/* 'none' | 'ok' | 'stale' (schedule changed) | 'ending' (less than 2 weeks left) */
function calState(){
  const s = db.settings;
  if(!s.calUntil) return 'none';
  if(s.calSig !== calSig()) return 'stale';
  if(diffDays(parseYmd(s.calUntil), new Date()) < 14) return 'ending';
  return 'ok';
}
function calNudgeHtml(){
  if(!webApp() || !db.compounds.some(hasSchedule) || webInstallHtml()) return '';   // one prompt at a time: install first
  const st = calState(), s = db.settings;
  if(st === 'ok' || (st === 'none' && s.calNudgeOff)) return '';
  const msg = st === 'none' ? __('Get a reminder on each dose day: add your schedule to your phone’s Calendar.')
    : st === 'stale' ? __('Your schedule changed since you added reminders to your Calendar. Add them again (delete the old “ETS” events first).')
    : __`Your Calendar reminders run out on ${fmtShort(parseYmd(s.calUntil))}. Add the next 90 days.`;
  return `<div class="alert"><span class="alert-code">${__`REMINDERS`}</span><div>${escV(msg)}</div>
    <div class="btn-row"><button class="btn btn-outline" data-action="cal-export">${__`Add to Calendar`}</button>${st==='none' ? `<button class="btn btn-outline" data-action="cal-nudge-off">${__`Not now`}</button>` : ''}</div></div>`;
}
function calCardHtml(){
  const s = db.settings, st = calState();
  return `<div class="section-label">${__`Reminders`}</div><div class="card" id="notifCard">
    <p class="small" style="margin:0 0 10px">${__`The web app can't send notifications by itself, so your dose days go into your phone's <b>Calendar</b>, with an alert at your morning or night time. The app sends nothing to a server, but if your calendar syncs to iCloud or Google the events go there too: keep <b>Private reminders</b> on to leave names and doses out.`}</p>
    <div class="row2">
      <div class="field"><label for="setMorning">${__`Morning time`}</label><input type="time" id="setMorning" value="${esc(s.morning)}"></div>
      <div class="field"><label for="setNight">${__`Night time`}</label><input type="time" id="setNight" value="${esc(s.night)}"></div>
    </div>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Private reminders`}</div><div class="list-sub">${__`Say "ETS reminder" without compound names or doses`}</div></div>
      <label class="switch"><input type="checkbox" id="setPrivNotif" ${s.privateNotifs?'checked':''} aria-label="${__`Private reminders`}"><span></span></label></div>
    ${s.calUntil ? `<div class="kv"><span>${__`In your Calendar`}</span><span>${__`${escV(String(s.calCount||0))} reminders, until ${escV(fmtDate(parseYmd(s.calUntil)))}`}</span></div>` : ''}
    ${st==='stale' ? `<p class="small" style="margin:6px 0 0; color:var(--signal)">${__`Your schedule or times changed. Delete the old “ETS” events in Calendar, then add them again.`}</p>` : ''}
    <button class="btn btn-block" data-action="cal-export" style="margin-top:10px">${s.calUntil ? __('Add the next 90 days again') : __('Add reminders to Calendar')}</button>
    <p class="small muted" style="margin:8px 0 0">${__`${isIOS() ? (__('Safari shows the events: tap <b>Add All</b>, and pick a calendar.')) : __('Open the downloaded ets-reminders.ics file to add it to your calendar.')} The app reminds you when they need adding again.`}</p>
  </div>`;
}
/* ---- Home Screen install, storage and updates ---- */
function webInstallHtml(){
  if(!webApp() || isStandalone() || db.settings.installHintOff) return '';
  if(isComputer()){
    const how = web.installEvt ? '' : ` ${esc(webInstallHow())}`;
    return `<div class="alert"><span class="alert-code">${__`INSTALL`}</span><div>${__`Install Enhanced Training Studio on this computer. It opens in its own window from your Start menu, Dock or app launcher, works offline, and your data is safer from being cleared.${how}`}</div>
    <div class="btn-row">${web.installEvt ? `<button class="btn" data-action="web-install">${__`Install on this computer`}</button>` : ''}<button class="btn btn-outline" data-action="install-hint-off">${web.installEvt ? __('Not now') : __('Got it')}</button></div></div>`;
  }
  const how = isIOS() ? (__('In Safari, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.')) : (__('Use your browser’s menu: <b>Install app</b> or <b>Add to Home screen</b>.'));
  return `<div class="alert"><span class="alert-code">${__`INSTALL`}</span><div>${__`Add Enhanced Training Studio to your Home Screen. It opens full screen, works offline, and your data is safer from being cleared. ${how}`}</div>
    <div class="btn-row">${web.installEvt ? `<button class="btn" data-action="web-install">${__`Install`}</button>` : ''}<button class="btn btn-outline" data-action="install-hint-off">${__`Got it`}</button></div></div>`;
}
function webAppCardHtml(){
  if(!webApp()) return '';
  return `<div class="section-label">${__`Web app`}</div><div class="card">
    <div class="kv" style="border:none; padding-top:0"><span>${isComputer() ? __('Installed on this computer') : __('Installed on Home Screen')}</span><span>${isStandalone() ? __('Yes') : __('No')}</span></div>
    <div class="kv"><span>${__`Storage`}</span><span>${web.persisted ? __('Protected') : __('Standard')}</span></div>
    ${isComputer()
      ? `<p class="small muted" style="margin:8px 0 0">${__`Your data is kept only in this browser on this computer, never on our servers, and it doesn’t sync with your phone. To move your log across, export a backup on one and restore it on the other. ${isStandalone() ? '' : __('Install the app so it isn’t cleared with the browser’s website data. ')}Export a backup regularly.`}</p>`
      : `<p class="small muted" style="margin:8px 0 0">${__`Your data is kept only in this app on this phone, never on our servers. ${isStandalone() ? '' : __('Add it to your Home Screen so it isn’t cleared with Safari’s website data. ')}Export a backup regularly, and keep it in Files or email it to yourself.`}</p>`}
    ${!isStandalone() ? `<button class="btn btn-block${web.installEvt ? '' : ' btn-outline'}" data-action="web-install" style="margin-top:10px">${isComputer() ? __('Install on this computer') : __('Install')}</button>` : ''}
    ${web.swWaiting ? `<button class="btn btn-block" data-action="web-reload" style="margin-top:10px">${__`New version ready: reload`}</button>` : ''}
  </div>`;
}
function webUpdateBannerHtml(){
  if(!webApp() || !web.swWaiting) return '';
  return `<div class="upd-banner"><button type="button" data-action="web-reload"><span>${__`New version ready`}</span><span>${__`Reload ›`}</span></button></div>`;
}
async function webInit(){
  if(!webApp()) return;
  try{ if(navigator.storage && navigator.storage.persist){ web.persisted = await navigator.storage.persisted() || await navigator.storage.persist(); } }catch(e){}
  if(!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;
  try{
    const reg = await navigator.serviceWorker.register('sw.js');
    const waiting = w => { if(w && navigator.serviceWorker.controller){ web.swWaiting = w; if(!sheetOpen && !editingNowAny()) render(); } };
    waiting(reg.waiting);
    reg.addEventListener('updatefound', ()=>{ const w = reg.installing; if(w) w.addEventListener('statechange', ()=>{ if(w.state === 'installed') waiting(w); }); });
    navigator.serviceWorker.addEventListener('controllerchange', ()=>{ if(web.reloading) location.reload(); });
    setInterval(()=>reg.update().catch(()=>{}), 6*3600e3);
    document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) reg.update().catch(()=>{}); });
  }catch(e){ console.warn('service worker', e); }
}
function webReload(){ if(!web.swWaiting) return location.reload(); web.reloading = true; flushPending(); web.swWaiting.postMessage('skipWaiting'); setTimeout(()=>location.reload(), 3000); }
function editingNowAny(){ const a = document.activeElement; return !!(a && a.matches && a.matches('input, select, textarea')); }
function aboutCardHtml(){
  const free = EDITION === 'free', link = buyLink();
  return `<div class="section-label">${__`About`}</div><div class="card">
    <div class="kv" style="border:none; padding-top:0"><span>${__`Version`}</span><span>${escV(BUILD.version)}${free && !playStore() ? __(' \u00b7 free edition') : webApp() ? __(' \u00b7 web app') : ''}</span></div>
    ${free && !playStore() ? `<p class="small muted" style="margin:6px 0 0">${__`The free edition covers your protocol (injections, orals and supplements), reminders, levels and backups.${playStore() ? '' : __` Training, blood tests and health come with a licence${link ? `: <a href="${esc(link)}" target="_blank" rel="noopener">${escV(link.replace(/^https:\/\//,''))}</a>` : ''}.`}`}</p>` : ''}
    <p class="small muted" style="margin:8px 0 0">${escV(NOT_ADVICE)}</p>
    ${playStore() && siteLink('/privacy-play/') ? `<p class="small" style="margin:8px 0 0"><a href="${esc(siteLink('/privacy-play/'))}" target="_blank" rel="noopener">${__`Privacy policy`}</a></p>` : ''}
  </div>`;
}
function renderAppSettings(){
  const s = db.settings;
  let html = `<button type="button" class="chip-btn" data-action="app-back" style="margin-bottom:4px">${__`\u2039 Back to setup`}</button>` + (webApp() ? calCardHtml() + webAppCardHtml() : notifCardHtml() + renderGoogleCard());
  html += `<div class="section-label">${__`Language`}</div><div class="card"><div class="field" style="margin:0"><label for="setLang">Language / Язык</label>
    <select id="setLang">${[['auto',webApp() ? __('Automatic (device language)') : __('Automatic (phone language)')],['en','English'],['ru','Русский']].map(([v,l])=>`<option value="${v}" ${(s.lang==='en'||s.lang==='ru' ? s.lang : 'auto')===v?'selected':''}>${l}</option>`).join('')}</select></div></div>`;
  if(!webApp()) html += `<div class="section-label">${__`Privacy`}</div><div class="card">
    <div class="switch-row"><div><div class="list-title">${__`App lock`}</div><div class="list-sub">${isNative && lockPlugin() ? __('Unlock with your fingerprint, face or screen lock') : __('Available in the Android app')}</div></div>
      <label class="switch"><input type="checkbox" id="setLock" ${s.lockEnabled?'checked':''} ${isNative && lockPlugin()?'':'disabled'} aria-label="${__`App lock`}"><span></span></label></div>
    ${s.lockEnabled ? `<div class="field" style="margin:8px 0 4px"><label for="setLockAfter">${__`Lock again after leaving the app`}</label>
      <select id="setLockAfter">${[[0,__('Immediately')],[1,__('After 1 minute')],[5,__('After 5 minutes')],[15,__('After 15 minutes')]].map(([v,l])=>`<option value="${v}" ${(s.lockAfter||0)===v?'selected':''}>${l}</option>`).join('')}</select></div>
` : ''}
    <div class="switch-row" style="border-top:1px solid var(--hair); margin-top:6px"><div><div class="list-title">${__`Block screenshots`}</div><div class="list-sub">${isNative && lockPlugin() ? (s.lockEnabled ? __('Always on while App lock is on. Also hides the app in the recent-apps view') : __('Also hides the app in the recent-apps view')) : __('Available in the Android app')}</div></div>
      <label class="switch"><input type="checkbox" id="setSecure" ${s.secureScreen||s.lockEnabled?'checked':''} ${isNative && lockPlugin() && !s.lockEnabled?'':'disabled'} aria-label="${__`Block screenshots`}"><span></span></label></div>

  </div>`;

  if(isNative && !webApp() && !playStore()) html += `<div class="section-label">${__`Home-screen launcher`}</div><div class="card">
    <div class="switch-row"><div><div class="list-title">${__`Show today on your home screen`}</div><div class="list-sub">${__`Lets a home-screen launcher you allow show what's due and your next workout. Nothing leaves the phone. Shows even while App lock is on`}</div></div>
      <label class="switch"><input type="checkbox" id="setLauncher" ${s.launcherShare?'checked':''} aria-label="${__`Show today on your home screen`}"><span></span></label></div>
    ${s.launcherShare ? `<div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Show compound names`}</div><div class="list-sub">${__`Off: the home screen just says "1 dose due"`}</div></div>
      <label class="switch"><input type="checkbox" id="setLauncherNames" ${s.launcherNames?'checked':''} aria-label="${__`Show compound names on the home screen`}"><span></span></label></div>` : ''}
  </div>`;

  if(isNative && !webApp()) html += `<div class="section-label">${__`Home-screen widget`}</div><div class="card">
    <p class="small" style="margin:0 0 8px">${__`Shows what's due today on your home screen. To add it, touch and hold an empty spot on the home screen, tap <b>Widgets</b> and pick <b>ETS</b>.`}</p>
    <div class="switch-row" style="border-top:1px solid var(--hair)"><div><div class="list-title">${__`Show compound names`}</div><div class="list-sub">${s.lockEnabled ? __('Hidden while App lock is on') : __('Off: the widget just says "1 dose due today"')}</div></div>
      <label class="switch"><input type="checkbox" id="setWidgetNames" ${s.widgetNames?'checked':''} ${s.lockEnabled?'disabled':''} aria-label="${__`Show compound names on the widget`}"><span></span></label></div>
  </div>`;

  const lb = s.lastBackupAt ? `${fmtDate(s.lastBackupAt)} ${fmtTime(s.lastBackupAt)}` : __('Never');
  html += `<div class="section-label">${__`Usage count`}</div><div class="card">
    <div class="switch-row"><div><div class="list-title">${__`Send an anonymous usage count`}</div><div class="list-sub">${__`Once a day: the app version and how many days this week it was opened. No ID and nothing you've logged.`}</div></div>
      <label class="switch"><input type="checkbox" id="setUsage" ${usageOn() && db.settings.usageNoticeDone?'checked':''} aria-label="${__`Send an anonymous usage count`}"><span></span></label></div>
    <button class="btn btn-outline" data-action="usage-show" style="margin-top:8px">${__`See exactly what's sent`}</button>
  </div>`;
  html += `<div class="section-label">${__`Backup`}</div><div class="card">
    ${isNative ? `<div class="switch-row"><div><div class="list-title">${__`Daily automatic backup`}</div><div class="list-sub">${__`Saved to Documents/ETS on this phone. The last 14 days are kept.`}</div></div>
      <label class="switch"><input type="checkbox" id="setAutoBackup" ${s.autoBackup?'checked':''} aria-label="${__`Daily automatic backup`}"><span></span></label></div>` :
      `<p class="small muted" style="margin:0 0 12px">${__`Your data is stored only in this browser. Export a backup regularly.`}</p>`}
    <div class="kv"><span>${__`Last backup`}</span><span>${escV(lb)}</span></div>
    ${s.lastBackupFile ? `<div class="kv"><span>${__`File`}</span><span>${escV(s.lastBackupFile)}</span></div>` : ''}
    ${isNative && s.lastBackupError ? `<div class="form-err" style="margin:6px 0 0">${__`Backup failed: ${escV(s.lastBackupError)}`}</div>` : ''}
    ${!s.backupCrypto ? `<p class="small" style="margin:8px 0 0">${__`<b>Tip:</b> set a backup password below. Without one, anyone who finds a backup file${isNative ? __(' in the phone\u2019s Documents folder or your Google Drive') : ''} can read it.`}</p>` : ''}
    <div class="btn-row" style="margin-top:12px">${isNative?`<button class="btn" data-action="backup-now">${__`Back up now`}</button>`:''}<button class="btn ${isNative?'btn-outline':''}" data-action="export">${isNative?__('Share backup'):__('Export backup')}</button><button class="btn btn-outline" data-action="import">${__`Restore`}</button></div>
    <div class="switch-row" style="border-top:1px solid var(--hair); margin-top:12px"><div><div class="list-title">${__`Dose log as a spreadsheet`}</div><div class="list-sub">${__`Export your doses as a CSV for Excel or Sheets, or import them from another app.`}</div></div></div>
    <div class="btn-row" style="margin-top:4px"><button class="btn btn-outline" data-action="dose-export">${__`Export CSV`}</button><button class="btn btn-outline" data-action="dose-import">${__`Import CSV`}</button></div>
    <div class="switch-row" style="border-top:1px solid var(--hair); margin-top:12px"><div><div class="list-title">${__`Backup password`}</div><div class="list-sub">${s.backupCrypto ? __('On. Backups are encrypted and need the password to restore.') : __('Off. Anyone who gets a backup file can read it.')}</div></div>
      <button class="btn btn-outline" data-action="backup-pass" style="flex:none">${s.backupCrypto ? __('Change') : __('Set up')}</button></div>
    ${webApp() ? `<p class="small muted" style="margin:10px 0 0">${__`Export saves a file: choose <b>Save to Files</b> (iCloud Drive) or email it to yourself. Restore it on any phone, including the Android app.`}</p>` : gdCfg().email ? '' : `<p class="small muted" style="margin:10px 0 0">${__`For a copy off the phone, sign in with Google above, or use Share backup.`}</p>`}
    <p class="small muted" style="margin:12px 0 0">${__`Stored: ${[[db.compounds.length,'compound'],[db.logs.length,'dose'],[db.labs.length,'lab result'],[(db.workouts||[]).length,'workout'],[(db.activities||[]).length,'run/walk/hike','runs/walks/hikes'],[(db.weights||[]).length,'weigh-in'],[Object.keys((db.health&&db.health.days)||{}).length,'day of watch data','days of watch data']].filter(([n],i)=>i<2 || n).map(([n,a,b])=>`${n} ${__p(n,a,b||a+'s')}`).join(' \u00b7 ')}`}</p>
  </div>
`;
  
  html += aboutCardHtml();
  return html;
}

/* ================= Sheets ================= */
let sheetOpen = false;
function openSheet(html){
  $('#sheetRoot').innerHTML = `<div class="sheet-bg" id="sheetBg"><div class="sheet" role="dialog" aria-modal="true"><button type="button" class="sheet-close" id="sheetClose" aria-label="${__`Close`}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${html}</div></div>`;
  if(!sheetOpen) openSheet.opener = document.activeElement;   // focus goes back here when the sheet closes
  sheetOpen = true;
  markTapRows($('#sheetRoot'));
  // a real modal for screen readers and keyboards: named by its heading, focus inside, the app behind it inert
  const dlg = $('#sheetRoot .sheet'), head = dlg.querySelector('h2, h3');
  if(head){ head.id = head.id || 'sheetTitle'; dlg.setAttribute('aria-labelledby', head.id); }
  dlg.tabIndex = -1; $('#app').inert = true; dlg.focus({preventScroll:true});
  $('#sheetBg').addEventListener('click', e=>{ if(e.target.id==='sheetBg') closeSheet(); });
  $('#sheetClose').addEventListener('click', closeSheet);
  const sh = $('#sheetRoot .sheet');
  // clear stale errors as the user fixes things (scrolling the field clear of the keyboard is done globally, below)
  sh.addEventListener('input', ()=>{ sh.querySelectorAll('.form-err').forEach(x=>{ if(x.textContent && !x.closest('#bkErr, #impErr')) x.textContent = ''; }); });
}
function closeSheet(){ $('#sheetRoot').innerHTML=''; sheetOpen = false; $('#app').inert = false; if(closeSheet.stale){ closeSheet.stale = false; render(); }
  const o = openSheet.opener; openSheet.opener = null; (o && o.isConnected && o !== document.body ? o : $('#main')).focus({preventScroll:true}); }
function toast(msg, action){
  const t = $('#toast');
  t.innerHTML = `<span>${escV(msg)}</span>${action ? `<button type="button" class="toast-btn">${escV(action.label)}</button>` : ''}`;
  t.hidden = false;
  if(action) t.querySelector('.toast-btn').addEventListener('click', ()=>{ t.hidden = true; action.fn(); });
  clearTimeout(toast._t); toast._t = setTimeout(()=>{ t.hidden = true; }, action ? 7000 : 2600);
}
function armButton(btn, label, fn){
  if(btn.dataset.armed){ fn(); return; }
  const orig = btn.innerHTML, aria = btn.getAttribute('aria-label'); btn.dataset.armed = '1'; btn.textContent = label;
  if(aria) btn.setAttribute('aria-label', label);          // screen readers hear the prompt, not the old label
  setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.armed; btn.innerHTML = orig; if(aria) btn.setAttribute('aria-label', aria); } }, 3000);
}
const segHtml = (id, opts, val) => `<div class="opt-grid" id="${id}" role="group">${opts.map(([v,l])=>`<button type="button" class="opt ${v===val?'active':''}" aria-pressed="${v===val}" data-v="${esc(v)}">${l}</button>`).join('')}</div>`;
function bindSeg(id, onChange){
  const root = document.getElementById(id);
  root.addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    root.querySelectorAll('.opt').forEach(o=>{ o.classList.toggle('active', o===b); o.setAttribute('aria-pressed', String(o===b)); });
    onChange(b.dataset.v);
  });
}
const segVal = id => { const a = document.querySelector(`#${id} .opt.active`); return a ? a.dataset.v : null; };

/* ---------- Schedule preview ----------
   Editing a dose or schedule shows what it does to the estimated amount in your body, next to carrying on as now, from
   your own logged doses. Only arithmetic on the user's own numbers: it never suggests a change or says which is better. */
/* from: only points from then on are worked out */
function planCurve(c, now, end, times, from=now){
  const kern = levelKernel(c), past = db.logs.filter(l=>l.compoundId===c.id && !l.skipped && l.dose>0 && +new Date(l.date) <= now).map(l=>({t:+new Date(l.date), mg:l.dose}));
  const todayDone = db.logs.some(l=>l.compoundId===c.id && ymd(l.date)===ymd(now)), plan = [];
  occurrences(c, new Date(now), new Date(end)).forEach(d=>{
    if(todayDone && ymd(d)===ymd(now)) return;
    const mg = doseOn(c, d); if(!(mg > 0)) return;
    (perDay(c)===2 ? ['morning','night'] : [c.time==='night' ? 'night' : 'morning']).forEach(s=>{ const [h, m] = hm(s==='night' ? db.settings.night : db.settings.morning), at = new Date(d); at.setHours(h, m, 0, 0); plan.push({t: Math.max(+at, now), mg}); });
  });
  const all = past.concat(plan), at = x => all.reduce((v, d)=>d.t <= x ? v + kern(d.mg, x - d.t) : v, 0);
  const ts = new Set(times); plan.forEach(d=>{ if(d.t < end && d.t > from){ ts.add(d.t - 1); ts.add(d.t); } });
  return {pts: [...ts].sort((a,b)=>a-b).map(x=>({t:x, v:at(x)})), n: plan.length};
}
function planCompare(cur, next){
  if(!hasLevels(cur) || !hasLevels(next) || !hasSchedule(next)) return null;
  const now = Date.now(), hl = c => Math.max(...levelParts(c).map(p=>p.hl)), longest = Math.max(hl(cur), hl(next));
  const days = Math.round(Math.min(182, Math.max(56, longest*7))), end = now + days*DAY, times = Array.from({length:161}, (_, i)=>now + (end-now)*i/160);
  const A = planCurve(cur, now, end, times), B = planCurve(next, now, end, times);
  // "once it settles" is worked out on its own, 7 half-lives on (within 1%) over at least two gaps between doses, as if
  // the schedule ran on: a cycle's end, a planned pause or a half-life longer than the chart would otherwise be read as
  // the settled level
  const gap = c => c.schedule && c.schedule.type==='interval' ? c.schedule.every : 7;
  const s0 = now + Math.min(3000, Math.max(56, longest*7))*DAY, s1 = s0 + Math.max(14, 2*gap(cur), 2*gap(next))*DAY;
  const range = c => { const X = planCurve({...c, cycle:null, periods:[], pauses:[], ongoingFrom:null}, now, s1, [s0, s1], s0), v = X.pts.map(p=>p.v); return X.n ? [Math.min(...v), Math.max(...v)] : null; };
  const week = c => perWeek(c) * (doseOn(c, new Date(s1)) || 0);
  return {A, B, now, end, days, a: hasSchedule(cur) ? range(cur) : null, b: range(next), wa: week(cur), wb: week(next)};
}
function planHtml(cur, next){
  const P = planCompare(cur, next); if(!P || !P.b) return '';
  const W = 320, H = 128, L = 34, R = 4, T = 8, B = 18, vs = P.A.pts.concat(P.B.pts).map(p=>p.v), u = next.unit;
  // the swing between doses is what's being compared, so the scale starts near the lowest point (labelled) rather than at 0
  const top = Math.max(1e-9, ...vs), low = Math.min(...vs), step = niceMax(Math.max(top - low, top*0.05)/2), hi = Math.ceil(top/step)*step, lo = Math.floor(low/step)*step;
  const x = q => round(L + (q-P.now)/(P.end-P.now)*(W-L-R), 1), y = v => round(T + (hi - v)/(hi - lo)*(H-T-B), 1), lab = v => fmtEst(v, u).replace(/ [^\d\s]+$/, ''), line = (X, cls) => `<polyline class="${cls}" points="${X.pts.map(p=>`${x(p.t)},${y(p.v)}`).join(' ')}"/>`;
  const rng = r => r ? `${fmtEst(r[0], u).replace(/ [^\d\s]+$/, '')}–${fmtEst(r[1], u)}` : '—';
  return `<div class="card plan-prev"><div class="list-title">${__`What this changes`}</div>
    <svg class="w-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(__`Estimated amount over the next ${Math.round(P.days/7)} weeks: ${rng(P.a)} as now, ${rng(P.b)} with the change`)}">
      ${[hi, (hi+lo)/2, lo].map(v=>`<line class="w-axis" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-5}" y="${y(v)+3}" text-anchor="end">${escV(lab(v))}</text>`).join('')}${line(P.A, 'pp-a')}${line(P.B, 'pp-b')}
      <text x="${L}" y="${H-4}">${__`Today`}</text><text x="${W-R}" y="${H-4}" text-anchor="end">${escV(fmtShort(P.end))}</text></svg>
    <table class="pp-t"><thead><tr><th></th><th><i class="pp-ka"></i>${__`As now`}</th><th><i class="pp-kb"></i>${__`With the change`}</th></tr></thead><tbody>
      <tr><td>${__`A week`}</td><td>${P.wa ? escV(fmtAmt(P.wa, u)) : '—'}</td><td>${escV(fmtAmt(P.wb, u))}</td></tr>
      <tr><td>${next.cycle || cur.cycle ? __`In your body, if it ran long enough to settle` : __`In your body, once it settles`}</td><td>${escV(rng(P.a))}</td><td>${escV(rng(P.b))}</td></tr></tbody></table>
    <p class="small muted" style="margin:8px 0 0">${__`An estimate from your logged doses and the half-life, not a blood level. Talk to your doctor before changing your treatment.`}</p></div>`;
}
/* ---------- Compound sheet ---------- */
function openCompoundSheet(id, opts={}){
  const ex = id ? db.compounds.find(c=>c.id===id) : null;
  const c = ex ? JSON.parse(JSON.stringify(ex)) : {
    name:'', form:'oil', strength:null, unit:'mg', route:'IM', dosePerInj:null,
    schedule:{type:'weekly', days:[]}, time:'morning', barrel:'', vial:null, halfLife:null
  };
  const sch = c.schedule || {type:'weekly', days:[]};
  const custom = c.barrel && !BARRELS.includes(c.barrel);
  // the sizes offered follow the syringe type; a size you chose before stays in the list
  const barrelOpts = (type, cur) => { const list = SYRINGES[type].barrels.slice(); if(cur && BARRELS.includes(cur) && !list.includes(cur)) list.push(cur);
    return `<option value="">${__`Not set`}</option>${list.map(b=>`<option ${cur===b?'selected':''}>${b}</option>`).join('')}<option value="__custom" ${cur && !BARRELS.includes(cur)?'selected':''}>${__`Other…`}</option>`; };
  const doseDisp = c.dosePerInj ? round(fromMg(c.dosePerInj, c.unit), 3) : '';
  const so0 = opts.startUsing ? false : opts.stockOnly || !!(ex && ex.stockOnly);
  openSheet(`
    <h2>${ex ? (opts.startUsing ? __`Start using ${escV(c.name)}` : __('Edit compound')) : so0 ? __('Add to stock') : __('Add compound')}</h2>
    ${''}
    <div class="field"><label for="cName">${__`Name`}</label><input id="cName" autocomplete="off" placeholder="${__`e.g. Testosterone cypionate`}" value="${nameShown(c.name)}"></div>
    <label class="switch-row" style="margin-bottom:12px"><span><span class="list-title">${__`Stock only`}</span><br><span class="list-sub">${__`Keep it in Stock for later. No reminders or doses until you start using it${ex && hasSchedule(ex) ? __('. Its schedule is kept') : ''}.`}</span></span><span class="switch"><input type="checkbox" id="cStockOnly" ${so0?'checked':''}><span></span></span></label>
    <div class="field"><span class="field-label">${__`Form`}</span>${segHtml('cForm',[['oil',__('Oil / liquid')],['powder',__('Powder (mix with water)')],['oral',__('Tablet, spray, drops, gel or patch')]], c.form)}<div class="hint" id="cFormNote" hidden></div></div>
    <div id="cBlendF" ${c.form==='oral'?'hidden':''}>
      <label class="switch-row" style="margin-bottom:12px"><span><span class="list-title">${__`Blend`}</span><br><span class="list-sub">${playStore() ? __`Several compounds in one vial` : '' + __`Several compounds in one vial, like Sustanon or a peptide blend`}</span></span><span class="switch"><input type="checkbox" id="cBlend" ${c.blend?'checked':''}><span></span></span></label>
      <div id="cBlendBox" ${c.blend?'':'hidden'}>
        <div id="cParts"></div>
        <div class="btn-row" style="margin-bottom:8px"><button type="button" class="btn btn-outline" id="cPartAdd">${__`+ Add a part`}</button>${'' + (playStore() ? '' : `<button type="button" class="btn btn-outline" id="cSust">${__`Sustanon 250`}</button>`)}</div>
        <div class="hint" style="margin:0 0 12px">${__`The strength is the total of the parts. Each part's half-life draws its own line on the levels chart; leave it empty if there's no published figure and that part is left out.`}</div>
      </div>
    </div>
    <div id="oilBox" ${c.form==='oil'?'':'hidden'}>
      <div class="field"><label for="cStrength">${__`Strength (`}<span class="sLbl">${sU(c)}</span>${__`/mL)`}</label><input id="cStrength" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`e.g. 200`}" value="${c.form==='oil' && c.strength ? esc(c.strength) : ''}"></div>
    </div>
    <div id="powderBox" ${c.form==='powder'?'':'hidden'}>
      <div class="row2">
        <div class="field"><label for="cPowder">${__`Powder in vial (`}<span class="sLbl">${sU(c)}</span>)</label><input id="cPowder" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`e.g. 5`}" value="${esc(c.powderMg||'')}"></div>
        <div class="field"><label for="cWater">${__`Water added (mL)`}</label><input id="cWater" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`e.g. 2`}" value="${esc(c.waterMl||'')}"></div>
      </div>
    </div>
    <div id="oralBox" ${c.form==='oral'?'':'hidden'}>
      <div class="field"><span class="field-label">${__`Comes as`}</span>${segHtml('cPiece', Object.keys(PIECES).map(k=>{ const w = pieceW({piece:k}, 1); return [k, w[0].toUpperCase()+w.slice(1)]; }), c.piece || 'tablet')}</div>
      <div class="field"><span class="field-label">${__`Taken`}</span>${segHtml('cTaken', TAKEN.map(([v,l])=>[v,__(l)]), takenRoute(c))}</div>
      <div class="field"><label for="cPill"><span id="cPillLbl">${__`Each ${escV(pieceW(c.form==='oral' ? c : {piece:'tablet'}, 1))} contains`}</span> (<span class="uLbl">${escV(uL(c.unit))}</span>)</label><input id="cPill" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`e.g. 10`}" value="${c.form==='oral' && c.strength ? esc(round(fromMg(c.strength, c.unit), 4)) : ''}"></div>
      <div class="field proto-only"><span class="field-label">${__`Times a day`}</span>${segHtml('cPerDay', [['1',__('Once')],['2',__('Twice (morning and night)')]], String(c.perDay===2 ? 2 : 1))}</div>
      <label class="switch-row proto-only" style="margin-bottom:12px"><span><span class="list-title">${__`Supplement`}</span><br><span class="list-sub">${__`Shown in a quick checklist on Today instead of a full dose card`}</span></span><span class="switch"><input type="checkbox" id="cSupp" ${c.supplement?'checked':''}><span></span></span></label>
    </div>
    <div class="calc" id="cRecon"></div>
    ${ex && ex.vial && ex.vial.sizeMl > 0 ? `<div class="hint" style="margin:-6px 0 14px">${labTested(ex) ? `<span class="lab-tag">${escV(testedText(ex))}</span> ` : ''}<button type="button" class="chip-btn" data-action="lab-test" data-id="${esc(ex.id)}">${labTested(ex) ? __('Change the lab test result') : __('Have a lab test result for this vial?')}</button></div>` : ''}
    <div class="field"><span class="field-label">${__`Dose unit`}</span>${segHtml('cUnit',[['mg',uL('mg')],['mcg',uL('mcg')],['g',uL('g')],['iu',uL('iu')]], okUnit(c.unit)).replace(/data-v="(g)"/g, `data-v="$1" data-oral-only ${c.form==='oral'?'':'hidden'}`)}<div class="hint" id="cUnitNote" hidden></div></div>
    <div id="protoBox" ${so0?'hidden':''}>
    <div class="row2">
      <div class="field"><label for="cDose"><span id="cDoseWord">${c.form==='oral' ? __('Per dose') : __('Per injection')}</span> (<span class="uLbl">${escV(uL(c.unit))}</span>)</label><input id="cDose" type="number" inputmode="decimal" min="0" step="any" value="${esc(doseDisp)}"></div>
      <div class="field"><label for="cWeek">${__`Per week (`}<span class="uLbl">${escV(uL(c.unit))}</span>)</label><input id="cWeek" type="number" inputmode="decimal" min="0" step="any"></div>
    </div>
    ${ex ? `<div class="field"><label for="cDoseFrom">${__`Dose change applies from`}</label><input id="cDoseFrom" type="date" value="${ymd(new Date())}">
      <div class="hint">${__`Only used if you change the dose. Pick a future date to plan a change; the current dose stays until then.`}</div></div>
    <details class="more"><summary>${__`Dose history`}</summary><div id="doseHist"></div></details>
    <details class="more" ${currentPause(ex)||upcomingPause(ex)?'open':''}><summary>${__`Pause`}</summary><div id="pauseBox"></div></details>` : ''}
    <div class="field"><span class="field-label">${__`Schedule`}</span>${segHtml('cSchType',[['weekly',__('Days of the week')],['interval',__('Every X days')]], sch.type)}</div>
    <div id="weeklyBox" ${sch.type==='weekly'?'':'hidden'}>
      <div class="field"><div class="opt-grid" id="cDays">${DOW_ORDER.map(d=>`<button type="button" class="opt ${(sch.days||[]).includes(d)?'active':''}" data-d="${esc(d)}" aria-pressed="${(sch.days||[]).includes(d)}">${DOW[d]}</button>`).join('')}</div></div>
    </div>
    <div id="intervalBox" ${sch.type==='interval'?'':'hidden'}>
      <div class="field"><div class="opt-grid" id="cEveryQuick">${[[1,__('Daily','schedule')],[2,__('EOD')],[3,__('E3D')],[3.5,__('E3.5D')],[5,__('E5D')],[7,__('Weekly','schedule')],[10,__('E10D')],[14,__('E14D')]].map(([v,l])=>`<button type="button" class="opt ${sch.every===v?'active':''}" data-v="${esc(v)}">${l}</button>`).join('')}</div></div>
      <div class="row2">
        <div class="field"><label for="cEvery">${__`Every (days)`}</label><input id="cEvery" type="number" inputmode="decimal" min="1" max="365" step="0.5" value="${esc(sch.every||'')}"></div>
        <div class="field"><label for="cStart">${__`First dose on`}</label><input id="cStart" type="date" value="${esc(sch.start || ymd(new Date()))}"></div>
      </div>
    </div>
    ${ex ? '<div id="cPlan" aria-live="polite" hidden></div>' : ''}
    <div class="field"><span class="field-label">${__`How long`}</span>${segHtml('cCycle',[['ongoing',__('Ongoing')],['cycle',__('Set a cycle')]], c.cycle?'cycle':'ongoing')}</div>
    <div id="cycleBox" ${c.cycle?'':'hidden'}>
      ${ex && cycleState(ex) && cycleState(ex).state==='done' ? `<div class="calc" style="margin-bottom:12px">${__`The last cycle finished on ${escV(fmtDate(parseYmd(cycleState(ex).lastDay)))}.`} <button type="button" class="btn btn-outline" style="margin-top:8px; width:100%" data-action="cycle-next" data-id="${esc(ex.id)}">${__`Start the next cycle`}</button></div>` : ''}
      <div class="field"><div class="opt-grid" id="cCycQuick">${[4,6,8,10,12,16].map(w=>`<button type="button" class="opt" data-w="${w}">${__`${w} weeks`}</button>`).join('')}</div></div>
      <div class="row2">
        <div class="field"><label for="cCycLen">${__`Length`}</label><input id="cCycLen" type="number" inputmode="numeric" min="1" step="1" placeholder="${__`e.g. 6`}" value="${c.cycle ? esc(c.cycle.unit==='days' ? c.cycle.days : c.cycle.days/7) : ''}"></div>
        <div class="field"><span class="field-label">${__`In`}</span>${segHtml('cCycUnit',[['weeks',__('Weeks')],['days',__('Days')]], c.cycle && c.cycle.unit==='days' ? 'days' : 'weeks')}</div>
      </div>
      <div class="field" id="cCycStartF" ${sch.type==='interval'?'hidden':''}><label for="cCycStart">${__`Cycle starts`}</label><input id="cCycStart" type="date" value="${esc(c.cycle ? c.cycle.start : ymd(new Date()))}"></div>
      <div class="calc" id="cCycPrev"></div>
      <div class="hint" style="margin:-4px 0 12px">${__`After the last day there are no more reminders or missed doses. You can start the next cycle from the Today screen.`}</div>
    </div>
    <div class="field" id="cTimeF" ${c.form==='oral' && c.perDay===2 ? 'hidden' : ''}><span class="field-label">${__`Time of day`}</span>${segHtml('cTime',[['morning',__('Morning')],['night',__('Night')]], c.time)}</div>
    <div id="injOnly" ${c.form==='oral'?'hidden':''}>
    <div class="field"><span class="field-label">${__`Injection type`}</span>${segHtml('cRoute',[['IM',__('Intramuscular (IM)')],['SubQ',__('Subcutaneous (SubQ)')]], c.route==='SubQ' ? 'SubQ' : 'IM')}</div>
    <div class="field"><span class="field-label">${__`My injection sites`}</span>
      <div class="opt-grid" id="cSites"></div>
      <div class="hint">${__`Pick the sites you rotate through. Leave them all off and the app rotates through the sites you've used.`}</div></div>
    <div class="field"><span class="field-label">${__`Syringe`}</span>${segHtml('cSyr', Object.keys(SYRINGES).map(k=>[k, SYRINGES[k].name]), syrType(c))}</div>
    <div class="field"><label for="cBarrel">${__`Syringe size`}</label>
      <select id="cBarrel">${barrelOpts(syrType(c), c.barrel)}</select>
      <input id="cBarrelCustom" style="margin-top:8px" placeholder="${__`e.g. 2 mL`}" ${custom?'':'hidden'} value="${custom?esc(c.barrel):''}">
    </div>
    <div class="field"><label for="cNeedle">${__`Needle you inject with`}</label>
      <select id="cNeedle"><option value="">${__`Not set`}</option>${NEEDLES.map(b=>`<option ${c.needleG===b?'selected':''}>${escV(b)}</option>`).join('')}<option value="__custom" ${c.needleG && !NEEDLES.includes(c.needleG)?'selected':''}>${__`Other…`}</option></select>
      <input id="cNeedleCustom" style="margin-top:8px" maxlength="30" placeholder="${__`e.g. 26G 1/2&quot;`}" ${c.needleG && !NEEDLES.includes(c.needleG)?'':'hidden'} value="${c.needleG && !NEEDLES.includes(c.needleG)?esc(c.needleG):''}">
      <div class="hint">${__`Saved with each dose, so site reactions can be compared by needle.`}</div>
    </div>
    </div>
    </div>
    <details class="more" ${c.vial?'open':''}><summary id="cVialSum">${c.form==='oral' ? __`Open ${contW(c)}` : __('Open vial')}</summary>
      <div class="row2">
        <div class="field"><label for="cVial" id="cVialLbl">${c.form==='oral' ? __`${pieceW(c,2)[0].toUpperCase()+pieceW(c,2).slice(1)} in the ${contW(c)}` : __('Vial size (mL)')}</label><input id="cVial" type="number" inputmode="decimal" min="0" step="any" placeholder="${c.form==='oral' ? __('e.g. 60') : __('e.g. 10')}" value="${esc(c.vial&&c.vial.sizeMl||'')}"></div>
        <div class="field"><label for="cRemain" id="cRemainLbl">${__`Left now${c.form==='oral' ? '' : __(' (mL)')}`}</label><input id="cRemain" type="number" inputmode="decimal" min="0" step="any" value="${c.vial&&c.vial.remainingMl!=null?round(c.vial.remainingMl,3):''}"></div>
      </div>
      <div class="hint" id="cVialHint" style="margin:-6px 0 12px">${c.form==='oral' ? __('Each logged dose takes its tablets off. Sealed bottles you have on hand go in the Stock tab.') : __('Each logged injection subtracts its volume. For powder vials the size is the water you added. Sealed vials you have on hand go in the Stock tab.')}</div>
    </details>
    <details class="more" id="cHalfBox" ${c.halfLife || halfLifeFor(c.name) ? 'open' : ''}><summary>${__`Half-life (for the levels chart)`}</summary>
      <div class="field"><label for="cHalf">${__`Half-life (days)`}</label><input id="cHalf" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`e.g. 8 for testosterone cypionate`}" value="${esc(c.halfLife||'')}"></div>
      <div class="calc" id="cHalfSug" hidden style="margin:-4px 0 12px"></div>
      <details class="hl-list"><summary>${__`Common half-lives`}</summary>
        <input type="search" id="cHalfFind" placeholder="${__`Find a compound`}" aria-label="${__`Find a compound`}" autocomplete="off" style="margin:8px 0">
        <div id="cHalfList">${halfLives().map((h,i)=>`<button type="button" class="hl-row" data-hl="${i}"><span>${escV(h[0])}</span><span class="mono">${escV(h[2])}</span></button>`).join('')}</div>
        <p class="small muted" style="margin:8px 0 0">${__`Published estimates from studies and product information. Real levels vary from person to person, so treat the chart as a rough guide. ${playStore() ? __('The list is shorter in the Google Play version, to keep to Google\u2019s rules. For anything not listed, enter the figure from your prescriber or the product information.') : '' + __('Blends (like Sustanon) and compounds without a published human figure (such as BPC-157, TB-500, melanotan II, GHK-Cu and CJC-1295 without DAC) aren\u2019t listed: use your prescriber\u2019s or the maker\u2019s figure.')}`}</p>
      </details>
    </details>
    <div class="sheet-actions"><button class="btn btn-block" id="cSave">${ex?__('Save changes'):__('Add compound')}</button><div class="form-err" id="cErr" role="alert" style="margin-top:6px; min-height:0"></div></div>
    ${ex?`<button class="btn btn-danger btn-block" style="margin-top:10px" id="cDel">${__`Remove compound`}</button>`:''}
    
  `);

  const f = id => document.getElementById(id);
  
  let days = new Set(sch.days||[]);
  let unit = c.unit;
  // blend parts: name, amount (mg/mL for an oil, mg in the vial for a powder) and half-life
  let parts = c.blend ? c.blend.map(p=>({...p})) : [{name:'', amt:null}, {name:'', amt:null}];
  const partsHtml = () => { const powder = segVal('cForm')==='powder';
    f('cParts').innerHTML = parts.map((p, i)=>`<div class="blend-part" data-i="${i}">
      <input class="bp-name" autocomplete="off" maxlength="60" placeholder="${__`Part ${i+1}, e.g. ${i ? __('Testosterone decanoate') : __('Testosterone propionate')}`}" aria-label="${__`Part ${i+1} name`}" value="${esc(p.name)}">
      <input class="bp-amt" type="number" inputmode="decimal" min="0" step="any" placeholder="${powder ? sU({unit}) : sU({unit})+__('/mL')}" aria-label="${__`Part ${i+1} ${powder ? sU({unit})+__(' in the vial') : sU({unit})+__('/mL')}`}" value="${esc(p.amt||'')}">
      <input class="bp-hl" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`t½ days`}" aria-label="${__`Part ${i+1} half-life in days`}" value="${esc(p.halfLife||'')}">
      <button type="button" class="chip-btn chip-danger bp-rm" aria-label="${__`Remove part ${i+1}`}" ${parts.length<=2?'disabled':''}>✕</button></div>`).join(''); };
  const blendOn = () => f('cBlend').checked && segVal('cForm')!=='oral';
  const blendSync = () => {
    const on = blendOn(), powder = segVal('cForm')==='powder';
    f('cBlendBox').hidden = !on;
    f('cStrength').readOnly = on && !powder; f('cPowder').readOnly = on && powder;
    f('cHalfBox').hidden = on;
    if(on){ const tot = parts.reduce((t, p)=>t + (+p.amt > 0 ? +p.amt : 0), 0); if(tot > 0) f(powder ? 'cPowder' : 'cStrength').value = round(tot, 4); }
    recon();
  };
  const strength = ()=>{
    if(segVal('cForm')==='powder'){ const p=num(f('cPowder').value), w=num(f('cWater').value); return p>0&&w>0 ? p/w : NaN; }
    if(segVal('cForm')==='oral'){ const v = num(f('cPill').value); return v>0 ? toMg(v, unit) : NaN; }
    return num(f('cStrength').value);
  };
  const timesADay = ()=> segVal('cForm')==='oral' && segVal('cPerDay')==='2' ? 2 : 1;
  const injPerWeek = ()=>{
    if(segVal('cSchType')==='interval'){ const e=num(f('cEvery').value); return e>0 ? 7/e * timesADay() : 0; }
    return days.size * timesADay();
  };
  const syncWeek = ()=>{ const d=num(f('cDose').value), n=injPerWeek(); f('cWeek').value = (d>0&&n>0) ? round(d*n,3) : ''; };
  const syncDose = ()=>{ const w=num(f('cWeek').value), n=injPerWeek(); if(w>0&&n>0) f('cDose').value = round(w/n,3); };
  const barrelNow = ()=>{ let b = f('cBarrel').value; if(b==='__custom') b = f('cBarrelCustom').value.trim(); return {syringe: segVal('cSyr'), barrel: b}; };
  const recon = ()=>{
    const s = strength(), box = f('cRecon');
    if(!(s>0)){ box.innerHTML=''; return; }
    const d = num(f('cDose').value);
    if(segVal('cForm')==='oral'){
      const pc = {form:'oral', piece: segVal('cPiece') || 'tablet'};
      box.innerHTML = d>0 ? `${__`Each dose: take <b>${escV(takeText(pc, toMg(d,unit)/s))}</b>${timesADay()===2 ? __(', morning and night') : ''}`}` : '';
      return;
    }
    let h = `${__`Concentration <b>${round(s,3)} ${sU({unit})}/mL</b>${unit==='mcg'?` ${__`= <b>${round(s*1000,1)} mcg/mL</b>`}`:''} · ${scaleNote(barrelNow(), s, unit)}`}`;
    if(d>0){ const v = toMg(d,unit)/s; h += `<br>${__`Each dose: draw ${drawText(v, barrelNow())}`}`;
      if(blendOn()){ const tmp = {unit, blend: parts.filter(p=>p.name && +p.amt > 0).map(p=>({name:p.name, amt:+p.amt}))}; if(tmp.blend.length >= 2) h += `<br>${__`That's ${escV(blendSplitText(tmp, toMg(d, unit)))}`}`; } }
    box.innerHTML = h;
  };
  // amounts put aside when switching between IU and mg/mcg/g, so switching back brings them back
  const stash = {};
  const setUnit = v=>{
    // mg, mcg and g convert; IU is a different scale, so the amounts are cleared to be entered again
    const iuSwitch = v!==unit && (v==='iu' || unit==='iu');
    const ids = ['cDose','cPill','cWeek'], raw = ['cStrength','cPowder'], note = f('cUnitNote');
    if(iuSwitch){
      // an injectable's strength (mg/mL or IU/mL) and powder amount don't convert either: put aside as they are
      const vals = ids.map(id=>num(f(id).value)), rawVals = raw.map(id=>f(id).value);
      stash[unit==='iu' ? 'iu' : 'mass'] = {unit, vals, rawVals};
      const back = stash[v==='iu' ? 'iu' : 'mass'];
      ids.forEach((id, i)=>{ const x = back && back.vals[i]; f(id).value = x>0 ? round(fromMg(toMg(x, back.unit), v), 4) : ''; });
      raw.forEach((id, i)=>{ f(id).value = back && back.rawVals ? back.rawVals[i] : ''; });
      const cleared = vals.some(x=>x>0) || rawVals.some(x=>num(x)>0);
      note.hidden = !cleared;
      if(cleared) note.textContent = __`IU and ${unit==='iu' ? uL(v) : uL(unit)} don't convert, so the amounts were cleared. Enter them in ${uL(v)}, or switch back to get them back.`;
    } else {
      ids.forEach(id=>{ const x = num(f(id).value); if(x>0 && v!==unit) f(id).value = round(fromMg(toMg(x, unit), v), 4); });
      if(v!==unit) note.hidden = true;
    }
    unit = v; document.querySelectorAll('.uLbl').forEach(x=>x.textContent=uL(v)); document.querySelectorAll('.sLbl').forEach(x=>x.textContent=sU({unit:v}));
    if(f('cParts') && f('cParts').innerHTML) partsHtml();
    document.querySelectorAll('#cUnit .opt').forEach(o=>{ o.classList.toggle('active', o.dataset.v===v); o.setAttribute('aria-pressed', String(o.dataset.v===v)); });
    syncWeek(); recon();
  };
  // oral-only parts of the sheet (and tablet/bottle wording) follow the form
  const applyForm = ()=>{
    const v = segVal('cForm'), oral = v==='oral', pc = {form:'oral', piece: segVal('cPiece') || 'tablet'};
    f('oilBox').hidden = v!=='oil'; f('powderBox').hidden = v!=='powder'; f('oralBox').hidden = !oral; f('injOnly').hidden = oral;
    f('cBlendF').hidden = oral; if(f('cParts').innerHTML) partsHtml(); blendSync();
    f('cTimeF').hidden = oral && timesADay()===2;
    document.querySelectorAll('#cUnit [data-oral-only]').forEach(b=>{ b.hidden = !oral; });
    if(!oral && unit==='g') setUnit('mg');
    // an existing compound's stock is counted in mL or in tablets, which don't convert: say so before saving
    const fn = f('cFormNote'), resets = ex && isOral(ex) !== oral && (ex.vial || stockTracked(ex));
    fn.hidden = !resets;
    if(resets) fn.textContent = __`Changing between ${isOral(ex) ? __('tablets') : __('an injectable')} and ${oral ? __('tablets') : __('an injectable')} empties this compound's stock when you save (vials and bottles don't convert). You can add it again in the Stock tab.`;
    f('cPillLbl').textContent = __`Each ${pieceW(pc, 1)} contains`;
    f('cVialSum').textContent = oral ? __`Open ${contW(pc)}` : __('Open vial');
    const many = pieceW(pc, 2);
    f('cVialLbl').textContent = oral ? __`${many[0].toUpperCase()+many.slice(1)} in the ${contW(pc)}` : __('Vial size (mL)');
    f('cRemainLbl').textContent = oral ? __('Left now') : __('Left now (mL)');
    f('cVial').placeholder = oral ? 'e.g. 60' : 'e.g. 10';
    f('cDoseWord').textContent = oral ? __('Per dose') : __('Per injection');
    f('cVialHint').textContent = oral ? __`Each logged dose takes its ${many} off. Sealed ${contW(pc)}s you have on hand go in the Stock tab.` : __('Each logged injection subtracts its volume. For powder vials the size is the water you added. Sealed vials you have on hand go in the Stock tab.');
    syncWeek(); recon();
  };
  bindSeg('cForm', applyForm);
  partsHtml(); if(c.blend) blendSync();
  f('cBlend').addEventListener('change', blendSync);
  f('cParts').addEventListener('input', e=>{
    const row = e.target.closest('.blend-part'); if(!row) return; const p = parts[+row.dataset.i];
    if(e.target.classList.contains('bp-name')) p.name = e.target.value;
    if(e.target.classList.contains('bp-amt')) p.amt = num(e.target.value);
    if(e.target.classList.contains('bp-hl')) p.halfLife = num(e.target.value);
    blendSync();
  });
  // a part named after a compound with a published half-life gets it filled in (when its box is empty)
  f('cParts').addEventListener('change', e=>{
    if(!e.target.classList.contains('bp-name')) return;
    const row = e.target.closest('.blend-part'), p = parts[+row.dataset.i], h = halfLifeFor(p.name);
    if(h && !(p.halfLife > 0)){ p.halfLife = h[1]; row.querySelector('.bp-hl').value = h[1]; blendSync(); }
  });
  f('cParts').addEventListener('click', e=>{
    const b = e.target.closest('.bp-rm'); if(!b || parts.length <= 2) return;
    parts.splice(+b.closest('.blend-part').dataset.i, 1); partsHtml(); blendSync();
  });
  f('cPartAdd').addEventListener('click', ()=>{ if(parts.length >= 8) return toast(__('A blend can have up to 8 parts.')); parts.push({name:'', amt:null}); partsHtml(); f('cParts').lastElementChild.querySelector('input').focus(); });
  
  // Sustanon 250's label: 30 mg propionate, 60 mg phenylpropionate, 60 mg isocaproate and 100 mg decanoate per mL.
  // Only propionate has a published half-life in the list, so the others are left for you to fill in.
  if(f('cSust')) f('cSust').addEventListener('click', ()=>{
    if(segVal('cForm')!=='oil') document.querySelector('#cForm .opt[data-v="oil"]').click();
    parts = [[__('Testosterone propionate'), 30], [__('Testosterone phenylpropionate'), 60], [__('Testosterone isocaproate'), 60], [__('Testosterone decanoate'), 100]]
      .map(([name, amt])=>{ const h = halfLifeFor(name); return {name, amt, ...(h && h[0]===name ? {halfLife:h[1]} : {})}; });
    if(!f('cName').value.trim()) f('cName').value = 'Sustanon 250';
    partsHtml(); blendSync();
  });
  
  // half-life: suggest the published figure for a compound we know, and a list to pick from
  const halfSug = ()=>{
    const h = halfLifeFor(f('cName').value), box = f('cHalfSug'), cur = num(f('cHalf').value);
    if(!h || (cur > 0 && Math.abs(cur - h[1]) < 1e-9)){ box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `${__`${escV(h[0])}: published half-life ${escV(h[2])}.`} <button type="button" class="chip-btn" id="cHalfUse" style="margin-left:4px">${__`Use ${escV(String(h[1]))} days`}</button>`;
    f('cHalfUse').addEventListener('click', ()=>{ f('cHalf').value = h[1]; halfSug(); });
    if(!(cur > 0)) f('cHalfBox').open = true;
  };
  f('cName').addEventListener('input', halfSug);
  f('cHalf').addEventListener('input', halfSug);
  halfSug();
  f('cHalfList').addEventListener('click', e=>{
    const b = e.target.closest('[data-hl]'); if(!b) return;
    const h = halfLives()[+b.dataset.hl];
    f('cHalf').value = h[1];
    if(!f('cName').value.trim()) f('cName').value = __v(h[0]);
    b.closest('details').open = false; halfSug(); toast(__`Half-life set to ${h[1]} days`);
  });
  f('cHalfFind').addEventListener('input', e=>{
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#cHalfList .hl-row').forEach(b=>{ const h = halfLives()[+b.dataset.hl]; b.hidden = !!q && ![h[0], ...h[3]].some(x=>x.toLowerCase().includes(q)); });
  });
  const applyStockOnly = ()=>{ const on = f('cStockOnly').checked; f('protoBox').hidden = on; document.querySelectorAll('#sheetRoot .proto-only').forEach(x=>{ x.hidden = on; }); if(!ex) f('cSave').textContent = on ? __('Add to stock') : __('Add compound'); else if(opts.startUsing) f('cSave').textContent = on ? __('Save changes') : __('Start using'); };
  f('cStockOnly').addEventListener('change', applyStockOnly); applyStockOnly();
  let takenSet = !!ex && isOral(ex);
  bindSeg('cTaken', ()=>{ takenSet = true; });
  bindSeg('cPiece', v=>{
    if(!takenSet){ const r = PIECE_ROUTE[v] || 'Oral';
      document.querySelectorAll('#cTaken .opt').forEach(o=>{ const on = o.dataset.v===r; o.classList.toggle('active', on); o.setAttribute('aria-pressed', String(on)); }); }
    applyForm();
  });
  bindSeg('cPerDay', ()=>{ applyForm(); cycPreview(); });
  bindSeg('cUnit', v=>setUnit(v));
  bindSeg('cSchType', v=>{ f('weeklyBox').hidden = v!=='weekly'; f('intervalBox').hidden = v!=='interval'; syncWeek(); });
  bindSeg('cTime', ()=>{});
  let mySites = new Set(Array.isArray(c.sites) ? c.sites : []);
  const renderMySites = ()=>{
    const route = segVal('cRoute') || 'IM';
    f('cSites').innerHTML = SITES[route].map(s=>`<button type="button" class="opt ${mySites.has(s)?'active':''}" data-site="${esc(s)}" aria-pressed="${mySites.has(s)}">${escV(s)}</button>`).join('');
  };
  f('cSites').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    const s = b.dataset.site; mySites.has(s) ? mySites.delete(s) : mySites.add(s); renderMySites();
  });
  bindSeg('cRoute', ()=>{ mySites = new Set(); renderMySites(); });
  renderMySites();
  f('cDays').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    const d = +b.dataset.d; days.has(d) ? days.delete(d) : days.add(d);
    b.classList.toggle('active', days.has(d)); b.setAttribute('aria-pressed', days.has(d)); syncWeek();
  });
  f('cEveryQuick').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    f('cEvery').value = b.dataset.v;
    f('cEveryQuick').querySelectorAll('.opt').forEach(o=>o.classList.toggle('active', o===b)); syncWeek();
  });
  f('cEvery').addEventListener('input', ()=>{ f('cEveryQuick').querySelectorAll('.opt').forEach(o=>o.classList.toggle('active', +o.dataset.v===num(f('cEvery').value))); syncWeek(); });
  ['cStrength','cPowder','cWater','cPill'].forEach(i=>f(i).addEventListener('input', recon));
  f('cDose').addEventListener('input', ()=>{ syncWeek(); recon(); });
  f('cWeek').addEventListener('input', ()=>{ syncDose(); recon(); });
  f('cWater').addEventListener('input', ()=>{ if(!f('cVial').value || f('cVial').dataset.auto){ f('cVial').value = f('cWater').value; f('cVial').dataset.auto='1'; } });
  f('cBarrel').addEventListener('change', ()=>{ f('cBarrelCustom').hidden = f('cBarrel').value!=='__custom'; recon(); });
  f('cBarrelCustom').addEventListener('input', recon);
  bindSeg('cSyr', v=>{
    let cur = f('cBarrel').value; if(cur==='__custom') cur = f('cBarrelCustom').value.trim();
    const keep = SYRINGES[v].barrels.includes(cur) ? cur : '';
    f('cBarrel').innerHTML = barrelOpts(v, keep); f('cBarrelCustom').hidden = true; recon();
  });
  f('cNeedle').addEventListener('change', ()=>{ f('cNeedleCustom').hidden = f('cNeedle').value!=='__custom'; });
  // cycle length
  const formSchedule = ()=> segVal('cSchType')==='interval'
    ? {type:'interval', every:num(f('cEvery').value), start:f('cStart').value}
    : {type:'weekly', days:[...days]};
  const formCycle = ()=>{
    if(segVal('cCycle')!=='cycle') return null;
    const n = Math.round(num(f('cCycLen').value)); if(!(n>=1)) return {bad:'len'};
    const unitC = segVal('cCycUnit') || 'weeks';
    const len = unitC==='weeks' ? n*7 : n;
    const sc = formSchedule();
    const start = sc.type==='interval' ? sc.start : f('cCycStart').value;
    if(!start) return {bad:'start'};
    return {start, days:len, unit:unitC};
  };
  const cycPreview = ()=>{
    const box = f('cCycPrev'); if(!box) return;
    const cy = formCycle();
    if(!cy){ box.innerHTML = ''; return; }
    if(cy.bad){ box.innerHTML = cy.bad==='len' ? __('Enter how long the cycle lasts.') : __('Pick the date the cycle starts.'); return; }
    if(cy.days > 730){ box.innerHTML = __('That\u2019s longer than two years. Use Ongoing instead.'); return; }
    const tmp = {schedule: formSchedule(), cycle: cy, pauses: [], form: segVal('cForm'), perDay: timesADay()};
    const doses = hasSchedule(tmp) ? cycleDoses(tmp, cy) : [];
    const last = ymd(addDays(parseYmd(cycleEndOf(cy)), -1));
    box.innerHTML = `${__`<b>${escV(cycleLengthText(cy))}</b>: ${escV(fmtDate(parseYmd(cy.start)))} to ${escV(fmtDate(parseYmd(last)))}`}` +
      (hasSchedule(tmp) ? `<br>${doses.length*perDay(tmp)} ${__p(doses.length*perDay(tmp),'dose','doses')}${doses.length ? __` · last dose ${escV(fmtDate(doses[doses.length-1]))}` : ''}` : ('<br>'+__('Pick the schedule above to see the doses.')));
  };
  const startLabel = ()=>{ const lb = document.querySelector('label[for="cStart"]'); if(lb) lb.textContent = segVal('cCycle')==='cycle' ? __('Cycle starts (first dose)') : __('First dose on'); };
  bindSeg('cCycle', v=>{
    f('cycleBox').hidden = v!=='cycle';
    if(v==='cycle' && !f('cCycLen').value){ f('cCycLen').value = 6; syncCycQuick(); }
    // turning a cycle on for an existing compound: start it today rather than on the original first-dose date
    if(v==='cycle' && ex && !ex.cycle){ f('cStart').value = ymd(new Date()); f('cCycStart').value = ymd(new Date()); }
    if(v==='ongoing' && ex && !ex.cycle && ex.schedule && ex.schedule.start) f('cStart').value = ex.schedule.start;
    if(v==='ongoing' && ex && ex.cycle && cycleState(ex).state==='done') f('cStart').value = ymd(new Date());
    startLabel(); cycPreview();
  });
  startLabel();
  bindSeg('cCycUnit', ()=>{ syncCycQuick(); cycPreview(); });
  const syncCycQuick = ()=>{ const n = num(f('cCycLen').value), wk = segVal('cCycUnit')==='weeks'; f('cCycQuick').querySelectorAll('.opt').forEach(o=>o.classList.toggle('active', wk && +o.dataset.w===n)); };
  f('cCycQuick').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    f('cCycLen').value = b.dataset.w;
    document.querySelectorAll('#cCycUnit .opt').forEach(o=>o.classList.toggle('active', o.dataset.v==='weeks'));
    syncCycQuick(); cycPreview();
  });
  ['cCycLen','cCycStart','cEvery','cStart'].forEach(i=>f(i).addEventListener('input', ()=>{ syncCycQuick(); cycPreview(); }));
  f('cSchType').addEventListener('click', ()=>setTimeout(()=>{ f('cCycStartF').hidden = segVal('cSchType')==='interval'; cycPreview(); }));
  f('cDays').addEventListener('click', ()=>setTimeout(cycPreview));
  f('cEveryQuick').addEventListener('click', ()=>setTimeout(cycPreview));
  syncCycQuick(); cycPreview();
  syncWeek(); recon();

  // dose history (edited locally, applied on save)
  let hist = ex ? (ex.doseHistory||[]).map(e=>({...e})) : [];
  // the preview: shown once the dose or schedule differs from what's saved
  let planT = null;
  const planDraw = ()=>{
    const box = f('cPlan'); if(!box) return;
    const show = h => { box.innerHTML = h; box.hidden = !h; };
    if(ex.stockOnly || f('cStockOnly').checked || !hasLevels(ex) || okUnit(unit)!==okUnit(ex.unit) || segVal('cForm')!==ex.form) return show('');
    const d = num(f('cDose').value), sc = formSchedule(), pd = timesADay();
    if(!(d > 0) || (sc.type==='interval' ? !(sc.every >= 1 && sc.every <= 365 && okYmd(sc.start)) : !sc.days.length)) return show('');
    const mg = toMg(d, unit), key = s => s.type==='interval' ? `i${+s.every}|${s.start}` : 'w' + [...(s.days||[])].map(Number).sort().join('');
    const sameDose = round(fromMg(ex.dosePerInj||0, unit), 3) === round(d, 3);
    if(sameDose && key(sc)===key(ex.schedule||{}) && pd===perDay(ex)) return show('');
    const from = f('cDoseFrom') && okYmd(f('cDoseFrom').value) ? f('cDoseFrom').value : ymd(new Date());
    const next = {...ex, schedule: sc, perDay: pd, time: segVal('cTime'), dosePerInj: mg, doseHistory: sameDose ? hist : hist.filter(e=>e.from!==from).concat([{from, dose:mg}])};
    show(planHtml(ex, next));
  };
  if(ex){
    const later = ()=>{ clearTimeout(planT); planT = setTimeout(()=>{ if(f('cPlan')) planDraw(); }, 200); };
    f('protoBox').addEventListener('input', later); f('protoBox').addEventListener('click', later); f('oralBox').addEventListener('click', later);
  }
  const renderHist = ()=>{
    const box = f('doseHist'); if(!box) return;
    const rows = hist.slice().sort((a,b)=>a.from<b.from?1:-1);
    const today = ymd(new Date());
    box.innerHTML = rows.length ? rows.map(e=>`<div class="kv"><span>${__`From ${escV(fmtDate(parseYmd(e.from)))}${e.from>today?__(' (planned)'):''}`}</span>
        <span>${escV(fmtAmt(e.dose, unit))} ${hist.length>1?`<button type="button" class="btn btn-danger" style="min-height:40px; min-width:44px; padding:0 8px; margin-left:6px" aria-label="${__`Remove this dose change`}" data-hdel="${esc(e.from)}">✕</button>`:''}</span></div>`).join('')
      : ('<div class="small muted" style="padding-bottom:10px">'+__('No planned dose yet.')+'</div>');
    box.querySelectorAll('[data-hdel]').forEach(b=>b.addEventListener('click', ()=>{ hist = hist.filter(e=>e.from!==b.dataset.hdel); renderHist(); }));
  };
  renderHist();
  // pause controls act immediately (without closing the sheet)
  const renderPause = ()=>{
    const box = f('pauseBox'); if(!box) return;
    const cur = currentPause(ex), up = upcomingPause(ex);
    if(cur || up){
      const p = cur || up;
      box.innerHTML = `<p class="small" style="margin:0 0 10px">${__`${cur?__('Paused'):__('Pause planned')} from ${escV(fmtDate(parseYmd(p.from)))}${p.to?__` until ${escV(fmtDate(parseYmd(p.to)))}`:''}. No reminders or missed doses while paused.`}</p>
        <button type="button" class="btn btn-block" id="pauseEnd">${cur?__('Resume today'):__('Cancel planned pause')}</button><div style="height:10px"></div>`;
      f('pauseEnd').addEventListener('click', ()=>{
        const today = ymd(new Date());
        if(cur && cur.from < today) cur.to = today; else ex.pauses = ex.pauses.filter(x=>x!==p);
        // the sheet stays open, so anything else being edited in it isn't lost
        save(); renderPause(); render(); toast(cur ? __`${ex.name} resumed` : __('Planned pause cancelled'));
      });
    } else {
      box.innerHTML = `<div class="row2">
          <div class="field"><label for="pFrom">${__`Pause from`}</label><input id="pFrom" type="date" value="${ymd(new Date())}"></div>
          <div class="field"><label for="pTo">${__`Resume on (optional)`}</label><input id="pTo" type="date"></div></div>
        <button type="button" class="btn btn-outline btn-block" id="pauseGo">${__`Pause ${escV(ex.name)}`}</button><div class="form-err" id="pErr"></div>`;
      f('pauseGo').addEventListener('click', ()=>{
        const from = f('pFrom').value, to = f('pTo').value || null;
        if(!from) return f('pErr').textContent = __('Pick the date the pause starts.');
        if(to && to <= from) return f('pErr').textContent = __('The resume date must be after the start.');
        ex.pauses = (ex.pauses||[]).concat([{from, to}]);
        save(); renderPause(); render(); toast(__`${ex.name} paused${to?__` until ${fmtShort(parseYmd(to))}`:''}`);
      });
    }
  };
  if(ex) renderPause();

  if(ex) f('cDel').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to remove'), ()=>{
    db.compounds = db.compounds.filter(x=>x.id!==ex.id); save(); closeSheet(); render(); toast(__('Compound removed. Its history is kept.'));
  }));

  let slipOk = null;
  f('cSave').addEventListener('click', ()=>{
    const err = f('cErr'); err.textContent = '';
    const name = nameTyped(f('cName').value);
    const form = segVal('cForm');
    const s = strength();
    if(!name){ f('cName').focus(); return err.textContent = __('Enter a name.'); }
    if(!(s>0)) return err.textContent = form==='powder' ? __('Enter the powder amount and the water added.') : form==='oral' ? __`Enter how much each ${pieceW({form:'oral', piece:segVal('cPiece')}, 1)} contains.` : __`Enter the strength in ${sU({unit})}/mL.`;
    if(s > MAX_STRENGTH || (form==='powder' && num(f('cPowder').value) > MAX_STRENGTH)) return err.textContent = TOO_LARGE;
    const stockOnly = f('cStockOnly').checked;
    const type = stockOnly ? 'weekly' : segVal('cSchType');
    let schedule;
    // not in the protocol: nothing is planned, but a schedule it already had is kept for when it's used again
    if(stockOnly) schedule = ex && ex.schedule ? ex.schedule : {type:'weekly', days:[]};
    else if(type==='interval'){
      const every = num(f('cEvery').value);
      if(!(every>=1 && every<=365)) return err.textContent = __('Enter how many days between doses: 1 to 365 (e.g. 3.5).');
      if(!f('cStart').value) return err.textContent = __('Pick the date of the first dose.');
      schedule = {type, every, start:f('cStart').value};
    } else {
      schedule = {type:'weekly', days:[...days].sort()};
    }
    const cycle = stockOnly ? null : formCycle();
    if(cycle && cycle.bad) return err.textContent = cycle.bad==='len' ? __('Enter how long the cycle lasts, or choose Ongoing.') : __('Pick the date the cycle starts.');
    if(cycle && cycle.days > 730) return err.textContent = __('A cycle can be up to two years. Use Ongoing for longer.');
    if(cycle && (schedule.type==='interval' || schedule.days.length) && !cycleDoses({schedule, cycle, pauses:[]}, cycle).length) return err.textContent = __('No doses fall inside this cycle. Check the start date and length.');
    if(!stockOnly && ex && ex.stockOnly && !(schedule.type==='interval' || schedule.days.length)) return err.textContent = __('Pick a schedule to start using it, or turn Stock only back on.');
    const doseIn = num(f('cDose').value);
    const slip = stockOnly || !(doseIn > 0) ? null : doseSlip({form, piece: segVal('cPiece') || 'tablet'}, toMg(doseIn, unit)/s), slipKey = `${doseIn}|${unit}|${s}`;
    if(slip && (slip.block || slipOk !== slipKey)){ slipOk = slipKey; return err.textContent = slip.text; }
    let barrel = f('cBarrel').value; if(barrel==='__custom') barrel = f('cBarrelCustom').value.trim();
    let needleG = f('cNeedle').value; if(needleG==='__custom') needleG = f('cNeedleCustom').value.trim().slice(0, 30);
    const vialSize = num(f('cVial').value), remain = num(f('cRemain').value);
    const half = num(f('cHalf').value);
    let blend = null;
    if(blendOn()){
      const ps = parts.map(p=>({name:String(p.name||'').trim(), amt:+p.amt, halfLife:+p.halfLife}));
      if(ps.some(p=>!p.name || !(p.amt > 0))) return err.textContent = __`Blend: give every part a name and ${form==='powder' ? __`how many ${sU({unit})} are in the vial` : __`its ${sU({unit})}/mL`}, or remove it.`;
      if(ps.some(p=>p.amt > MAX_STRENGTH)) return err.textContent = __`Blend: ${TOO_LARGE}`;
      if(ps.some(p=>p.halfLife && !(p.halfLife > 0 && p.halfLife <= 400))) return err.textContent = __('Blend: a half-life has to be between 0 and 400 days, or empty.');
      blend = ps.map(p=>({name:p.name.slice(0, 60), amt:p.amt, ...(p.halfLife > 0 ? {halfLife:p.halfLife} : {})}));
    }
    const prevSched = ex ? JSON.stringify([ex.schedule, perDay(ex)]) : null;
    const wasOral = ex ? isOral(ex) : null, wasParked = !!(ex && ex.stockOnly);
    const prevStrength = ex ? ex.strength : null;
    const prevStart = ex && ex.schedule ? ex.schedule.start : null;
    const out = ex || {id:uid(), createdAt:new Date().toISOString(), pauses:[]};
    if(ex) out._oldCycle = ex.cycle ? {...ex.cycle} : null;
    let newDose = doseIn>0 ? toMg(doseIn, unit) : null;
    if(newDose){
      const fromK = ex ? (f('cDoseFrom').value || ymd(new Date())) : ymd(new Date());
      const prev = hist.length ? doseOn({doseHistory:hist}, parseYmd(fromK)) : null;
      // the field shows 3 decimals, so an untouched field must not count as a new dose (e.g. 83.3333 → 83.333)
      if(prev!=null && round(fromMg(prev, unit),3) === round(doseIn,3)) newDose = prev;
      else if(prev==null || Math.abs(prev - newDose) > 1e-9){
        hist = hist.filter(e=>e.from!==fromK).concat([{from:fromK, dose:newDose}]).sort((a,b)=>a.from<b.from?-1:1);
      }
    }
    const oral = form==='oral';
    Object.assign(out, {
      name, form, strength: round(s,6), unit, route: oral ? (segVal('cTaken') || 'Oral') : segVal('cRoute'), time: segVal('cTime'),
      dosePerInj: newDose, schedule, barrel: oral ? '' : barrel, syringe: oral ? undefined : segVal('cSyr'),
      powderMg: form==='powder' ? num(f('cPowder').value) : null,
      waterMl: form==='powder' ? num(f('cWater').value) : null,
      vial: vialSize>0 ? vialFromSheet(ex, vialSize, remain) : null,
      halfLife: half>0 && !blend ? half : null,
      sites: oral ? [] : [...mySites].filter(x=>SITES[segVal('cRoute')].includes(x)),
      doseHistory: hist, hlChecked: true
    });
    if(stockOnly) out.stockOnly = true; else delete out.stockOnly;
    if(needleG && !oral) out.needleG = needleG; else delete out.needleG;
    if(oral || !out.syringe) delete out.syringe;
    if(blend) out.blend = blend; else delete out.blend;
    // a lab-tested strength stays only while the strength isn't changed by hand here
    if(out.vial && out.vial.tested && !(prevStrength > 0 && Math.abs(out.strength - prevStrength) < 1e-9)) delete out.vial.tested;
    if(oral) Object.assign(out, {perDay: timesADay(), piece: segVal('cPiece') || 'tablet', supplement: f('cSupp').checked});
    else { delete out.perDay; delete out.piece; delete out.supplement; }
    // vials (mL) and bottles (tablets) don't convert: switching between an injectable and an oral starts stock afresh
    if(ex && wasOral !== oral && (out.vial || stockTracked(out))){ out.vial = null; delete out.stock; setTimeout(()=>toast(__('Stock was reset because the form changed. Add it again in the Stock tab.')), 2800); }
    out.dosePerInj = hist.length ? doseOn(out, new Date()) : newDose;
    if(stockOnly && ex) delete out._oldCycle;           // parked: its cycle stays as it was
    else applyCycle(out, ex, cycle, prevStart);
    if(ex){
      // starting to use a parked compound: the days it sat in stock don't count as missed
      if(prevSched !== JSON.stringify([schedule, perDay(out)]) || (wasParked && !stockOnly)) out.scheduleSince = ymd(new Date());
      db.logs.forEach(l=>{ if(l.compoundId===ex.id) l.compoundName = name; });
    } else db.compounds.push(out);
    save(); closeSheet(); render(); haptic();
    toast(ex ? (opts.startUsing && !stockOnly ? __`${name} is now in your protocol` : __('Changes saved')) : stockOnly ? __`${name} added to Stock` : __`${name} added`);
    if(!ex && stockOnly && opts.thenStock) openStockSheet(out.id);
  });
}

/* Keep past cycles in history when the cycle setting changes (see activeWindows). */
function applyCycle(out, ex, cycle, prevStart){
  const today = ymd(new Date());
  const old = ex ? (out._oldCycle || null) : null;
  delete out._oldCycle;
  out.periods = out.periods || [];
  if(!ex){ out.cycle = cycle; out.ongoingFrom = null; return; }
  const oldDone = old && today >= cycleEndOf(old);
  if(cycle && !old){
    // ongoing → cycle: keep the ongoing time before the cycle as history
    const since = out.ongoingFrom || null;
    if(ymd(out.createdAt || today) < cycle.start) out.periods.push({start:since, end:cycle.start, anchor: since || prevStart || undefined});
    out.ongoingFrom = null;
  } else if(cycle && old){
    if(oldDone && cycle.start >= cycleEndOf(old)) out.periods.push({start:old.start, end:cycleEndOf(old), anchor:old.start});   // a new cycle after a finished one
  } else if(!cycle && old){
    if(oldDone){
      // the break since the last cycle is never judged: carry on from today (or a later first dose)
      out.periods.push({start:old.start, end:cycleEndOf(old), anchor:old.start});
      const st = out.schedule.type==='interval' && out.schedule.start > today ? out.schedule.start : today;
      out.ongoingFrom = st; if(out.schedule.type==='interval') out.schedule.start = st;
    }
    else out.ongoingFrom = old.start;           // keep going from the start of the current cycle
  }
  out.cycle = cycle;
  out.periods = out.periods.filter(p=>!p.start || !p.end || p.start < p.end);
}
function openNextCycleSheet(id){
  const c = db.compounds.find(x=>x.id===id); if(!c || !c.cycle) return;
  const old = c.cycle, oldEnd = cycleEndOf(old);
  const today = ymd(new Date());
  const def = today < oldEnd ? oldEnd : today;
  const n = old.unit==='days' ? old.days : old.days/7;
  openSheet(`<h2>${__`New cycle`}</h2>
    <p class="muted" style="margin-top:-8px">${__`${escV(c.name)} · last cycle ${escV(cycleLengthText(old))}, ${escV(fmtShort(parseYmd(old.start)))} – ${escV(fmtShort(addDays(parseYmd(oldEnd),-1)))}`}</p>
    <div class="field"><label for="ncStart">${c.schedule && c.schedule.type==='interval' ? __('First dose on') : __('Cycle starts')}</label><input id="ncStart" type="date" min="${esc(oldEnd)}" value="${esc(def)}"></div>
    <div class="row2">
      <div class="field"><label for="ncLen">${__`Length`}</label><input id="ncLen" type="number" inputmode="numeric" min="1" step="1" value="${esc(n)}"></div>
      <div class="field"><span class="field-label">${__`In`}</span>${segHtml('ncUnit',[['weeks',__('Weeks')],['days',__('Days')]], old.unit==='days'?'days':'weeks')}</div>
    </div>
    <div class="calc" id="ncPrev"></div>
    <div class="sheet-actions"><button class="btn btn-block" id="ncGo">${__`Start cycle`}</button><div class="form-err" id="ncErr" role="alert"></div></div>`);
  const f = x=>document.getElementById(x);
  const read = ()=>{ const len = Math.round(num(f('ncLen').value)); const u = segVal('ncUnit'); return {start:f('ncStart').value, days: u==='weeks' ? len*7 : len, unit:u, len}; };
  const tmpC = cy => ({...c, schedule: c.schedule.type==='interval' ? {...c.schedule, start:cy.start} : c.schedule, cycle:cy, periods:[], ongoingFrom:null});
  const prev = ()=>{
    const cy = read(), box = f('ncPrev');
    if(!(cy.len>=1) || !cy.start){ box.innerHTML = __('Pick a start date and length.'); return; }
    const doses = cycleDoses(tmpC(cy), cy);
    box.innerHTML = `${__`<b>${escV(cycleLengthText(cy))}</b>: ${escV(fmtDate(parseYmd(cy.start)))} to ${escV(fmtDate(addDays(parseYmd(cycleEndOf(cy)),-1)))}<br>${doses.length*perDay(c)} ${__p(doses.length*perDay(c),'dose','doses')}${doses.length?__` · last dose ${escV(fmtDate(doses[doses.length-1]))}`:''}`}`;
  };
  bindSeg('ncUnit', prev); ['ncStart','ncLen'].forEach(x=>f(x).addEventListener('input', prev)); prev();
  f('ncGo').addEventListener('click', ()=>{
    const cy = read(), e = f('ncErr');
    if(!cy.start) return e.textContent = __('Pick the start date.');
    if(cy.start < oldEnd) return e.textContent = __`The new cycle can't start before the last one ended (${fmtDate(parseYmd(oldEnd))}).`;
    if(!(cy.len>=1)) return e.textContent = __('Enter how long the cycle lasts.');
    if(cy.days > 730) return e.textContent = __('A cycle can be up to two years.');
    if(!cycleDoses(tmpC(cy), cy).length) return e.textContent = __('No doses fall inside this cycle. Check the schedule.');
    c.periods = (c.periods||[]).concat([{start:old.start, end:oldEnd, anchor:old.start}]);
    c.cycle = {start:cy.start, days:cy.days, unit:cy.unit};
    if(c.schedule.type==='interval') c.schedule.start = cy.start;
    save(); closeSheet(); render(); haptic(); toast(__`${c.name}: new cycle from ${fmtShort(parseYmd(cy.start))}`);
  });
}

/* ---------- Log sheet (new or edit) ---------- */
function openLogSheet(opts={}){
  if(!db.compounds.length && !opts.logId){ ui.mode='inj'; ui.tab='setup'; render(); return openCompoundSheet(); }
  const ex = opts.logId ? db.logs.find(l=>l.id===opts.logId) : null;
  if(ex && ex.skipped){
    openSheet(`<h2>${__`Skipped dose`}</h2>
      <p class="muted" style="margin-top:-8px">${escV(ex.compoundName||'')} · ${escV(fmtDate(ex.date))}</p>
      <p class="small">${__`Marked as skipped on purpose, so it doesn't count as missed.`}</p>
      <button class="btn btn-danger btn-block" id="unskip">${__`Remove skip`}</button>`);
    $('#unskip').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to remove'), ()=>{
      db.logs = db.logs.filter(l=>l.id!==ex.id); save(); closeSheet(); render(); toast(__('Skip removed'));
    }));
    return;
  }
  const usable = db.compounds.filter(inProtocol);
  if(!ex && !usable.length){ ui.mode='inj'; ui.tab='setup'; render(); return openCompoundSheet(); }
  let cid = ex ? ex.compoundId : (opts.compoundId && usable.some(c=>c.id===opts.compoundId) ? opts.compoundId : (usable.find(c=>statusFor(c).due) || usable[0]).id);
  const getC = () => db.compounds.find(c=>c.id===cid);
  let c = getC();
  let when;
  if(ex) when = new Date(ex.date);
  else if(opts.day){
    when = parseYmd(opts.day);
    // twice a day: the dose asked for (Calendar row), or the first empty one on that day (morning, then night)
    const night = c && perDay(c)===2 ? (opts.slot===0 || opts.slot===1 ? opts.slot===1 : timeline(c, when, when).some(t=>t.slot===0 && t.log)) : c && c.time==='night';
    const [h,m] = hm(night ? db.settings.night : db.settings.morning);
    if(ymd(when)===ymd(new Date())) when = new Date(); else when.setHours(h,m,0,0);
  } else when = new Date();
  const compOpts = db.compounds.filter(x=>inProtocol(x) || x.id===cid).map(x=>`<option value="${esc(x.id)}" ${x.id===cid?'selected':''}>${escV(x.name)}</option>`).join('')
    + (ex && !c ? `<option value="${esc(ex.compoundId)}" selected>${escV(ex.compoundName||__('Removed compound'))}</option>` : '');
  openSheet(`
    <h2>${ex?__('Edit dose'):__('Log dose')}</h2>
    ${''}
    <div class="field"><label for="lComp">${__`Compound`}</label><select id="lComp">${compOpts}</select></div>
    <div class="row2">
      <div class="field"><label for="lDose">${__`Dose (`}<span id="lUnit">${escV(uL((c&&c.unit)||(ex&&ex.unit)||'mg'))}</span>)</label><input id="lDose" type="number" inputmode="decimal" min="0" step="any"></div>
      <div class="field"><label for="lDate">${__`Date &amp; time`}</label><input id="lDate" type="datetime-local" value="${toLocalInput(when)}"></div>
    </div>
    <div class="calc" id="lCalc"></div>
    <div class="field" id="lSiteF"><div class="field-label site-head"><span>${__`Injection site`}</span><button type="button" class="link-btn" id="lMapBtn" aria-expanded="false">${__`Body map`}</button></div><div class="bm-pick" id="lMap" hidden></div><div class="site-grid" id="lSites"></div></div>
    <div class="field" id="lReactF"><span class="field-label">${__`Site reaction (optional)`}</span>
      <div class="opt-grid" id="lReact" role="group">${SITE_ISSUES.map(([v,l])=>`<button type="button" class="opt ${ex && (ex.react||[]).includes(v)?'active':''}" aria-pressed="${!!(ex && (ex.react||[]).includes(v))}" data-v="${esc(v)}">${escV(l)}</button>`).join('')}</div>
      <div class="hint">${__`Leave these off if the site is fine. You can add one later by editing this dose, or in the daily check-in.`}</div></div>
    <div class="field"><label for="lNotes">${__`Notes`}</label><textarea id="lNotes" placeholder="${c && isOral(c) ? __('Side effects, how you feel…') : __('Side effects, how you feel, site pain…')}">${escV(ex?ex.notes||'':'')}</textarea></div>
    <div class="sheet-actions"><button class="btn btn-block" id="lSave">${ex?__('Save changes'):__('Save dose')}</button><div class="form-err" id="lErr" role="alert" style="margin-top:6px; min-height:0"></div></div>
    ${ex?`<button class="btn btn-danger btn-block" style="margin-top:10px" id="lDel">${__`Delete entry`}</button>`:''}
    
  `);
  const f = id => document.getElementById(id);
  let site = ex ? ex.site || null : null;
  const react = new Set(ex && ex.react ? ex.react : []);
  f('lReact').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    const on = !react.has(b.dataset.v); on ? react.add(b.dataset.v) : react.delete(b.dataset.v);
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
  });
  const unitOf = () => (c && c.unit) || (ex && ex.unit) || 'mg';
  const renderSites = ()=>{
    const oral = isOral(c) || (!c && ex && ex.piece);
    f('lSiteF').hidden = !!oral; f('lReactF').hidden = !!oral;
    if(oral){ site = null; f('lSites').innerHTML = ''; return; }
    const route = c && SITES[c.route] ? c.route : (ex && SITES.SubQ.includes(ex.site) ? 'SubQ' : 'IM');
    const last = siteHistory(route);
    const sug = suggestSite(route, c);
    if(!ex && (!site || !SITES[route].includes(site))) site = sug;
    const mine = c ? sitesFor(c) : SITES[route];
    const order = mine.concat(SITES[route].filter(s=>!mine.includes(s)));
    f('lSites').innerHTML = order.map(s=>{
      const ago = last[s] ? __`${diffDays(new Date(), last[s])}d ago` : __('Not used yet');
      return `<button type="button" class="opt ${s===site?'active':''} ${s===sug?'suggest':''} ${mine.includes(s)?'':'other-site'}" data-s="${esc(s)}">${escV(s)}<span class="sub">${s===sug?__('Suggested · '):''}${ago}</span></button>`;
    }).join('');
    drawMap();
  };
  // the body map in the sheet picks a site too (same choice as the list under it)
  const drawMap = ()=>{
    if(f('lMap').hidden || !c || isOral(c)) return;
    const st = siteStates([c], {sel: site}).filter(x=>x.route===(c.route==='SubQ' ? 'SubQ' : 'IM'));
    f('lMap').innerHTML = bodyMapSvg(st, {pick:true}) + BM_LEGEND;
  };
  f('lMapBtn').addEventListener('click', ()=>{
    const open = f('lMap').hidden; f('lMap').hidden = !open; f('lMapBtn').setAttribute('aria-expanded', String(open));
    f('lMapBtn').textContent = open ? __('Hide map') : __('Body map'); drawMap();
  });
  const pickFromMap = e=>{
    const g = e.target.closest('.bm-site'); if(!g) return;
    if(e.type==='keydown' && e.key!=='Enter' && e.key!==' ') return;
    e.preventDefault(); e.stopPropagation();
    site = g.dataset.s; renderSites();
  };
  f('lMap').addEventListener('click', pickFromMap);
  f('lMap').addEventListener('keydown', pickFromMap);
  const prefill = ()=>{
    if(ex){ f('lDose').value = round(fromMg(ex.dose, unitOf()), 3); return; }
    const last = db.logs.filter(l=>l.compoundId===cid && !l.skipped).sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
    const planned = c ? doseOn(c, when) : null;
    const mg = planned>0 ? planned : (last ? last.dose : null);
    f('lDose').value = mg ? round(fromMg(mg, unitOf()), 3) : '';
  };
  const calc = ()=>{
    const d = num(f('lDose').value), strength = c ? c.strength : (ex && ex.strength);
    let h = '';
    if(d>0 && strength>0){
      const v = toMg(d, unitOf())/strength;
      h = isOral(c) ? `${__`Take <b>${escV(takeText(c, v))}</b>`}<br>` : `${__`Draw ${drawText(v, c)}`}<div class="calc-scale">${syringeSvg(c, v, false)}</div>`;
      if(c && c.blend) h += `${__`That's ${escV(blendSplitText(c, toMg(d, unitOf())))}`}<br>`;
      const st = c && stockInfo(c);
      if(st){
        // the same rule as saving (adjustStock): only doses from the open vial change it
        const at = f('lDate') && f('lDate').value ? new Date(f('lDate').value) : new Date();
        const prevVol = ex && ex.compoundId===cid && fromOpenVial(c, ex.date) ? tookOf(ex) : 0;
        const after = st.rem + prevVol - (fromOpenVial(c, at) ? v : 0), cw = contW(c);
        h += `${__`${cap1(cw)} after this: <b>${round(Math.max(0,after),2)} ${escV(volUnit(c, 2))}</b>${after<0?__` (more than is left — start a new ${cw} first)`:''}`}`;
      }
    }
    if(!ex && c){
      // logging the same dose twice is an easy slip: say what's already there for that day
      const k = String(f('lDate').value).slice(0, 10), had = db.logs.filter(l=>l.compoundId===cid && !l.skipped && ymd(l.date)===k);
      if(had.length >= perDay(c)) h += `<div id="lHad" style="margin-top:8px"><b>${__`Already logged that day:`}</b> ${had.map(l=>`${escV(fmtAmt(l.dose, l.unit || c.unit))} ${escV(fmtTime(l.date))}`).join(', ')}</div>`;
    }
    f('lCalc').innerHTML = h;
  };
  f('lSites').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    site = b.dataset.s; f('lSites').querySelectorAll('.opt').forEach(o=>o.classList.toggle('active', o===b));
  });
  f('lComp').addEventListener('change', ()=>{ cid = f('lComp').value; c = getC(); f('lUnit').textContent = uL(unitOf()); if(!ex) site=null; renderSites(); prefill(); calc(); });
  f('lDose').addEventListener('input', calc);
  f('lDate').addEventListener('input', calc);
  renderSites(); prefill(); calc();
  

  if(ex) f('lDel').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to delete'), ()=>{
    putDoseBack(ex); returnSupplies(ex);
    db.logs = db.logs.filter(l=>l.id!==ex.id); save(); closeSheet(); render(); toast(__('Entry deleted'));
  }));

  let slipOk = null;
  f('lSave').addEventListener('click', ()=>{
    const err = f('lErr'); err.textContent = '';
    const d = num(f('lDose').value);
    const dt = new Date(f('lDate').value);
    if(!cid) return err.textContent = __('Choose a compound.');
    if(!(d>0)) return err.textContent = __`Enter a dose above 0 ${uL(unitOf())}.`;
    if(isNaN(dt.getTime())) return err.textContent = __('Pick a date and time.');
    if(dt - Date.now() > 36e5) return err.textContent = __('That time is in the future. Log doses after you take them.');
    const unit = unitOf();
    const mg = toMg(d, unit);
    // an edited log keeps the strength of the vial it came from (the compound may have moved to a new strength since)
    const strength = ex && ex.compoundId===cid && ex.strength>0 ? ex.strength : (c ? c.strength : ex.strength);
    const vol = strength>0 ? mg/strength : null;
    const slip = doseSlip(c || {form: ex && ex.piece ? 'oral' : 'oil', piece: ex && ex.piece}, vol), slipKey = `${cid}|${mg}`;
    if(slip && (slip.block || slipOk !== slipKey)){ slipOk = slipKey; return err.textContent = slip.text; }
    const notes = f('lNotes').value.trim();
    if(ex){
      putDoseBack(ex); // undo old
      // moved to another compound: what it came out of is that compound's now
      if(c && ex.compoundId !== cid){ ['batch','barrel','needle'].forEach(k=>delete ex[k]); Object.assign(ex, logStamp(c, dt)); }
      Object.assign(ex, {compoundId:cid, compoundName: c?c.name:ex.compoundName, strength, unit, dose:mg, volumeMl:vol, date:dt.toISOString(), site, notes});
      if(react.size && site) ex.react = [...react]; else delete ex.react;
      delete ex.labFix;        // edited by hand: what's entered now is the record
      if(isOral(c)) ex.piece = c.piece || 'tablet'; else if(c) delete ex.piece;
      takeDose(ex);
    } else {
      // a twice-daily dose logged for a particular morning or night (from the Calendar) keeps that slot
      const slot = (opts.slot===0 || opts.slot===1) && c && perDay(c)===2 && opts.day && ymd(new Date(+dt - 4*3600e3))===opts.day ? {slot:opts.slot} : {};
      const nl = {id:uid(), compoundId:cid, compoundName:c.name, strength, unit, dose:mg, volumeMl:vol, date:dt.toISOString(), site, notes, ...(isOral(c) ? {piece:c.piece||'tablet'} : {}), ...slot, ...logStamp(c, dt), ...(react.size && site ? {react:[...react]} : {})};
      db.logs.push(nl); useSupplies(nl);
      takeDose(nl);
    }
    save(); closeSheet(); render(); haptic('success');
    toast(ex ? __('Entry updated') : __`Logged ${fmtAmt(mg, unit)} ${c?c.name:''}${site?' · '+site:''}`);
  });
}

/* ================= Programmes (data) =================
   A programme runs templates in turn for a set number of weeks. Weights still progress by double progression
   (overloadFor); deload weeks use fewer sets at about 90% of the working weight, and low readiness or stalled
   lifts suggest one. db.programmes = [{id, name, templateIds[], perWeek, weeks, start, deloadEvery, deloads[], active, endedAt}] */
function normaliseProgrammes(list){
  return (Array.isArray(list) ? list : []).filter(isObj).map(p=>({
    id: typeof p.id==='string' && /^[\w.:-]{1,80}$/.test(p.id) ? p.id : uid(),
    name: String(p.name || __('Programme')).slice(0, 60),
    templateIds: (Array.isArray(p.templateIds) ? p.templateIds : []).filter(x=>typeof x==='string').slice(0, 14),
    perWeek: Math.min(7, Math.max(1, Math.round(+p.perWeek) || 3)),
    weeks: Math.min(52, Math.max(1, Math.round(+p.weeks) || 8)),
    start: okYmd(p.start) ? p.start : ymd(new Date()),
    deloadEvery: [0,4,5,6,8].includes(+p.deloadEvery) ? +p.deloadEvery : 0,
    deloads: [...new Set((Array.isArray(p.deloads) ? p.deloads : []).map(Number).filter(n=>Number.isInteger(n) && n>=1 && n<=52))],
    active: p.active === true, endedAt: okYmd(p.endedAt) ? p.endedAt : null
  })).slice(-50);
}

/* Body measurements (data): [{id, date, waist, chest, arm, thigh, hips, neck, calf (cm), bodyFat (%)}] */
const MEASURES = [['waist',__('Waist'),'cm'],['chest',__('Chest'),'cm'],['arm',__('Arm (flexed)'),'cm'],['thigh',__('Thigh'),'cm'],['hips',__('Hips'),'cm'],['neck',__('Neck'),'cm'],['calf',__('Calf'),'cm'],['bodyFat',__('Body fat'),'%']];
function normaliseMeasures(list){
  return (Array.isArray(list) ? list : []).filter(x=>isObj(x) && okYmd(x.date)).map(x=>{
    const o = {id: typeof x.id==='string' && /^[\w.:-]{1,80}$/.test(x.id) ? x.id : uid(), date: x.date};
    MEASURES.forEach(([k])=>{ const v = +x[k], max = k==='bodyFat' ? 70 : 300; o[k] = x[k]!=null && v>0 && v<=max ? v : null; });
    return o;
  }).filter(o=>MEASURES.some(([k])=>o[k]!=null)).sort((a,b)=>a.date<b.date?-1:1).slice(-3000);
}
/* ================= Daily check-in =================
   db.checkins = [{date:'YYYY-MM-DD', energy, mood, libido, sleepQ (1-5 or null), site:{logId, issues:[..]}|null, note}]
   One per day. Shown against estimated levels (and blood tests) and in the doctor report. */
const CHECK_FIELDS = [['energy',__('Energy')],['mood',__('Mood')],['libido',__('Libido')],['sleepQ',__('Sleep quality')]];
const SITE_ISSUES = [['sore',__('Sore')],['lump',__('Lump')],['red',__('Red or warm')],['itch',__('Itchy')],['bruise',__('Bruised')]];
const siteIssueLabel = k => (SITE_ISSUES.find(x=>x[0]===k) || [k, k])[1];
function normaliseCheckins(list){
  const byDay = new Map();
  (Array.isArray(list) ? list : []).filter(isObj).forEach(x=>{
    if(!okYmd(x.date)) return;
    const o = {date:x.date};
    CHECK_FIELDS.forEach(([k])=>{ const v = Math.round(+x[k]); o[k] = v>=1 && v<=5 ? v : null; });
    if(isObj(x.site) && Array.isArray(x.site.issues)){
      const issues = [...new Set(x.site.issues.filter(i=>SITE_ISSUES.some(s=>s[0]===i)))];
      o.site = {logId: typeof x.site.logId==='string' ? x.site.logId.replace(/[^\w.:-]/g,'').slice(0,80) : null, issues};
    } else o.site = null;
    o.note = typeof x.note==='string' ? x.note.slice(0, 500) : '';
    byDay.set(o.date, o);
  });
  return [...byDay.values()].sort((a,b)=>a.date<b.date?-1:1).slice(-5000);
}
const checkinOn = k => (db.checkins||[]).find(x=>x.date===k) || null;
/* ================= Body weight =================
   db.weights = [{date:'YYYY-MM-DD', kg}], one per day, logged in the check-in or on Health > Body.
   Always stored in kg; shown in kg, lb or stones and pounds (Setup > Check-in > Body weight in). */
function normaliseWeights(list){
  const byDay = new Map();
  (Array.isArray(list) ? list : []).filter(isObj).forEach(x=>{ const kg = +x.kg; if(okYmd(x.date) && kg>=20 && kg<=400) byDay.set(x.date, {date:x.date, kg:round(kg, 2)}); });
  return [...byDay.values()].sort((a,b)=>a.date<b.date?-1:1).slice(-20000);
}
/* Blood pressure readings from a home cuff: [{id, at (ISO), sys, dia, pulse|null}], several a day allowed. A record
   only: the app shows the numbers and their averages and never says what they mean. */
function normaliseBps(list){
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(x=>isObj(x) && validDate(x.at)).map(x=>({
      id: typeof x.id==='string' && /^[\w.:-]{1,80}$/.test(x.id) ? x.id : uid(), at: new Date(x.at).toISOString(),
      sys: Math.round(+x.sys), dia: Math.round(+x.dia), pulse: +x.pulse >= 25 && +x.pulse <= 250 ? Math.round(+x.pulse) : null}))
    .filter(x=>bpOk(x.sys, x.dia) && !seen.has(x.id) && seen.add(x.id)).sort((a,b)=>a.at<b.at?-1:1).slice(-20000);
}
const bpOk = (s, d) => s >= 60 && s <= 280 && d >= 30 && d <= 180 && s > d;
const weightOn = k => (db.weights||[]).find(x=>x.date===k) || null;
function setWeight(k, kg){ db.weights = normaliseWeights((db.weights||[]).filter(x=>x.date!==k).concat(kg!=null ? [{date:k, kg}] : [])); }
const KG_LB = 2.20462262;
function wUnit(){ const u = db.settings.wUnit; return u==='lb' || u==='st' ? u : 'kg'; }
function stLb(kg){ let st = Math.floor(kg*KG_LB/14), lb = round(kg*KG_LB - st*14, 1); if(lb >= 14){ st++; lb = round(lb-14, 1); } return [st, lb]; }
/* a body weight, e.g. "88.2 kg", "194.5 lb", "13 st 12.5 lb" */
function fmtW(kg){
  if(kg==null || !isFinite(kg)) return '—';
  const u = wUnit();
  if(u==='lb') return __`${round(kg*KG_LB, 1)} lb`;
  if(u==='st'){ const [st, lb] = stLb(kg); return __`${st} st ${lb} lb`; }
  return __`${round(kg, 1)} kg`;
}
/* a change in weight (no sign), in kg or lb */
function fmtWd(kg){ return wUnit()==='kg' ? __`${round(Math.abs(kg), 1)} kg` : __`${round(Math.abs(kg)*KG_LB, 1)} lb`; }
/* weight input in the chosen unit (stones get two boxes) */
function wFieldHtml(id, label, kg){
  const u = wUnit(), v = kg>0 ? kg : null;
  if(u==='st'){ const [st, lb] = v ? stLb(v) : ['', ''];
    return `<div class="field"><span class="field-label" id="${id}L">${escV(label)}</span><div class="row2" role="group" aria-labelledby="${id}L" style="gap:8px">
      <div class="w-unit"><input id="${id}St" type="number" inputmode="numeric" min="3" max="63" step="1" value="${esc(st)}" aria-label="${__`Stones`}"><span>${__`st`}</span></div>
      <div class="w-unit"><input id="${id}Lb" type="number" inputmode="decimal" min="0" max="13.9" step="0.1" value="${esc(lb)}" aria-label="${__`Pounds`}"><span>${__`lb`}</span></div></div></div>`; }
  return `<div class="field"><label for="${id}">${escV(label)}</label><div class="w-unit"><input id="${id}" type="number" inputmode="decimal" min="${u==='lb'?44:20}" max="${u==='lb'?880:400}" step="0.1" value="${v ? esc(u==='lb' ? round(v*KG_LB, 1) : round(v, 1)) : ''}"><span>${u}</span></div></div>`;
}
/* reads it back: kg, null when empty, NaN when not a sensible weight */
function readW(id){
  if(wUnit()==='st'){
    const a = $('#'+id+'St'), b = $('#'+id+'Lb'); if(!a) return null;
    if(!a.value.trim() && !b.value.trim()) return null;
    const st = num(a.value || '0'), lb = num(b.value || '0');
    const kg = (st*14 + lb)/KG_LB;
    return st>=0 && lb>=0 && lb<14 && kg>=20 && kg<=400 ? kg : NaN;
  }
  const el = $('#'+id); if(!el || !el.value.trim()) return null;
  const v = num(el.value), kg = wUnit()==='lb' ? v/KG_LB : v;
  return kg>=20 && kg<=400 ? kg : NaN;
}
function wFieldDisable(id, off){ document.querySelectorAll(`#${id}, #${id}St, #${id}Lb`).forEach(el=>{ el.disabled = off; }); }
function wFieldSet(id, kg){
  if(wUnit()==='st'){ const [st, lb] = stLb(kg); if($('#'+id+'St')){ $('#'+id+'St').value = st; $('#'+id+'Lb').value = lb; } }
  else if($('#'+id)) $('#'+id).value = wUnit()==='lb' ? round(kg*KG_LB, 1) : round(kg, 1);
}
function checkinAvg(x){ const v = CHECK_FIELDS.map(([k])=>x[k]).filter(n=>n!=null); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; }
function checkinText(x){
  if(!x) return '';
  const parts = CHECK_FIELDS.filter(([k])=>x[k]!=null).map(([k,l])=>`${k==='sleepQ'?__('Sleep'):l} ${x[k]}`);
  if(x.site && x.site.issues.length) parts.push(__`site: ${x.site.issues.map(siteIssueLabel).join(', ').toLowerCase()}`);
  return parts.join(' · ') || __('No scores');
}
/* the injection a site reaction most likely belongs to: the latest one in the 3 days before the check-in day */
function recentSiteLog(dayK){
  const end = addDays(parseYmd(dayK), 1), start = addDays(parseYmd(dayK), -3);
  return db.logs.filter(l=>!l.skipped && l.site && new Date(l.date) >= start && new Date(l.date) < end)
    .sort((a,b)=>new Date(b.date)-new Date(a.date))[0] || null;
}
function checkinCardHtml(){
  if(db.settings.checkin === false || !db.compounds.some(inProtocol)) return '';
  const k = ymd(new Date()), x = checkinOn(k);
  const wt = weightOn(k);
  if(x) return `<div class="card checkin-done tap-row" data-action="checkin-open" data-day="${esc(k)}" aria-label="${__`Edit today's check-in`}">
      <span class="alert-code" style="color:var(--muted)">${__`CHECKED IN`}</span><span class="small">${escV([wt ? fmtW(wt.kg) : '', checkinText(x)].filter(Boolean).join(' · '))}</span></div>`;
  if(db.settings.checkinSkip === k) return '';
  return `<div class="card checkin-card"><div><div class="list-title">${__`How are you today?`}</div><div class="list-sub">${wt ? __`Weight ${escV(fmtW(wt.kg))} logged. Add energy, mood, libido, sleep and any site reaction.` : __('Weight, energy, mood, libido, sleep and any site reaction. About 10 seconds.')}</div></div>
    <div class="foot-btns"><button class="btn btn-outline" data-action="checkin-skip">${__`Not today`}</button><button class="btn" data-action="checkin-open" data-day="${esc(k)}">${__`Check in`}</button></div></div>`;
}
function openCheckinSheet(dayK){
  const k = okYmd(dayK) ? dayK : ymd(new Date());
  if(k > ymd(new Date())) return toast(__('You can only check in for today or earlier.'));
  const ex = checkinOn(k), sl = recentSiteLog(k);
  const siteIssues = new Set(ex && ex.site ? ex.site.issues : []);
  const scale = [1,2,3,4,5].map(n=>[String(n), String(n)]);
  openSheet(`<h2>${__`Check-in`}</h2>
    <p class="muted" style="margin-top:-6px">${escV(fmtDate(parseYmd(k)))}</p>
    ${wFieldHtml('ciW', __('Weight (optional)'), (weightOn(k)||{}).kg)}
    ${CHECK_FIELDS.map(([f,l])=>`<div class="field ci-field"><span class="field-label" id="cil_${f}">${escV(l)}</span>${segHtml('ci_'+f, scale, ex && ex[f]!=null ? String(ex[f]) : null).replace('role="group"', `role="group" aria-labelledby="cil_${f}"`)}<div class="ci-ends" aria-hidden="true"><span>${__`Low`}</span><span>${__`High`}</span></div></div>`).join('')}
    ${sl ? `<div class="field"><span class="field-label">${__`Injection site · ${escV(sl.site)}, ${escV(fmtShort(sl.date))}`}</span>
      <div class="opt-grid" id="ciSite" role="group">${SITE_ISSUES.map(([v,l])=>`<button type="button" class="opt ${siteIssues.has(v)?'active':''}" aria-pressed="${siteIssues.has(v)}" data-v="${esc(v)}">${escV(l)}</button>`).join('')}</div>
      <div class="hint">${__`Leave these off if the site is fine.`}</div></div>` : ''}
    <div class="field"><label for="ciNote">${__`Note (optional)`}</label><textarea id="ciNote" maxlength="500" rows="2">${escV(ex ? ex.note : '')}</textarea></div>
    <button class="btn btn-block" id="ciSave">${__`Save`}</button><div class="form-err" id="ciErr" role="alert"></div>
    ${ex ? `<button class="btn btn-danger btn-block" style="margin-top:10px" id="ciDel">${__`Delete this check-in`}</button>` : ''}`);
  const vals = {};
  CHECK_FIELDS.forEach(([f])=>{
    vals[f] = ex && ex[f]!=null ? ex[f] : null;
    // tapping the chosen number again clears it
    document.getElementById('ci_'+f).addEventListener('click', e=>{
      const b = e.target.closest('.opt'); if(!b) return;
      const v = +b.dataset.v, on = vals[f] !== v;
      vals[f] = on ? v : null;
      document.querySelectorAll(`#ci_${f} .opt`).forEach(o=>{ const a = on && o===b; o.classList.toggle('active', a); o.setAttribute('aria-pressed', String(a)); });
    });
  });
  if(sl) $('#ciSite').addEventListener('click', e=>{
    const b = e.target.closest('.opt'); if(!b) return;
    const on = !siteIssues.has(b.dataset.v); on ? siteIssues.add(b.dataset.v) : siteIssues.delete(b.dataset.v);
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
  });
  $('#ciSave').addEventListener('click', ()=>{
    const note = $('#ciNote').value.trim().slice(0, 500), kg = readW('ciW'), hadW = !!weightOn(k);
    if(Number.isNaN(kg)) return $('#ciErr').textContent = __('That weight doesn\u2019t look right. Check the number and unit.');
    const scores = !(CHECK_FIELDS.every(([f])=>vals[f]==null) && !siteIssues.size && !note);
    if(!scores && kg==null && !hadW && !ex) return $('#ciErr').textContent = __('Enter your weight or pick at least one score, or close this.');
    setWeight(k, kg);
    if(scores){
      const o = {date:k, ...vals, site: sl && siteIssues.size ? {logId: sl.id, issues:[...siteIssues]} : null, note};
      db.checkins = normaliseCheckins((db.checkins||[]).filter(x=>x.date!==k).concat([o]));
    } else db.checkins = (db.checkins||[]).filter(x=>x.date!==k);
    save(); closeSheet(); render(); haptic('success');
    toast(scores ? __('Check-in saved') : kg!=null ? __`Weight saved: ${fmtW(kg)}` : __('Weight removed'));
  });
  if(ex) $('#ciDel').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to delete'), ()=>{
    db.checkins = (db.checkins||[]).filter(x=>x.date!==k); save(); closeSheet(); render(); toast(__('Check-in deleted'));
  }));
}
/* the overlay on the levels chart: one score (or the average of all four) per day */
const FEEL_OPTS = [['avg',__('Avg')],['energy',__('Energy')],['mood',__('Mood')],['libido',__('Libido')],['sleepQ',__('Sleep')]];
function feelValue(x, k){ return k==='avg' ? checkinAvg(x) : x[k]; }
function feelChipsHtml(){
  if(!(db.checkins||[]).length) return '';
  const cur = ui.feel || 'avg';
  return `<div class="feel-row"><span class="small muted">${__`How you felt:`}</span><div class="chips" style="margin:0">${[['off',__('Off')], ...FEEL_OPTS].map(([k,l])=>`<button class="chip ${cur===k?'active':''}" data-action="feel-pick" data-k="${esc(k)}" aria-pressed="${cur===k}">${escV(l)}</button>`).join('')}</div></div>`;
}
function drawFeelOverlay(cv, st, col){
  const k = ui.feel || 'avg'; if(k==='off' || !st) return [];
  const {S, x, pad, W, H} = st;
  const g = cv.getContext('2d');
  const top = pad.t + 4, bot = H - pad.b - 4, yF = v => bot - (v-1)/4*(bot-top);
  const pts = (db.checkins||[]).map(c=>{ const v = feelValue(c, k); if(v==null) return null; const d = parseYmd(c.date); d.setHours(12); return {t:+d, v, c}; })
    .filter(p=>p && p.t >= S.start && p.t <= Math.min(S.end, S.now + 864e5));
  if(!pts.length) return [];
  const ink = col('--signal');
  g.save();
  g.strokeStyle = ink; g.globalAlpha = 0.55; g.lineWidth = 1.2; g.setLineDash([1,3]);
  g.beginPath(); pts.forEach((p,i)=> i ? g.lineTo(x(p.t), yF(p.v)) : g.moveTo(x(p.t), yF(p.v))); g.stroke();
  g.setLineDash([]); g.globalAlpha = 1; g.fillStyle = ink;
  pts.forEach(p=>{ g.beginPath(); g.arc(x(p.t), yF(p.v), 2.6, 0, Math.PI*2); g.fill(); });
  // right-hand scale: 1 to 5
  const MONO = getComputedStyle(document.documentElement).getPropertyValue('--mono') || 'monospace';
  g.font = `9px ${MONO}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = ink;
  g.fillText('5', W - 1, yF(5)); g.fillText('1', W - 1, yF(1));
  g.restore();
  return pts.map(p=>({...p, px:x(p.t), py:yF(p.v)}));
}
/* no half-life yet: a small chart of the daily average for the last 4 weeks */
function feelSvg(){
  const today = dayStart(new Date()), start = addDays(today, -27);
  const pts = (db.checkins||[]).filter(c=>c.date >= ymd(start)).map(c=>({d:diffDays(parseYmd(c.date), start), v:checkinAvg(c)})).filter(p=>p.v!=null);
  if(pts.length < 2) return '';
  const W = 320, H = 90, px = d => 8 + d/27*(W-16), py = v => H - 10 - (v-1)/4*(H-20);
  return `<svg class="feel-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${__`Your check-in average over the last 4 weeks`}">
    <line x1="8" x2="${W-8}" y1="${py(3)}" y2="${py(3)}" class="feel-mid"/>
    <polyline points="${pts.map(p=>`${round(px(p.d),1)},${round(py(p.v),1)}`).join(' ')}" class="feel-line"/>
    ${pts.map(p=>`<circle cx="${round(px(p.d),1)}" cy="${round(py(p.v),1)}" r="2.6" class="feel-dot"/>`).join('')}
  </svg><div class="small muted" style="display:flex; justify-content:space-between"><span>${escV(fmtShort(start))}</span><span>${__`average of your scores, 1 to 5`}</span><span>${__`Today`}</span></div>`;
}

/* Protocol > History > Weight: the weigh-ins from the check-in as a line, with a tick under the line for each dose
   logged (all compounds, or the one picked in the History filter), so a change in weight can be seen next to the
   doses around it. Over 4 weeks, 12 weeks or a year. It's a record: no goal, no verdict on the change. */
const W_RANGES = [[28, __('4 weeks')], [84, __('12 weeks')], [365, __('1 year')]];
function weightViewHtml(){
  const days = W_RANGES.some(([d])=>d===ui.hwRange) ? ui.hwRange : 84;
  const today = dayStart(new Date()), start = addDays(today, -(days-1)), sk = ymd(start);
  const ws = (db.weights||[]).filter(w=>w.date >= sk);
  const comp = ui.histFilter && ui.histFilter!=='all' && ui.histFilter!=='removed' ? db.compounds.find(c=>c.id===ui.histFilter) : null;
  const doses = db.logs.filter(l=>!l.skipped && new Date(l.date) >= start && (!comp || l.compoundId===comp.id));
  const chips = `<div class="chips" role="group" aria-label="${__`Period`}">${W_RANGES.map(([d,l])=>`<button class="chip ${d===days?'active':''}" data-action="w-range" data-d="${d}" aria-pressed="${d===days}">${escV(l)}</button>`).join('')}</div>`;
  const addBtn = `<button class="btn btn-outline btn-block" data-action="checkin-open" data-day="${esc(ymd(today))}" style="margin-top:12px">${weightOn(ymd(today)) ? __('Change today\u2019s weight') : __('Log today\u2019s weight')}</button>`;
  if(ws.length < 2) return chips + `<div class="card"><div class="empty">${__`Log your weight in the daily check-in on two or more days and it shows here as a line, with your doses marked under it.`}</div>${addBtn}</div>`;
  const kgs = ws.map(w=>w.kg), lo0 = Math.min(...kgs), hi0 = Math.max(...kgs), padK = Math.max(0.5, (hi0-lo0)*0.15), lo = lo0-padK, hi = hi0+padK;
  const W = 320, H = 150, L = 8, R = 8, T = 10, B = 26, span = days-1;
  const px = d => L + diffDays(d, start)/span*(W-L-R), py = kg => T + (hi-kg)/(hi-lo)*(H-T-B);
  const pts = ws.map(w=>[round(px(parseYmd(w.date)),1), round(py(w.kg),1)]);
  const ticks = [...new Set(doses.map(l=>round(px(dayStart(new Date(l.date))),1)))];
  const first = ws[0], last = ws[ws.length-1], diff = last.kg - first.kg;
  const change = Math.abs(diff) < 0.05 ? __`No change since ${fmtShort(parseYmd(first.date))}` : diff < 0 ? __`Down ${fmtWd(diff)} since ${fmtShort(parseYmd(first.date))}` : __`Up ${fmtWd(diff)} since ${fmtShort(parseYmd(first.date))}`;
  const svg = `<svg class="w-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(__`Your weight over ${W_RANGES.find(([d])=>d===days)[1]}: from ${fmtW(first.kg)} to ${fmtW(last.kg)}, with ${doses.length} doses marked`)}">
    <line x1="${L}" x2="${W-R}" y1="${H-B+6}" y2="${H-B+6}" class="w-axis"/>
    ${ticks.map(x=>`<line x1="${x}" x2="${x}" y1="${H-B+2}" y2="${H-B+10}" class="w-dose"/>`).join('')}
    <polyline points="${pts.map(p=>p.join(',')).join(' ')}" class="w-line"/>
    ${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.4" class="w-dot"/>`).join('')}
  </svg>`;
  const recent = ws.slice(-5).reverse().map(w=>`<div class="kv"><span>${escV(fmtDate(parseYmd(w.date)))}</span><span class="mono">${escV(fmtW(w.kg))}</span></div>`).join('');
  return chips + `<div class="card">
    <div class="list-title">${escV(fmtW(last.kg))}</div><div class="list-sub">${escV(change)}</div>
    ${svg}
    <div class="small muted w-legend"><span>${escV(fmtShort(start))}</span><span><span class="w-key"></span> ${comp ? __`Doses of ${escV(comp.name)}` : __('doses logged')}</span><span>${__`Today`}</span></div>
    <div style="margin-top:10px">${recent}</div>${addBtn}</div>`;
}

/* ---------- Vial ---------- */
/* sealed vials that go first: soonest expiry, then the order they were added */
function byExpiry(list){ return list.map((x,i)=>[x,i]).sort((a,b)=>(a[0].expiry||'9999') < (b[0].expiry||'9999') ? -1 : (a[0].expiry||'9999') > (b[0].expiry||'9999') ? 1 : a[1]-b[1]).map(p=>p[0]); }
function newVial(id){
  const c = db.compounds.find(c=>c.id===id); if(!c) return;
  const powder = isPowder(c);
  // sealed vials in Stock: opening one takes it off the count (and brings its strength, price, expiry and batch)
  const all = byExpiry(stockLines(c).filter(x=>x.count>0));
  const avail = all.filter(x=>notExpired(x.expiry)).concat(all.filter(x=>!notExpired(x.expiry)));   // expired ones last, never picked for you
  const same = x => powder ? Math.abs(x.powderMg - (+c.powderMg||0)) < 1e-9 : Math.abs(x.strength - c.strength) < 1e-9 && (!c.vial || Math.abs(x.sizeMl - c.vial.sizeMl) < 1e-9);
  const fresh = avail.filter(x=>notExpired(x.expiry));
  const pick0 = fresh.find(same) || fresh[0] || null;
  const size0 = pick0 && !powder ? pick0.sizeMl : (c.vial ? c.vial.sizeMl : '');
  const optLabel = x => __`${lineLabel(c,x)}${x.expiry ? ` · ${notExpired(x.expiry) ? __('exp') : __('EXPIRED')} ${fmtShortY(parseYmd(x.expiry))}` : ''} (${x.count} sealed)`;
  const cw = contW(c), oral = isOral(c);
  openSheet(`<h2>${__`Start a new ${cw}`}</h2>
    <p class="muted" style="margin-top:-6px">${escV(c.name)}</p>
    ${avail.length ? `<div class="field"><span class="field-label">${__`Which ${cw}`}</span>${segHtml('vFrom', avail.map(x=>[x.id, esc(optLabel(x))]).concat([['none',__('Not from Stock')]]), pick0 ? pick0.id : 'none')}</div>` : ''}
    <div class="field" ${powder?'hidden':''}><label for="vSize">${oral ? __`${cap1(pieceW(c,2))} in the ${cw}` : __('Vial size (mL)')}</label><input id="vSize" type="number" inputmode="decimal" min="0" step="any" value="${esc(size0)}"></div>
    ${powder?`<div class="row2"><div class="field"><label for="vPowder">${__`Powder (${sU(c)})`}</label><input id="vPowder" type="number" inputmode="decimal" step="any" value="${esc(pick0 ? pick0.powderMg : (c.powderMg||''))}"></div><div class="field"><label for="vWater">${__`Water added (mL)`}</label><input id="vWater" type="number" inputmode="decimal" step="any" value="${esc(c.waterMl||'')}"></div></div>`:''}
    ${labTested(c) ? `<div class="field" id="vTestF"><span class="field-label">${__`Is this ${cw} from the lab-tested batch${c.vial.batch ? ` (${escV(c.vial.batch)})` : ''}?`}</span>${segHtml('vTest', [['same', __`Yes: ${escV(labAmountText(c, powder ? c.powderMg : c.strength))}`], ['other', __`No: label ${escV(labAmountText(c, c.vial.tested.label))}`]], null)}<div class="hint">${__`This sets the strength your doses are worked out from, so check the batch number on the ${cw}.`}</div></div>` : ''}
    <div class="calc" id="vNote" hidden></div>
    <button class="btn btn-block" id="vSave">${__`Start new ${cw}`}</button><div class="form-err" id="vErr" role="alert"></div>`);
  let pick = pick0, testAns = null;
  const prevTest = labTested(c), prevBatch = c.vial ? c.vial.batch : null;
  const testQ = ()=>{ const f = $('#vTestF'); if(f) f.hidden = !!pick; };      // a vial from Stock brings its own strength
  const note = ()=>{
    testQ();
    const el = $('#vNote'), bits = [];
    if(pick && pick.tested) bits.push(__`This batch is lab-tested: ${labAmountText(c, powder ? pick.powderMg : pick.strength)} (label ${labAmountText(c, pick.tested.label)}).`);
    if(pick && !powder && Math.abs(pick.strength - c.strength) > 1e-9) bits.push(oral ? __`Strength changes from ${fmtAmt(c.strength, c.unit)} to ${fmtAmt(pick.strength, c.unit)} per ${pieceW(c,1)}. Doses you log from now on use the new strength.` : __`Strength changes from ${round(c.strength,3)} to ${round(pick.strength,3)} ${sU(c)}/mL. Doses you log from now on use the new strength.`);
    if(pick && pick.expiry && pick.expiry < ymd(new Date())) bits.push(__`This ${cw} ${expText(pick.expiry)}.`);
    el.hidden = !bits.length; el.textContent = bits.join(' ');
  };
  if(prevTest) bindSeg('vTest', v=>{
    testAns = v;
    if(powder) $('#vPowder').value = v==='same' ? c.powderMg : prevTest.label;
  });
  if(avail.length) bindSeg('vFrom', v=>{
    pick = avail.find(x=>x.id===v) || null;
    if(pick && !powder) $('#vSize').value = pick.sizeMl;
    if(pick && powder) $('#vPowder').value = pick.powderMg;
    note();
  });
  note();
  $('#vSave').addEventListener('click', ()=>{
    let size = num($('#vSize').value);
    if(prevTest && !pick && !testAns) return $('#vErr').textContent = __`Say whether this ${cw} is from the lab-tested batch.`;
    if(powder){
      const p = num($('#vPowder').value), w = num($('#vWater').value);
      if(!(p>0 && w>0)) return $('#vErr').textContent = __('Enter the powder amount and water added.');
      c.powderMg = p; c.waterMl = w; c.strength = round(p/w, 6); size = w;
    }
    if(!(size>0)) return $('#vErr').textContent = oral ? __`Enter how many ${pieceW(c,2)} are in the ${cw}.` : __('Enter the vial size in mL.');
    if(pick && !powder) c.strength = round(pick.strength, 6);
    // not from Stock, after a lab-tested vial: the same batch keeps the tested strength, another goes back to the label
    if(!pick && prevTest && testAns==='other' && !powder) c.strength = round(prevTest.label, 6);
    if(pick){ pick.count = Math.max(0, pick.count - 1); pruneStock(c); }
    c.vial = {sizeMl:size, remainingMl:size, openedAt:new Date().toISOString()};
    if(pick){ if(pick.price>0) c.vial.price = pick.price; if(pick.expiry) c.vial.expiry = pick.expiry; if(pick.batch) c.vial.batch = pick.batch; if(pick.tested) c.vial.tested = {...pick.tested}; }
    else if(prevTest && testAns==='same'){ c.vial.tested = {...prevTest}; if(prevBatch) c.vial.batch = prevBatch; }
    save(); closeSheet(); render(); haptic();
    toast(pick ? __`New ${cw} started · ${sealedCount(c)} sealed left` : __`New ${cw} started`);
  });
}

/* ---------- Stock tab ---------- */
function renderStock(){
  if(!db.compounds.length) return `<div class="card"><div class="empty">${__`Nothing in stock yet. Add something you have on hand, even if you're not taking it yet.`}<br><br><button class="btn" data-action="stock-new">${__`Add to stock`}</button></div></div>`;
  const byUse = (a,b)=>(inProtocol(a)?0:1) - (inProtocol(b)?0:1);
  const on = db.compounds.filter(c=>c.vial || stockTracked(c)).sort(byUse), off = db.compounds.filter(c=>!(c.vial || stockTracked(c))).sort(byUse);
  let html = '';
  // spending across everything with a price
  const costs = on.map(costInfo).filter(Boolean);
  if(costs.length){
    const month = costs.reduce((t,x)=>t+x.month, 0), value = costs.reduce((t,x)=>t+x.value, 0);
    html += `<div class="card stock-sum"><div class="kv"><span>${__`Spending`}</span><span>${__`about ${fmtMoney(month)} a month`}</span></div>
      <div class="kv"><span>${__`Stock worth`}</span><span>${fmtMoney(value)}</span></div>
      ${costs.length < on.length ? `<div class="hint" style="margin-top:6px">${__`Only compounds with a price are counted. Add a price to sealed vials or bottles to include the rest.`}</div>` : ''}</div>`;
  }
  html += on.map(stockCard).join('');
  if(off.length){
    html += `<div class="section-label">${on.length ? __('Not counted yet') : __('Your compounds')}</div><div class="card" style="padding-top:2px; padding-bottom:2px">` + off.map(c=>`<div class="list-item">
      <div class="list-main tap-row stock-title" data-action="stock-detail" data-id="${esc(c.id)}" aria-label="${escV(__`Edit ${c.name} stock`)}"><div class="list-title">${escV(c.name)}&nbsp;<span class="stock-chev" aria-hidden="true">›</span></div><div class="list-sub">${escV(strengthLabel(c))}${inProtocol(c) ? '' : __(' · not in use')}</div></div>
      <button class="btn btn-outline" data-action="stock-add" data-id="${esc(c.id)}">${__`Add ${contW(c)}s`}</button></div>`).join('') + `</div>`;
  }
  html += suppliesHtml();
  html += `<p class="small muted" style="text-align:center; margin:18px 8px 4px">${__`Logged doses come off the open vial or bottle. Starting a new one takes it off the sealed count (soonest expiry first).`}</p>`;
  return html;
}
function stockCard(c){
  const st = stockInfo(c), oh = onHand(c), lines = stockLines(c), tracked = lines.length > 0;
  const tag = !inProtocol(c) ? ('<span class="tag tag-muted">'+__('Not in use')+'</span>') : !tracked ? '' : oh.sealed ? '' : st && st.rem > 0 ? `<span class="tag tag-due">${__`Last ${contW(c)}`}</span>` : ('<span class="tag tag-late">'+__('None left')+'</span>');
  const r = stockRunway(c), rt = runwayText(c, r);
  const short = r && r.short && diffDays(r.short, new Date()) <= 14;
  const soon = ymd(addDays(new Date(), 30)), today = ymd(new Date());
  const expBit = k => k ? ` · <span class="${k <= soon ? 'exp-warn' : ''}">${k < today ? __('expired') : __('exp')} ${escV(fmtShortY(parseYmd(k)))}</span>` : '';
  // a summary: tapping the name opens the screen where everything is edited
  let h = `<div class="card stock-card"><div class="card-head"><div class="grow tap-row stock-title" data-action="stock-detail" data-id="${esc(c.id)}" aria-label="${escV(__`Edit ${c.name} stock`)}"><div class="dose-name">${escV(c.name)}&nbsp;<span class="stock-chev" aria-hidden="true">›</span></div><div class="small muted">${escV(strengthLabel(c))}${labTested(c) ? `<br><span class="lab-tag">${escV(testedText(c))}</span>` : ''}</div></div>${tag}</div>`;
  h += `<div class="kv"><span>${__`Open ${contW(c)}`}</span><span>${st ? `${__n(round(st.rem,2))} / ${__n(round(c.vial.sizeMl,2))} ${escV(volUnit(c,2))} · ${fmtStock(oh.openMg, c.unit)}${expBit(c.vial.expiry)}` : __('None')}</span></div>`;
  lines.forEach(x=>{
    const extra = `${x.price>0 ? ` · ${fmtMoney(x.price)}` : ''}${expBit(x.expiry)}${x.batch ? __` · batch ${escV(x.batch)}` : ''}`;
    h += `<div class="kv kv-wrap"><span>${__`Sealed · ${escV(lineLabel(c, x))}${x.tested ? (' <span class="lab-tag">'+__('lab-tested')+'</span>') : ''}`}<br><span class="small muted">${__`${fmtStock(sealedMg(c, x), c.unit)} each${extra}`}</span></span><span style="white-space:nowrap">${x.count ? `× ${x.count}` : __('used up')}</span></div>`;
  });
  h += `<div class="kv"><span>${__`On hand`}</span><span>${fmtStock(oh.totalMg, c.unit)}${oh.sealed ? __` · ${oh.sealed} sealed` : ''}${oh.expired ? ` · <span class="exp-warn">${__`${oh.expired} expired not counted`}</span>` : ''}</span></div>`;
  if(rt) h += `<div class="kv ${short?'low':''}"><span>${__`Lasts`}</span><span>${escV(rt)}</span></div>`;
  const ro = reorderInfo(c);
  if(ro){
    const txt = ro.ordered ? __`ordered ${fmtShort(parseYmd(ro.ordered))}` : ro.due ? __('now') : __`by ${fmtShortY(ro.by)}`;
    h += `<div class="kv ${ro.due && !ro.ordered ? 'low' : ''}"><span>${__`Reorder`}</span><span>${escV(txt)}</span></div>`;
  }
  const cost = costInfo(c);
  if(cost && cost.week > 0) h += `<div class="kv"><span>${__`Cost`}</span><span>${__`${fmtMoney(cost.week)} a week · ${fmtMoney(cost.month)} a month`}</span></div>`;
  h += `<div class="stock-btns"><button class="btn btn-outline" data-action="stock-add" data-id="${esc(c.id)}">${__`Add ${contW(c)}s`}</button>${inProtocol(c) ? `<button class="btn btn-outline" data-action="vial-new" data-id="${esc(c.id)}" aria-label="${escV(__`Start a new ${contW(c)} of ${c.name}`)}">${__`New ${contW(c)}`}</button>` : `<button class="btn btn-outline" data-action="stock-use" data-id="${esc(c.id)}">${__`Start using`}</button>`}${c.vial && c.vial.sizeMl > 0 ? `<button class="btn btn-outline" data-action="lab-test" data-id="${esc(c.id)}" aria-label="${escV(__`Lab test result for ${c.name}`)}">${__`Lab test`}</button>` : ''}${hasBatches(c) ? `<button class="btn btn-outline" data-action="stock-batches" data-id="${esc(c.id)}" aria-label="${escV(__`Batches of ${c.name}`)}">${__`Batches`}</button>` : ''}</div></div>`;
  return h;
}
/* ---------- Batches: each vial batch you've used, with what happened while it was in use ----------
   Built from the batch saved on each dose (the open vial's batch when it was logged), plus batches still sealed in
   Stock. For each: when it was in use, how many doses, site reactions noted, how you felt in the check-ins and any
   blood tests taken while it was in use. A record side by side, never a verdict on the batch. */
function batchesFor(c){
  const by = {}, reacts = reactionsByLog();
  db.logs.filter(l=>l.compoundId===c.id && !l.skipped && l.batch).forEach(l=>{
    const b = by[l.batch] = by[l.batch] || {batch:l.batch, logs:[]}; b.logs.push(l);
  });
  const out = Object.values(by).map(b=>{
    b.logs.sort((x,y)=>new Date(x.date)-new Date(y.date));
    const first = new Date(b.logs[0].date), last = new Date(b.logs[b.logs.length-1].date);
    const inj = b.logs.filter(l=>l.site), reacted = inj.filter(l=>reacts.has(l.id));
    const fromK = ymd(first), toK = ymd(addDays(last, 3));
    const cks = (db.checkins||[]).filter(x=>x.date >= fromK && x.date <= toK).map(checkinAvg).filter(v=>v!=null);
    const labs = labTests().filter(t=>t.date >= fromK && t.date <= ymd(addDays(last, 7)));
    return {batch:b.batch, first, last, doses:b.logs.length, inj:inj.length, reacted:reacted.length, issues:[...new Set(reacted.flatMap(l=>reacts.get(l.id).issues))],
      feel: cks.length ? cks.reduce((a,v)=>a+v, 0)/cks.length : null, feelN: cks.length, labs, open: !!(c.vial && c.vial.batch===b.batch)};
  }).sort((a,b)=>b.last-a.last);
  const seen = new Set(out.map(b=>b.batch));
  const waiting = [];
  if(c.vial && c.vial.sizeMl > 0 && c.vial.batch && !seen.has(c.vial.batch)){ waiting.push({batch:c.vial.batch, open:true}); seen.add(c.vial.batch); }
  stockLines(c).forEach(x=>{ if(x.batch && x.count > 0 && !seen.has(x.batch)){ waiting.push({batch:x.batch, sealed:x.count, expiry:x.expiry}); seen.add(x.batch); } });
  return {used:out, waiting};
}
const hasBatches = c => !!(c && ((c.vial && c.vial.batch) || stockLines(c).some(x=>x.batch) || db.logs.some(l=>l.compoundId===c.id && l.batch)));
function openBatchSheet(cid){
  const c = db.compounds.find(x=>x.id===cid); if(!c) return;
  const {used, waiting} = batchesFor(c), cw = contW(c), oral = isOral(c);
  const card = b => `<div class="card batch-card"><div class="card-head"><div class="grow"><div class="list-title">${__`Batch ${escV(b.batch)}`}</div>
      <div class="list-sub">${escV(fmtShortY(b.first))}${ymd(b.first)!==ymd(b.last) ? __` to ${escV(fmtShortY(b.last))}` : ''} · ${b.doses} ${__p(b.doses,'dose','doses')}</div></div>${b.open ? `<span class="tag tag-ok">${__`Open now`}</span>` : ''}</div>
    ${oral ? '' : `<div class="kv"><span>${__`Site reactions`}</span><span>${b.inj ? __`${b.reacted} of ${b.inj} injections${b.issues.length ? ` · ${escV(b.issues.map(siteIssueLabel).join(', ').toLowerCase())}` : ''}` : __('No sites logged')}</span></div>`}
    <div class="kv"><span>${__`How you felt`}</span><span>${b.feel!=null ? __`${round(b.feel, 1)} / 5 average · ${b.feelN} ${__p(b.feelN,'check-in','check-ins')}` : __('No check-ins')}</span></div>
    ${b.labs.length ? `<div class="kv kv-wrap"><span>${__`Blood tests`}</span><span>${b.labs.map(t=>`${esc(fmtShortY(t.at))}${t.key ? ` · ${escV(t.key.marker)} ${esc(labValueText(t.key))} ${escV(t.key.unit||'')}`.trimEnd() : ''}`).join('<br>')}</span></div>` : ''}</div>`;
  openSheet(`<h2>${__`${escV(c.name)} batches`}</h2>
    <p class="muted" style="margin-top:-6px">${__`Each batch you've used, with what you logged while it was in use.`}</p>
    ${used.length ? used.map(card).join('') : `<div class="card"><p class="small muted" style="margin:0">${__`No doses logged from a known batch yet. Add the batch or lot number to the open ${cw} in Stock, and each dose you log from then on is linked to it.`}</p></div>`}
    ${waiting.length ? `<div class="section-label">${__`Not used yet`}</div><div class="card">${waiting.map(w=>`<div class="kv"><span>${__`Batch ${escV(w.batch)}`}</span><span>${w.open ? __`open ${cw}, no doses yet` : __`${w.sealed} sealed${w.expiry ? __` · exp ${escV(fmtShortY(parseYmd(w.expiry)))}` : ''}`}</span></div>`).join('')}</div>` : ''}
    <p class="small muted">${__`Side by side, not a verdict: reactions and how you feel change for lots of reasons. If you suspect a batch, keep its vial and tell your doctor or pharmacist.`}</p>`);
}
/* One screen for everything in a compound's stock: its name and strength, the open vial or bottle, and every
   kind of sealed vial (count, size, strength, price, expiry, batch). Nothing changes until Save. */
function openStockDetail(cid){
  const c = db.compounds.find(x=>x.id===cid); if(!c) return;
  const cw = contW(c), oral = isOral(c), powder = isPowder(c), v = c.vial || {};
  const cur = esc(String(db.settings.currency||'$').slice(0,4)), many = oral ? pieceW(c, 2) : 'mL';
  const strIn = x => x ? round(oral ? fromMg(x, c.unit) : x, 4) : '';
  const lineHtml = (x, i) => `<div class="sd-line" data-line="${esc(x.id || '')}" data-i="${i}">
    <div class="sd-line-head"><b>${x.id ? __`Sealed · ${escV(lineLabel(c, x))}${x.tested ? __(' · lab-tested') : ''}` : __`New sealed ${cw}s`}</b><button type="button" class="chip-btn chip-danger sd-remove">${__`Remove`}</button></div>
    <div class="sd-removed small" hidden>${__`Will be removed when you save.`} <button type="button" class="chip-btn sd-undo">${__`Keep`}</button></div>
    <div class="sd-fields">
      <div class="row2">
        <div class="field"><label>${__`How many`}</label><input class="sd-count" type="number" inputmode="numeric" min="0" max="999" step="1" value="${esc(x.count ?? 1)}"></div>
        ${powder ? `<div class="field"><label>${__`Powder per vial (${sU(c)})`}</label><input class="sd-powder" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.powderMg || c.powderMg || '')}"></div>`
          : `<div class="field"><label>${oral ? __`${cap1(many)} per ${cw}` : __('Vial size (mL)')}</label><input class="sd-size" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.sizeMl || '')}"></div>`}
      </div>
      ${powder ? '' : `<div class="field"><label>${oral ? __`Each ${pieceW(c,1)} (${escV(uL(c.unit))})` : __`Strength (${sU(c)}/mL)`}</label><input class="sd-str" type="number" inputmode="decimal" min="0" step="any" value="${esc(strIn(x.strength || c.strength))}"></div>`}
      <div class="row2">
        <div class="field"><label>${__`Price per ${cw} (${cur})`}</label><input class="sd-price" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.price || '')}"></div>
        <div class="field"><label>${__`Expiry date`}</label><input class="sd-exp" type="date" value="${esc(x.expiry || '')}"></div>
      </div>
      <div class="field"><label>${__`Batch or lot number`}</label><input class="sd-batch" maxlength="40" autocomplete="off" value="${esc(x.batch || '')}"></div>
    </div></div>`;
  openSheet(`<h2>${escV(c.name)}</h2>
    <p class="muted" style="margin-top:-6px">${inProtocol(c) ? __('Stock') : __('Stock · not in use')}</p>
    <div class="section-label">${__`Compound`}</div>
    <div class="field"><label for="sdName">${__`Name`}</label><input id="sdName" autocomplete="off" value="${nameShown(c.name)}"></div>
    ${powder ? `<div class="calc" style="margin-bottom:12px">${__`${escV(strengthLabel(c))} (${escV(c.powderMg||'')} ${sU(c)} in ${escV(c.waterMl||'')} mL of water)`}</div>`
      : `<div class="field"><label for="sdStr">${oral ? __`Each ${pieceW(c,1)} contains (${escV(uL(c.unit))})` : __`Strength (${sU(c)}/mL)`}</label><input id="sdStr" type="number" inputmode="decimal" min="0" step="any" value="${esc(strIn(c.strength))}">${labTested(c) ? `<div class="hint lab-tag">${escV(testedText(c))}</div>` : ''}<div class="hint" id="sdStrNote" hidden>${__`Doses you log from now on use the new strength${inProtocol(c) && c.dosePerInj ? __`, so each dose is a different ${oral ? __`number of ${pieceW(c,2)}` : __('volume')}` : ''}.`}</div></div>`}
    ${powder && labTested(c) ? `<div class="hint lab-tag" style="margin:-6px 0 12px">${escV(testedText(c))}</div>` : ''}
    ${v.sizeMl > 0 ? `<button type="button" class="btn btn-outline btn-block" data-action="lab-test" data-id="${esc(c.id)}" style="margin-bottom:6px">${labTested(c) ? __('Lab test result') : __('Enter a lab test result')}</button>` : ''}
    <button type="button" class="btn btn-outline btn-block" id="sdMore" style="margin-bottom:6px">${inProtocol(c) ? __('Schedule, dose and other settings') : __('Form, unit and other settings')}</button>
    <div class="section-label">${__`Open ${cw}`}</div>
    <div class="row2">
      <div class="field"><label for="sdVSize">${oral ? __`${cap1(many)} in the ${cw}` : __('Vial size (mL)')}</label><input id="sdVSize" type="number" inputmode="decimal" min="0" step="any" placeholder="${__`None`}" value="${esc(v.sizeMl || '')}"></div>
      <div class="field"><label for="sdVLeft">${__`Left now${oral ? '' : __(' (mL)')}`}</label><input id="sdVLeft" type="number" inputmode="decimal" min="0" step="any" value="${v.sizeMl ? esc(round(v.remainingMl ?? v.sizeMl, 3)) : ''}"></div>
    </div>
    <div class="row2">
      <div class="field"><label for="sdVPrice">${__`Price (${cur})`}</label><input id="sdVPrice" type="number" inputmode="decimal" min="0" step="any" value="${esc(v.price || '')}"></div>
      <div class="field"><label for="sdVExp">${__`Expiry date`}</label><input id="sdVExp" type="date" value="${esc(v.expiry || '')}"></div>
    </div>
    <div class="field"><label for="sdVBatch">${__`Batch or lot number`}</label><input id="sdVBatch" maxlength="40" autocomplete="off" value="${esc(v.batch || '')}"></div>
    <div class="hint" style="margin:-6px 0 12px">${__`Leave the size empty if nothing is open. Correcting how much is left starts the count from now.`}</div>
    <div class="section-label">${__`Sealed ${cw}s`}</div>
    <div id="sdLines">${stockLines(c).map(lineHtml).join('') || `<div class="small muted" id="sdNone" style="margin-bottom:10px">${__`No sealed ${cw}s.`}</div>`}</div>
    <button type="button" class="btn btn-outline btn-block" id="sdAdd">${__`+ Add ${stockLines(c).length ? __('another kind') : __`sealed ${cw}s`}`}</button>
    <div class="sheet-actions"><button class="btn btn-block" id="sdSave">${__`Save`}</button><div class="form-err" id="sdErr" role="alert" style="margin-top:6px; min-height:0"></div></div>`);
  let n = stockLines(c).length;
  const box = $('#sdLines');
  box.addEventListener('click', e=>{
    const ln = e.target.closest('.sd-line'); if(!ln) return;
    if(e.target.closest('.sd-remove') || e.target.closest('.sd-undo')){
      const rm = !!e.target.closest('.sd-remove');
      ln.dataset.removed = rm ? '1' : ''; ln.querySelector('.sd-fields').hidden = rm; ln.querySelector('.sd-removed').hidden = !rm; ln.querySelector('.sd-remove').hidden = rm;
    }
  });
  $('#sdAdd').addEventListener('click', ()=>{
    const none = $('#sdNone'); if(none) none.remove();
    box.insertAdjacentHTML('beforeend', lineHtml({count:1, sizeMl: (stockLines(c)[0]||{}).sizeMl || v.sizeMl || '', strength: c.strength}, n++));
    const last = box.lastElementChild; last.querySelector('input').focus();
  });
  $('#sdMore').addEventListener('click', ()=>{ closeSheet(); openCompoundSheet(c.id); });
  if($('#sdStr')) $('#sdStr').addEventListener('input', e=>{ $('#sdStrNote').hidden = e.target.value === String(strIn(c.strength)); });
  $('#sdSave').addEventListener('click', ()=>{
    const err = $('#sdErr'); err.textContent = '';
    const name = nameTyped($('#sdName').value);
    if(!name) return err.textContent = __('Enter a name.');
    let strength = c.strength;
    if(!powder){ const sv = num($('#sdStr').value); strength = oral ? toMg(sv, c.unit) : sv; if(strength > MAX_STRENGTH) return err.textContent = TOO_LARGE; if(!(strength>0)) return err.textContent = oral ? __`Enter how much each ${pieceW(c,1)} contains.` : __`Enter the strength in ${sU(c)}/mL.`; }
    // open vial or bottle
    let vial = null;
    const vs = $('#sdVSize').value.trim();
    if(vs){
      const size = num(vs), leftRaw = $('#sdVLeft').value.trim(), left = leftRaw==='' ? size : num(leftRaw);
      if(!(size>0 && size<=(oral ? 10000 : 1000))) return err.textContent = oral ? __`Open ${cw}: enter how many ${many} it holds.` : __('Open vial: enter its size in mL.');
      if(!(left>=0) || left > size) return err.textContent = __`Open ${cw}: how much is left has to be between 0 and ${round(size,3)}.`;
      const price = $('#sdVPrice').value.trim(), exp = $('#sdVExp').value;
      if(price && !(num(price)>=0 && num(price)<=1000000)) return err.textContent = __`Open ${cw}: enter the price as a number, or leave it empty.`;
      if(exp && !okYmd(exp)) return err.textContent = __`Open ${cw}: pick the expiry date, or leave it empty.`;
      vial = vialFromSheet(c, size, left);
      ['price','expiry','batch'].forEach(k=>delete vial[k]);
      // a lab-tested strength only stays while the strength isn't changed by hand
      if(c.vial && c.vial.tested && Math.abs(round(strength, 6) - c.strength) < 1e-9) vial.tested = c.vial.tested; else delete vial.tested;
      if(num(price)>0) vial.price = round(num(price), 2); if(exp) vial.expiry = exp;
      const batch = $('#sdVBatch').value.trim().slice(0, 40); if(batch) vial.batch = batch;
    }
    // sealed lines
    const lines = [];
    for(const ln of box.querySelectorAll('.sd-line')){
      if(ln.dataset.removed) continue;
      const q = sel => ln.querySelector(sel), count = num(q('.sd-count').value);
      const label = __`Sealed ${cw}s`;
      if(!(Number.isInteger(count) && count>=0 && count<=999)) return err.textContent = __`${label}: enter how many (0 to 999).`;
      const o = {id: ln.dataset.line || uid(), count, sizeMl:null, strength:null, powderMg:null};
      if(powder){ o.powderMg = num(q('.sd-powder').value); if(o.powderMg > MAX_STRENGTH) return err.textContent = `${label}: ${TOO_LARGE}`; if(!(o.powderMg>0)) return err.textContent = __`${label}: enter the powder in each vial, in ${sU(c)}.`; o.powderMg = round(o.powderMg, 6); }
      else {
        o.sizeMl = num(q('.sd-size').value); const sv = num(q('.sd-str').value); o.strength = oral ? toMg(sv, c.unit) : sv;
        if(!(o.sizeMl>0 && o.sizeMl<=(oral ? 10000 : 1000))) return err.textContent = oral ? __`${label}: enter how many ${many} are in each.` : __`${label}: enter the vial size in mL.`;
        if(o.strength > MAX_STRENGTH) return err.textContent = `${label}: ${TOO_LARGE}`;
        if(!(o.strength>0)) return err.textContent = oral ? __`${label}: enter how much each ${pieceW(c,1)} contains.` : __`${label}: enter the strength in ${sU(c)}/mL.`;
        o.sizeMl = round(o.sizeMl, 6); o.strength = round(o.strength, 6);
      }
      const price = q('.sd-price').value.trim(), exp = q('.sd-exp').value;
      if(price && !(num(price)>=0 && num(price)<=1000000)) return err.textContent = __`${label}: enter the price as a number, or leave it empty.`;
      if(exp && !okYmd(exp)) return err.textContent = __`${label}: pick the expiry date, or leave it empty.`;
      o.price = num(price)>0 ? round(num(price), 2) : null; o.expiry = exp || null; o.batch = q('.sd-batch').value.trim().slice(0, 40);
      const was = stockLines(c).find(x=>x.id===o.id);       // keeps its lab test while its strength isn't changed by hand
      if(was && was.tested && (powder ? Math.abs(was.powderMg - o.powderMg) < 1e-9 : Math.abs(was.strength - o.strength) < 1e-9)) o.tested = was.tested;
      lines.push(o);
    }
    if(lines.length > 20) return err.textContent = __('That’s the most kinds of vial one compound can have (20).');
    const hadMore = lines.reduce((t,x)=>t+x.count, 0) > sealedCount(c);
    c.name = name.slice(0, 80); c.strength = round(strength, 6); c.vial = vial;
    if(lines.length){ c.stock = lines; pruneStock(c); } else delete c.stock;
    if(hadMore) delete c.orderedAt;                // more vials than before: they arrived
    db.logs.forEach(l=>{ if(l.compoundId===c.id) l.compoundName = c.name; });
    save(); closeSheet(); render(); haptic(); toast(__('Stock saved'));
  });
}
/* ================= Lab test results =================
   A lab test (e.g. of a vial from a batch) shows the real strength, which can be above or below the label. Entering
   it makes the open vial, and sealed vials of the same batch, use the tested strength: your dose in mg stays the same
   and the amount you draw (or the number of tablets) changes to deliver it. Doses already logged from the open vial
   are corrected to what was actually taken (the volume drawn stays the same). Everything can be undone. */
const labTested = c => c && c.vial && c.vial.tested ? c.vial.tested : null;
function labAmountText(c, mg){ return isPowder(c) ? __`${round(mg, 3)} ${sU(c)} of powder` : isOral(c) ? __`${fmtAmt(mg, c.unit)} per ${pieceW(c, 1)}` : __`${round(mg, 3)} ${sU(c)}/mL`; }
function testedText(c){
  const t = labTested(c); if(!t) return '';
  return __`Lab-tested${t.at ? ` ${fmtShortY(parseYmd(t.at))}` : ''} · label ${labAmountText(c, t.label)}`;
}
const sameBatch = (a, b) => !!a && !!b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
/* the amount per dose for a strength, as plain text: "0.59 mL (59 units, U-100)" or "1.5 tablets" */
function doseAmountText(c, strength){
  if(!(c.dosePerInj > 0) || !(strength > 0)) return '';
  const v = c.dosePerInj / strength;
  const sc = scaleFor(c, v);
  return isOral(c) ? takeText(c, v) : __`${round(v, 2)} mL${sc.units ? __` (${round(v*sc.per, 1)} units on a ${sc.label} syringe)` : ''}`;
}
function openLabTestSheet(cid){
  const c = db.compounds.find(x=>x.id===cid); if(!c) return;
  const powder = isPowder(c), oral = isOral(c), v = c.vial, cw = contW(c);
  if(!v || !(v.sizeMl > 0)) return openSheet(`<h2>${__`Lab test result`}</h2><p class="muted" style="margin-top:-6px">${escV(c.name)}</p>
    <p>${__`A test result applies to the ${cw} you're using. Start a ${cw} first (Stock → New ${cw}), then enter the result here.`}</p>`);
  const t0 = v.tested;
  const label = t0 ? t0.label : (powder ? +c.powderMg : +c.strength);          // what the label says
  const now0 = powder ? +c.powderMg : +c.strength;                               // what the app uses now
  const unitTxt = powder ? __`${sU(c)} in the vial` : oral ? __`${uL(c.unit)} per ${pieceW(c, 1)}` : `${sU(c)}/mL`;
  const toMgIn = x => oral ? toMg(x, c.unit) : x, fromMgOut = x => oral ? round(fromMg(x, c.unit), 4) : round(x, 4);
  const opened = v.openedAt ? new Date(v.openedAt) : null;
  openSheet(`<h2>${__`Lab test result`}</h2>
    <p class="muted" style="margin-top:-6px">${escV(c.name)}${v.batch ? __` · batch ${escV(v.batch)}` : ''}</p>
    <p class="small" style="margin-top:0">${__`If a lab test shows the real ${powder ? __('amount of powder') : __('strength')} is different from the label, enter it here. Your dose stays ${c.dosePerInj ? `<b>${escV(fmtAmt(c.dosePerInj, c.unit))}</b>` : __('the same')}: the app changes how much you ${oral ? __('take') : __('draw')} so you get it.`}</p>
    <div class="kv" style="border:none; padding-top:0"><span>${__`Label`}</span><span class="mono">${escV(labAmountText(c, label))}</span></div>
    ${t0 ? `<div class="kv"><span>${__`Tested now`}</span><span class="mono">${escV(labAmountText(c, now0))}</span></div>` : ''}
    <div class="field" style="margin-top:12px"><label for="ltVal">${__`Tested ${powder ? __('amount') : __('strength')} (${escV(unitTxt)})`}</label><input id="ltVal" type="number" inputmode="decimal" min="0" step="any" value="${t0 ? esc(fromMgOut(now0)) : ''}" placeholder="${__`From the lab report`}"></div>
    <div class="row2">
      <div class="field"><label for="ltDate">${__`Test date`}</label><input id="ltDate" type="date" value="${esc(t0 && t0.at || ymd(new Date()))}"></div>
      <div class="field"><label for="ltNote">${__`Lab (optional)`}</label><input id="ltNote" maxlength="80" autocomplete="off" value="${esc(t0 ? t0.note : '')}"></div>
    </div>
    <div class="lt-warn" id="ltWarn" role="alert" hidden></div>
    <div class="calc" id="ltPrev" hidden></div>
    <label class="switch-row" id="ltOkRow" hidden style="margin-top:10px"><span><span class="list-title">${__`I've checked this result`}</span><br><span class="list-sub">${__`It's a big difference from the label. Make sure the number and unit match the lab report.`}</span></span><span class="switch"><input type="checkbox" id="ltOk"><span></span></span></label>
    <div class="sheet-actions"><button class="btn btn-block" id="ltSave" disabled>${__`Use the tested ${powder ? __('amount') : __('strength')}`}</button><div class="form-err" id="ltErr" role="alert" style="margin-top:6px; min-height:0"></div>
      ${t0 ? `<button class="btn btn-outline btn-block" id="ltRemove" style="margin-top:10px">${__`Remove the test result (back to the label)`}</button>` : ''}</div>`);
  // what saving would change
  const plan = tested => {
    const newStrength = powder ? tested / c.waterMl : tested;
    // sealed vials of the same batch that are at the same label strength (or already tested against it)
    const lines = stockLines(c).filter(x=>sameBatch(x.batch, v.batch) && Math.abs((x.tested ? x.tested.label : (powder ? x.powderMg : x.strength)) - label) < 1e-6 * Math.max(1, label));
    const logs = opened ? db.logs.filter(l=>l.compoundId===c.id && !l.skipped && l.volumeMl > 0 && new Date(l.date) >= opened && Math.abs((+l.strength||0) - c.strength) < 1e-6 * Math.max(1, c.strength)) : [];
    return {newStrength, lines, logs};
  };
  const read = ()=> num($('#ltVal').value);
  const show = ()=>{
    // live problems go in their own box: the sheet clears form errors as you type
    const raw = read(), box = $('#ltPrev'), btn = $('#ltSave'), okRow = $('#ltOkRow'), warn = $('#ltWarn');
    const err = {set textContent(t){ warn.textContent = t; warn.hidden = !t; }};
    err.textContent = ''; box.hidden = true; okRow.hidden = true; btn.disabled = true;
    if(!(raw > 0)) return;
    const tested = toMgIn(raw);
    if(powder && !(c.waterMl > 0)) { err.textContent = __('Add the water you mixed in (in the compound settings) first.'); return; }
    const ratio = tested / label;
    if(!(ratio >= 0.25 && ratio <= 4)){ err.textContent = __`That's ${ratio < 1 ? __('less than a quarter of') : __('over four times')} the label. Check the number and the unit (${unitTxt}) on the lab report.`; return; }
    const p = plan(tested), pct = Math.round((ratio - 1) * 100);
    const bits = [];
    bits.push(`${__`<b>${escV(labAmountText(c, tested))}</b> is ${Math.abs(pct) < 1 ? __('the same as the label') : __`${Math.abs(pct)}% ${pct < 0 ? __('under') : __('over')} the label`}.`}`);
    if(c.dosePerInj > 0){
      const before = doseAmountText(c, c.strength), after = doseAmountText(c, p.newStrength);
      bits.push(`${__`Your dose stays <b>${escV(fmtAmt(c.dosePerInj, c.unit))}</b>. ${oral ? __('Take') : __('Draw')} <b>${escV(after)}</b> instead of ${escV(before)}.`}`);
      const cap = parseFloat(c.barrel);
      if(!oral && cap > 0 && c.dosePerInj / p.newStrength > cap + 1e-9) bits.push(`${__`<b>That's more than your ${escV(c.barrel)} syringe holds.</b> Use a bigger syringe, or split the dose.`}`);
    }
    const st = stockInfo(c);
    if(st) bits.push(__`What's left in the open ${cw}: ${escV(fmtStock(st.rem * c.strength, c.unit))} becomes ${escV(fmtStock(st.rem * p.newStrength, c.unit))}.`);
    bits.push(p.lines.length ? __`Also applies to ${p.lines.reduce((n,x)=>n+x.count,0)} sealed ${cw}${p.lines.reduce((n,x)=>n+x.count,0)===1?'':'s'} of batch ${escV(v.batch)}.` : v.batch ? __`No sealed ${cw}s of batch ${escV(v.batch)} in Stock.` : __`Applies to the open ${cw} only. (Add its batch number in Stock to apply a result to sealed ${cw}s of the same batch.)`);
    if(p.logs.length){
      const l0 = p.logs[p.logs.length-1], after0 = l0.volumeMl * p.newStrength;
      bits.push(__`Corrects ${p.logs.length} dose${p.logs.length===1?'':'s'} logged since you opened this ${cw} to what you actually got: e.g. ${escV(fmtAmt(l0.dose, l0.unit || c.unit))} → ${escV(fmtAmt(after0, l0.unit || c.unit))}. The amounts you ${oral ? __('took') : __('drew')} stay the same.`);
    } else if(!opened) bits.push(__`Doses already logged stay as they are (the app doesn't know when this ${cw} was opened).`);
    box.innerHTML = bits.map(x=>`<div style="margin:4px 0">${x}</div>`).join(''); box.hidden = false;
    const big = Math.abs(ratio - 1) >= 0.2;
    okRow.hidden = !big;
    btn.disabled = big && !$('#ltOk').checked;
  };
  ['ltVal'].forEach(id=>$('#'+id).addEventListener('input', show));
  $('#ltOk').addEventListener('change', show);
  show();
  $('#ltSave').addEventListener('click', ()=>{
    const raw = read(), tested = toMgIn(raw), at = $('#ltDate').value, note = $('#ltNote').value.trim().slice(0, 80);
    if(!(raw > 0)) return;
    if(at && (!okYmd(at) || at > ymd(new Date()))) return $('#ltErr').textContent = __('Pick the date of the test (today or earlier).');
    const ratio = tested / label;
    if(!(ratio >= 0.25 && ratio <= 4)) return;
    if(Math.abs(ratio - 1) >= 0.2 && !$('#ltOk').checked) return;
    const p = plan(tested);
    takeSnapshot(__('lab test'));
    const info = {label, at: at || ymd(new Date()), note};
    p.logs.forEach(l=>{ if(!l.labFix) l.labFix = {dose: l.dose, strength: l.strength}; l.strength = round(p.newStrength, 6); l.dose = round(l.volumeMl * p.newStrength, 6); });
    p.lines.forEach(x=>{ if(powder) x.powderMg = round(tested, 6); else x.strength = round(tested, 6); x.tested = {...info}; });
    if(powder) c.powderMg = round(tested, 6);
    c.strength = round(p.newStrength, 6);
    v.tested = info;
    save(); closeSheet(); render(); haptic('success');
    toast(c.dosePerInj > 0 ? __`Saved. Your dose stays ${fmtAmt(c.dosePerInj, c.unit)}: ${oral ? __('take') : __('draw')} ${doseAmountText(c, c.strength)}.` : __('Lab test result saved.'), {label:__('Undo'), fn:undoSnapshot});
  });
  if(t0) $('#ltRemove').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to go back to the label'), ()=>{
    takeSnapshot(__('lab test removed'));
    const back = powder ? label / c.waterMl : label;
    stockLines(c).forEach(x=>{ if(x.tested && sameBatch(x.batch, v.batch) && Math.abs(x.tested.label - label) < 1e-6){ if(powder) x.powderMg = label; else x.strength = label; delete x.tested; } });
    // doses since the vial was opened: ones the test corrected go back to how they were logged; ones logged while the
    // test was in use were worked out at the tested strength, so at the label strength they were really volume × label
    if(opened) db.logs.forEach(l=>{
      if(l.compoundId!==c.id || l.skipped || new Date(l.date) < opened) return;
      if(l.labFix){ l.dose = l.labFix.dose; l.strength = l.labFix.strength; delete l.labFix; }
      else if(l.volumeMl > 0 && Math.abs((+l.strength||0) - c.strength) < 1e-6 * Math.max(1, c.strength)){ l.labFix = {dose: l.dose, strength: l.strength}; l.strength = round(back, 6); l.dose = round(l.volumeMl * back, 6); }
    });
    if(powder) c.powderMg = label;
    c.strength = round(back, 6); delete v.tested;
    save(); closeSheet(); render(); toast(__`Back to the label ${powder ? __('amount') : __('strength')}`, {label:__('Undo'), fn:undoSnapshot});
  }));
}
function openStockSheet(cid, lineId){
  const c = db.compounds.find(x=>x.id===cid);
  if(!c){
    if(!db.compounds.length) return openCompoundSheet(null, {stockOnly:true, thenStock:true});
    return openSheet(`<h2>${__`Add stock`}</h2><p class="muted" style="margin-top:-6px">${__`Which compound?`}</p><div class="card" style="padding:0 14px">${db.compounds.map(x=>`<div class="list-item tap-row" data-action="stock-add" data-id="${esc(x.id)}">
      <div class="list-main"><div class="list-title">${escV(x.name)}</div><div class="list-sub">${escV(strengthLabel(x))}${inProtocol(x) ? '' : __(' · not in use')}</div></div>
      <svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></div>`).join('')}</div>
      <button class="btn btn-outline btn-block" data-action="stock-new">${__`Something new (not in your protocol)`}</button>`);
  }
  const powder = isPowder(c), line = lineId ? stockLines(c).find(x=>x.id===lineId) : null;
  if(lineId && !line) return;
  const last = stockLines(c)[stockLines(c).length-1];
  const size0 = line ? line.sizeMl : last && last.sizeMl ? last.sizeMl : c.vial ? c.vial.sizeMl : '';
  const str0 = line ? line.strength : c.strength;
  const pow0 = line ? line.powderMg : c.powderMg || '';
  const price0 = line ? line.price : last && last.price ? last.price : '';
  const moreOpen = line && (line.price || line.expiry || line.batch);
  const cw = contW(c), oral = isOral(c);
  openSheet(`<h2>${line ? __`Sealed ${cw}s` : __`Add ${cw}s`}</h2>
    <p class="muted" style="margin-top:-6px">${escV(c.name)}</p>
    ${''}
    <div class="field"><label for="sCount">${line ? __('How many you have') : __`How many ${cw}s`}</label><input id="sCount" type="number" inputmode="numeric" min="${line?0:1}" max="999" step="1" value="${line ? line.count : 1}"></div>
    ${powder ? `<div class="field"><label for="sPowder">${__`Powder per vial (${sU(c)})`}</label><input id="sPowder" type="number" inputmode="decimal" min="0" step="any" value="${esc(pow0)}"></div>`
      : `<div class="row2"><div class="field"><label for="sSize">${oral ? __`${cap1(pieceW(c,2))} per ${cw}` : __('Vial size (mL)')}</label><input id="sSize" type="number" inputmode="decimal" min="0" step="any" placeholder="${oral ? __('e.g. 60') : __('e.g. 10')}" value="${esc(size0)}"></div>
        <div class="field"><label for="sStr">${oral ? __`Each ${pieceW(c,1)} (${escV(uL(c.unit))})` : __`Strength (${sU(c)}/mL)`}</label><input id="sStr" type="number" inputmode="decimal" min="0" step="any" value="${esc(str0 ? (oral ? round(fromMg(str0, c.unit), 4) : str0) : '')}"></div></div>`}
    <details class="more" ${moreOpen?'open':''}><summary>${__`Price, expiry and batch`}</summary>
      <div class="row2">
        <div class="field"><label for="sPrice">${__`Price per ${cw} (${escV(String(db.settings.currency||'$').slice(0,4))})`}</label><input id="sPrice" type="number" inputmode="decimal" min="0" step="any" value="${esc(price0||'')}"></div>
        <div class="field"><label for="sExp">${__`Expiry date`}</label><input id="sExp" type="date" value="${esc(line && line.expiry || '')}"></div>
      </div>
      <div class="field"><label for="sBatch">${__`Batch or lot number`}</label><input id="sBatch" maxlength="40" autocomplete="off" value="${esc(line && line.batch || '')}"></div>
      <div class="hint" style="margin:-6px 0 12px">${__`All optional. With a price, the Stock tab shows what each compound costs a week and a month. ${cap1(cw)}s with an expiry date are warned about 30 days ahead, and the soonest to expire is opened first.`}</div>
    </details>
    <div class="calc" id="sCalc"></div>
    <button class="btn btn-block" id="sSave">${line ? __('Save') : __('Add to stock')}</button><div class="form-err" id="sErr" role="alert"></div>
    ${line ? `<button class="btn btn-danger btn-block" style="margin-top:10px" id="sDel">${__`Remove these ${cw}s from Stock`}</button>` : ''}`);
  
  const read = ()=>{
    const count = num($('#sCount').value);
    const x = powder ? {powderMg: num($('#sPowder').value)} : {sizeMl: num($('#sSize').value), strength: oral ? toMg(num($('#sStr').value), c.unit) : num($('#sStr').value)};
    return {count, x, price: num($('#sPrice').value), expiry: $('#sExp').value, batch: $('#sBatch').value.trim().slice(0, 40)};
  };
  const calc = ()=>{
    const {count, x, price} = read(), each = sealedMg(c, x);
    // orals: price per tablet (a price per mg of a cheap supplement rounds to nothing, and IU isn't mg)
    const money = oral ? (x.sizeMl>0 ? __` · ${moneyText(price / x.sizeMl)} per ${pieceW(c,1)}` : '') : __` · ${moneyText(price / each)} per ${sU(c)}`;
    $('#sCalc').textContent = each>0 && count>=0 ? __`${fmtStock(each, c.unit)} per ${cw}${count>1 ? __` · ${fmtStock(each*count, c.unit)} in all` : ''}${price>0 && each>0 ? money : ''}` : '';
  };
  $('#sheetRoot .sheet').addEventListener('input', calc); calc();
  $('#sSave').addEventListener('click', ()=>{
    const {count, x, price, expiry, batch} = read(), err = $('#sErr');
    if(!(Number.isInteger(count) && count >= (line?0:1) && count <= 999)) return err.textContent = line ? __('Enter how many you have: 0 to 999.') : __`Enter how many ${cw}s: 1 to 999.`;
    if(powder){ if(x.powderMg > MAX_STRENGTH) return err.textContent = TOO_LARGE; if(!(x.powderMg>0)) return err.textContent = __`Enter the powder in each vial, in ${sU(c)}.`; }
    else {
      if(!(x.sizeMl>0 && x.sizeMl<=(oral ? 10000 : 1000))) return err.textContent = oral ? __`Enter how many ${pieceW(c,2)} are in each ${cw}.` : __('Enter the vial size in mL.');
      if(x.strength > MAX_STRENGTH) return err.textContent = TOO_LARGE;
      if(!(x.strength>0)) return err.textContent = oral ? __`Enter how much each ${pieceW(c,1)} contains.` : __`Enter the strength in ${sU(c)}/mL.`;
    }
    if($('#sPrice').value.trim() && !(price>=0 && price<=1000000)) return err.textContent = __('Enter the price as a number, or leave it empty.');
    if(expiry && !okYmd(expiry)) return err.textContent = __('Pick the expiry date, or leave it empty.');
    const clean = powder ? {sizeMl:null, strength:null, powderMg: round(x.powderMg, 6)} : {sizeMl: round(x.sizeMl, 6), strength: round(x.strength, 6), powderMg:null};
    Object.assign(clean, {price: price>0 ? round(price, 2) : null, expiry: expiry || null, batch});
    const list = c.stock = stockLines(c);
    // same kind of vial (and same expiry and batch) goes on the same line
    const match = list.find(y=>y!==line && (y.expiry||null)===clean.expiry && (y.batch||'')===clean.batch &&
      (powder ? Math.abs(y.powderMg - clean.powderMg) < 1e-9 : Math.abs(y.sizeMl - clean.sizeMl) < 1e-9 && Math.abs(y.strength - clean.strength) < 1e-9));
    if(line){
      if(match){ match.count = Math.min(999, match.count + count); if(clean.price) match.price = clean.price; list.splice(list.indexOf(line), 1); }   // edited into the same kind as another line: merge them
      else Object.assign(line, clean, {count});
    } else if(match){ match.count = Math.min(999, match.count + count); if(clean.price) match.price = clean.price; }
    else { if(list.length >= 20) return err.textContent = __('That’s the most kinds of vial one compound can have.'); list.push({id:uid(), count, ...clean}); }
    if(!line) delete c.orderedAt;           // new vials arrived: the reorder reminder starts again from here
    pruneStock(c);
    save(); closeSheet(); render(); haptic(); toast(line ? __('Stock saved') : __`Added ${count} ${contWn(c, count)}`);
    firstPlanPermission();
  });
  if(line) $('#sDel').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to remove'), ()=>{
    c.stock = stockLines(c).filter(y=>y!==line); if(!c.stock.length) delete c.stock;
    save(); closeSheet(); render(); toast(__('Removed from Stock'));
  }));
}

/* ================= Backup ================= */
function backupJson(photos){
  const settings = {...db.settings}; delete settings.purgePlainLocal; delete settings.purgePlainDrive;   // housekeeping for this phone only
  if(settings.usageStats === false) delete settings.usage;                                              // the count is off: no list of days in a backup
  return JSON.stringify(Object.assign({app:'injection-tracker', version:2, exportedAt:new Date().toISOString(), ...db, settings}, photos && photos.length ? {photos} : {}));
}
/* ---------- Backup password (optional) ----------
   With a backup password set, every backup (daily file, Google Drive, Share) is encrypted with AES-256-GCM using a key
   made from the password (PBKDF2-SHA256). The key itself stays on this phone so automatic backups keep working; the
   password is needed to restore on another phone. Backups made without a password still restore as before. */
const BK_KEY_STORE = 'ets-backup-key';
const BK_ITER = 310000;
let _bkKey = null;
const b64enc = buf => { const a = new Uint8Array(buf); let s = ''; for(let i=0;i<a.length;i+=0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i+0x8000)); return btoa(s); };
const b64dec = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
async function deriveBackupKey(pass, salt, iter){
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', salt:b64dec(salt), iterations:iter}, base, {name:'AES-GCM', length:256}, true, ['encrypt','decrypt']);
}
async function backupKey(){
  if(_bkKey) return _bkKey;
  const raw = await rawGet(BK_KEY_STORE); if(!raw) return null;
  try{ _bkKey = await crypto.subtle.importKey('raw', b64dec(raw), {name:'AES-GCM'}, true, ['encrypt','decrypt']); }catch(e){ _bkKey = null; }
  return _bkKey;
}
/* the text that goes into any backup file */
// photos: only Share backup and Back up now pass them, when you choose to include them
async function backupPayload(photos){
  const json = backupJson(photos), bc = db.settings.backupCrypto;
  if(!bc) return json;
  const key = await backupKey();
  if(!key) throw new Error(__`The backup password key is missing on ${thisDev()}. Set the backup password again in App settings.`);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode(json));
  return JSON.stringify({app:'ets-encrypted', v:1, kdf:'PBKDF2-SHA256', iter:bc.iter, salt:bc.salt, iv:b64enc(iv), data:b64enc(ct)});
}
function isEncryptedBackup(text){ try{ const o = JSON.parse(String(text).trim()); return isObj(o) && o.app==='ets-encrypted' ? o : null; }catch(e){ return null; } }
/* a backup's key-stretching count must be sane: too high would freeze the phone, too low would weaken later backups */
function backupIter(o){ const n = +o.iter || BK_ITER; if(!(Number.isInteger(n) && n >= 100000 && n <= 5000000)) throw new Error(__('This backup file isn\u2019t valid.')); return n; }
async function decryptBackup(o, pass){
  const key = await deriveBackupKey(pass, o.salt, backupIter(o));
  try{ const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:b64dec(o.iv)}, key, b64dec(o.data)); return new TextDecoder().decode(pt); }
  catch(e){ throw new Error(__('That password doesn\u2019t open this backup.')); }
}
/* Turn backup text into parsed data, asking for the password in `box` if the backup is encrypted. */
function readBackupText(text, box){
  const enc = isEncryptedBackup(text);
  if(!enc) return Promise.resolve(parseBackup(text));
  return new Promise((resolve, reject)=>{
    box.innerHTML = `<div class="field" style="margin:0 0 8px"><label for="bkPass">${__`This backup is password protected`}</label><input id="bkPass" type="password" autocomplete="current-password"></div>
      <button type="button" class="btn btn-outline btn-block" id="bkOpen">${__`Open backup`}</button><div class="form-err" id="bkErr" role="alert"></div>`;
    const go = async ()=>{
      const b = document.getElementById('bkOpen'); b.disabled = true; document.getElementById('bkErr').textContent = '';
      try{ const pass = document.getElementById('bkPass').value; const plain = await decryptBackup(enc, pass); const parsed = parseBackup(plain);
        parsed._crypto = {pass, salt:enc.salt, iter:backupIter(enc)}; resolve(parsed); }
      catch(e){ document.getElementById('bkErr').textContent = I18N.native(e.message); b.disabled = false; }
    };
    document.getElementById('bkOpen').addEventListener('click', go);
    document.getElementById('bkPass').addEventListener('keydown', e=>{ if(e.key==='Enter') go(); });
    document.getElementById('bkPass').focus();
  });
}
function openBackupPassword(){
  const on = !!db.settings.backupCrypto;
  openSheet(`<h2>${__`Backup password`}</h2>
    <p class="small muted" style="margin-top:-6px">${__`Encrypts every backup: the daily file, Google Drive and shared copies. Without the password nobody can read them, including anyone who finds the file.`}</p>
    <p class="small">${__`<b>If you forget the password, encrypted backups can't be opened.</b> Keep it in a password manager.`}</p>
    <div class="field"><label for="bp1">${on ? __('New password') : __('Password')}</label><input id="bp1" type="password" autocomplete="new-password"></div>
    <div class="field"><label for="bp2">${__`Type it again`}</label><input id="bp2" type="password" autocomplete="new-password"></div>
    <button class="btn btn-block" id="bpSave">${on ? __('Change password') : __('Turn on')}</button>
    ${on ? `<button class="btn btn-outline btn-block" id="bpOff" style="margin-top:10px">${__`Turn off (new backups won't be encrypted)`}</button>` : ''}
    <div class="form-err" id="bpErr" role="alert"></div>`);
  $('#bpSave').addEventListener('click', async e=>{
    const a = $('#bp1').value, b = $('#bp2').value;
    if(a.length < 8) return $('#bpErr').textContent = __('Use at least 8 characters.');
    if(a !== b) return $('#bpErr').textContent = __('The two passwords don\u2019t match.');
    e.currentTarget.disabled = true;
    const salt = b64enc(crypto.getRandomValues(new Uint8Array(16)));
    const key = await deriveBackupKey(a, salt, BK_ITER);
    await rawSet(BK_KEY_STORE, b64enc(await crypto.subtle.exportKey('raw', key)));
    const wasOff = !db.settings.backupCrypto;
    _bkKey = key; db.settings.backupCrypto = {salt, iter:BK_ITER};
    // turning a password on: older copies were readable without one, so the next backups replace them (phone folder
    // and Google Drive). Changing an existing password keeps the older (already encrypted) backups.
    if(wasOff){ db.settings.purgePlainLocal = true; db.settings.purgePlainDrive = !!gdCfg().email; }
    save(); closeSheet(); render(); toast(__('Backups are now encrypted')); if(isNative){ backupNow(false); gdBackup(false, true); }
  });
  if(on) $('#bpOff').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to turn off'), async ()=>{
    db.settings.backupCrypto = null; _bkKey = null; await rawSet(BK_KEY_STORE, '');
    save(); closeSheet(); render(); toast(__('Backup password turned off'));
  }));
}
async function exportBackup(withPhotos){
  const FS = plugin('Filesystem'), Share = plugin('Share');
  
  let json;
  try{ json = await backupPayload(null); }catch(e){ return toast(e.message); }
  const name = `ets-backup-${ymd(new Date())}.json`;
  if(FS && Share){
    try{
      const r = await FS.writeFile({path:name, data:json, directory:'CACHE', encoding:'utf8'});
      suppressLockOnce();
      await Share.share({title:__('Enhanced Training Studio backup'), text:__('Enhanced Training Studio backup'), files:[r.uri], dialogTitle:__('Save or send backup')});
      return;
    }catch(e){ if(String(e && e.message).match(/cancel/i)) return; }
  }
  if(webApp()){
    if(await webSaveFile(new Blob([json], {type:'application/json'}), name, __('Enhanced Training Studio backup'))){
      db.settings.lastBackupAt = new Date().toISOString(); db.settings.lastBackupFile = name; save(); if(!sheetOpen) render(); toast(__('Backup saved'));
    }
    return;
  }
  // Browser: copy to clipboard and show the text
  openSheet(`<h2>${__`Export backup`}</h2>
    <p class="small muted" style="margin-top:-6px">${__`Copy this text and keep it somewhere safe (a note, an email to yourself). To restore, paste it into Restore backup.`}</p>
    <textarea id="expText" readonly style="min-height:180px; font-family:monospace; font-size:0.75rem">${escV(json)}</textarea>
    <button class="btn btn-block" id="expCopy" style="margin-top:10px">${__`Copy backup`}</button>`);
  $('#expCopy').addEventListener('click', async ()=>{
    try{ await navigator.clipboard.writeText(json); db.settings.lastBackupAt = new Date().toISOString(); db.settings.lastBackupFile = __('Copied backup text'); persistQuiet(); toast(__('Backup copied')); }
    catch(e){ const t=$('#expText'); t.focus(); t.select(); toast(__('Select all and copy')); }
  });
}
/* Backup text -> the data it holds (throws if it isn't one of ours). */
function parseBackup(text){
  const raw = JSON.parse(String(text).replace(/^\ufeff/, '').trim());
  if(!isObj(raw)) throw new Error(__('not a backup'));
  if(!raw.compounds && raw['inj-compounds']) raw.compounds = raw['inj-compounds'];
  if(!raw.logs && raw['inj-logs']) raw.logs = raw['inj-logs'];
  if(!Array.isArray(raw.compounds)) throw new Error(__('not a backup'));
  const d = cleanCollections(cleanData(raw));
  const compounds = d.compounds || d['inj-compounds'];
  if(!Array.isArray(compounds)) throw new Error(__('not a backup'));
  const logs = d.logs || d['inj-logs'];
  return {compounds, logs: Array.isArray(logs)?logs:[], activeWorkout: d.activeWorkout && Array.isArray(d.activeWorkout.items) ? d.activeWorkout : null,
    labs: Array.isArray(d.labs)?d.labs:[], health: isObj(raw.health) && isObj(raw.health.days) ? d.health : null,
    exercises: Array.isArray(d.exercises)?d.exercises:[], templates: Array.isArray(d.templates)?d.templates:[], workouts: Array.isArray(d.workouts)?d.workouts:[],
    activities: Array.isArray(d.activities)?d.activities:[], checkins: d.checkins || [], programmes: d.programmes || [], measures: d.measures || [], weights: d.weights || [], bps: d.bps || [], supplies: d.supplies || [], assistant: isObj(d.assistant) ? d.assistant : null, settings: d.settings||{}, exportedAt: validDate(d.exportedAt) ? d.exportedAt : null,
    photos: Array.isArray(raw.photos) ? raw.photos.filter(x=>isObj(x) && typeof x.id === 'string' && okYmd(x.date) && typeof x.jpg === 'string') : []};
}
function backupSummary(p){
  return `${__`Found <b>${p.compounds.length}</b> compounds, <b>${p.logs.length}</b> doses, <b>${p.labs.length}</b> lab results, <b>${p.workouts.length}</b> workouts, <b>${p.activities.length}</b> runs/walks/hikes, <b>${(p.checkins||[]).length}</b> check-ins${(p.weights||[]).length ? `${__`, <b>${p.weights.length}</b> weigh-ins`}` : ''}${''}${p.exportedAt?__` · saved ${escV(fmtDate(p.exportedAt))} ${escV(fmtTime(p.exportedAt))}`:''}.`}`;
}
/* A copy of everything taken just before a restore or import, so it can be undone. */
const SNAP_KEY = 'inj-data-v2-before-change';
async function takeSnapshot(what){ try{ await rawSet(SNAP_KEY, JSON.stringify({what, at:new Date().toISOString(), data:db})); }catch(e){} }
function parseCsv(text){
  text = text.replace(/^﻿/, '');
  const first = text.slice(0, text.indexOf('\n') > 0 ? text.indexOf('\n') : text.length);
  const delim = (first.match(/;/g)||[]).length > (first.match(/,/g)||[]).length ? ';' : ',';
  const rows = []; let row = [], f = '', q = false;
  for(let i=0;i<text.length;i++){
    const ch = text[i];
    if(q){ if(ch==='"'){ if(text[i+1]==='"'){ f+='"'; i++; } else q = false; } else f += ch; }
    else if(ch==='"') q = true;
    else if(ch===delim){ row.push(f); f=''; }
    else if(ch==='\n' || ch==='\r'){ if(ch==='\r' && text[i+1]==='\n') i++; row.push(f); f=''; if(row.length>1 || row[0]!=='') rows.push(row); row=[]; }
    else f += ch;
  }
  if(f!=='' || row.length){ row.push(f); rows.push(row); }
  return rows;
}
const strongNorm = s => String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
function strongDuration(v){
  if(v==null || v==='') return null;
  if(/^\d+(\.\d+)?$/.test(v.trim())) return +v;                      // seconds
  let s = 0; const h = v.match(/(\d+)\s*h/), m = v.match(/(\d+)\s*m(?!s)/), sec = v.match(/(\d+)\s*s/);
  if(h) s += h[1]*3600; if(m) s += m[1]*60; if(sec) s += +sec[1];
  return s || null;
}
/* Strong writes "2024-06-11 07:05:00"; spreadsheets and other exports turn that into "11/06/2024 07:05" (day first, as in
   Australia/UK), "06/11/2024 7:05 AM" (US) or "Jun 11, 2024 7:05 AM". new Date() guesses (and Safari can't read most of
   them), so parse explicitly. `order` ('dmy' or 'mdy') is decided once for the whole file by strongDateOrder(). */
const MON3 = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
function strongTime(rest){
  const m = String(rest||'').match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?/i); if(!m) return [12, 0, 0];
  let h = +m[1]; const ap = (m[4]||'').toLowerCase();
  if(ap.startsWith('p') && h < 12) h += 12; if(ap.startsWith('a') && h === 12) h = 0;
  return [h, +m[2], +(m[3]||0)];
}
function strongDate(v, order){
  const t = String(v||'').trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/);
  if(m) return validDt(+m[1], m[2]-1, +m[3], ...strongTime(m[4]));
  m = t.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})(.*)$/);
  if(m){ const a = +m[1], b = +m[2], mdy = order === 'mdy'; return validDt(+m[3], (mdy ? a : b) - 1, mdy ? b : a, ...strongTime(m[4])); }
  m = t.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})(.*)$/);                 // Jun 11, 2024 7:05 AM
  if(m && MON3[m[1].toLowerCase()] != null) return validDt(+m[3], MON3[m[1].toLowerCase()], +m[2], ...strongTime(m[4]));
  m = t.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})(.*)$/);                  // 11 Jun 2024 07:05
  if(m && MON3[m[2].toLowerCase()] != null) return validDt(+m[3], MON3[m[2].toLowerCase()], +m[1], ...strongTime(m[4]));
  return null;
}
/* day-first unless some date in the file only makes sense month-first (e.g. 06/13/2024) */
function strongDateOrder(values){
  let dmy = false, mdy = false;
  for(const v of values){ const m = String(v||'').trim().match(/^(\d{1,2})[\/.](\d{1,2})[\/.]\d{4}/); if(!m) continue; if(+m[1] > 12) dmy = true; if(+m[2] > 12) mdy = true; }
  return mdy && !dmy ? 'mdy' : 'dmy';
}
function validDt(y, mo, d, h, mi, s){ const x = new Date(y, mo, d, h, mi, s); return x.getFullYear()===y && x.getMonth()===mo && x.getDate()===d ? x : null; }
/* ================= Dose log as a spreadsheet (CSV) =================
   Both editions. Export: one row per dose, readable by Excel, Sheets and the import below. Import: a CSV from
   another TRT app or a spreadsheet. Columns are found by their headings (date and time, compound, dose, unit, site,
   notes), so most exports work as they are. Each name in the file is linked to a compound you already have, or
   kept as history only (it shows under History > Removed). Nothing is deducted from stock: these doses are past. */
const DOSE_COLS = {
  date:['date','date/time','date & time','datetime','date time','timestamp','taken','taken at','logged at','injection date','dose date','when', 'дата','дата и время','дата/время','когда','дата приёма','дата инъекции'],
  time:['time','time taken','injection time', 'время','время приёма'],
  name:['compound','medication','medicine','drug','substance','product','name','compound name','medication name','item', 'препарат','лекарство','название','вещество','наименование'],
  dose:['dose','amount','dosage','quantity','qty','dose amount', 'доза','количество','дозировка','кол-во'],
  unit:['unit','units','dose unit','uom', 'единица','единицы','ед','ед.','ед. изм.','единица измерения'],
  site:['site','injection site','location','body part','area','spot', 'место','место инъекции','место укола'],
  notes:['notes','note','comment','comments','memo', 'заметки','заметка','комментарий','комментарии','примечание','примечания'],
};
function doseCsvCol(H, key){
  const names = DOSE_COLS[key];
  for(const n of names){ const i = H.findIndex(h=>h===n); if(i>=0) return i; }
  for(const n of names){ const i = H.findIndex(h=>h.startsWith(n+' (') || h.startsWith(n+' [')); if(i>=0) return i; }
  return -1;
}
const DOSE_UNIT = s => { const u = String(s||'').toLowerCase().replace(/[\s.]/g,'').replace('µ','mc').replace('μ','mc');
  return u==='mg'||u==='milligram'||u==='milligrams'||u==='мг' ? 'mg' : u==='mcg'||u==='ug'||u==='microgram'||u==='micrograms'||u==='мкг' ? 'mcg' : u==='g'||u==='gram'||u==='grams'||u==='г' ? 'g'
    : u==='iu'||u==='ie'||u==='ме' ? 'iu' : u==='units'||u==='unit'||u==='u'||u==='ед'||u==='единиц'||u==='единицы' ? 'u' : u==='ml'||u==='cc'||u==='мл' ? 'ml' : ''; };
/* a date cell: ISO with a time zone (2026-09-13T07:30:00Z), an Excel serial number (46278.3125), or the forms strongDate reads */
function doseCsvDate(v, order){
  const t = String(v||'').trim();
  if(/^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:?\d{2})$/i.test(t)){ const d = new Date(t); return isNaN(d) ? null : d; }
  if(/^\d{5}(\.\d+)?$/.test(t)){ const u = new Date(Math.round((+t - 25569) * 864e5)); return validDt(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds()); }
  return strongDate(t, order);
}
const csvText = v => String(v==null ? '' : v).trim().replace(/^'(?=[=+\-@\t\r])/, '');
/* The number at the start of an amount cell, with thousands separators and decimal commas sorted out for the whole
   column: "5,000 IU" = 5000, "1,250.5" = 1250.5, "2,5" = 2.5, "1.250,5" = 1250.5. "1,250" on its own could be either:
   a column that elsewhere uses decimal commas reads it as 1.25, otherwise it's 1250, and either way the review says
   so unless the column settles it (another amount written like 1,250.5 or 2.5). Spaces and apostrophes between groups
   of three ("1 250", "1'250") are thousands separators too. "1.250" is the mirror of it: a column that elsewhere uses
   decimal commas (and no decimal points) reads it as 1250, otherwise it's 1.25, and the review says so either way.
   "2.5", "0.250" and "12.5" are plain decimals.
   → {nums:[{n, rest}|null], ambiguous: how many "1,250"-style cells were read as thousands without the column saying,
      ambiguousDec: how many were read as decimals because the column uses decimal commas,
      ambiguousDot: how many "1.250"-style cells were read as thousands because the column uses decimal commas,
      ambiguousDotDec: how many were read as decimals (1.25)} */
function csvAmounts(cells){
  const toks = cells.map(v=>{ const m = String(v||'').trim().replace(/^(\d{1,3})((?:[ \u00a0\u202f'\u2019]\d{3})+)(?!\d)/, (_, a, b)=>a + b.replace(/\D/g, ''))
    .match(/^(\d[\d.,]*|[.,]\d+)\s*(.*)$/); return m ? {t:m[1].replace(/[.,]$/, ''), rest:m[2]} : null; });
  const kind = t => {
    if(!t) return null;
    const hasC = t.includes(','), hasD = t.includes('.');
    if(hasC && hasD) return t.lastIndexOf('.') > t.lastIndexOf(',') ? 'point' : 'comma';          // 1,250.5 / 1.250,5
    if(hasC){
      if(/^[1-9]\d{0,2}(,\d{3}){2,}$/.test(t)) return 'point';                                      // 1,250,000
      if(/^[1-9]\d{0,2},\d{3}$/.test(t)) return 'amb';                                               // 1,250
      return /^\d*,\d+$/.test(t) ? 'comma' : 'bad';                                                  // 2,5 · 0,250 · 1250,5
    }
    if(hasD) return /^[1-9]\d{0,2}\.\d{3}$/.test(t) ? 'ambDot'                                          // 1.250
      : /^\d*\.\d+$/.test(t) ? 'point' : /^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(t) ? 'comma' : 'bad';   // 2.5 / 1.250.000
    return 'int';
  };
  const kinds = toks.map(x=>x && kind(x.t));
  const sawComma = kinds.includes('comma'), sawPoint = kinds.includes('point');
  const ambComma = sawComma && !sawPoint;          // the column uses decimal commas: "1,250" is 1.25
  let ambiguous = 0, ambiguousDec = 0, ambiguousDot = 0, ambiguousDotDec = 0;
  const nums = toks.map((x,i)=>{
    if(!x) return null;
    const k = kinds[i]; let t = x.t;
    if(k==='bad') return null;
    if(k==='ambDot'){ if(ambComma){ ambiguousDot++; t = t.replace('.', ''); } else ambiguousDotDec++; }   // 1250 / 1.25
    else if(k==='comma' || (k==='amb' && ambComma)){ if(k==='amb') ambiguousDec++; t = t.replace(/\./g, '').replace(',', '.'); }
    else { if(k==='amb' && (!sawPoint || sawComma)) ambiguous++; t = t.replace(/,/g, ''); }    // counted: nothing else in the column (or both kinds) to go by
    const n = parseFloat(t);
    return isFinite(n) ? {n, rest:x.rest} : null;
  });
  return {nums, ambiguous, ambiguousDec, ambiguousDot, ambiguousDotDec};
}
/* → {rows:[{date, name, nk, amount, unit, site, notes}], names:{nk:{name,count}}, skipped:{baddate, nodose, future}} */
function parseDoseCsv(text){
  const rows = parseCsv(text);
  if(rows.length < 2) throw new Error(__('The file is empty.'));
  const H = rows[0].map(h=>String(h||'').trim().toLowerCase().replace(/\s+/g,' '));
  const c = {}; Object.keys(DOSE_COLS).forEach(k=>{ c[k] = doseCsvCol(H, k); });
  if(c.date<0 || c.name<0 || c.dose<0) throw new Error(__('Couldn’t find the date, compound and dose columns. The first row needs headings such as Date, Compound and Dose.'));
  const headUnit = DOSE_UNIT((H[c.dose].match(/[(\[]\s*([^)\]]+)[)\]]/)||[])[1]);
  const dateOrder = strongDateOrder(rows.slice(1).map(r=>r[c.date]));
  const out = [], names = Object.create(null), skipped = {baddate:0, nodose:0, future:0};
  const soon = Date.now() + 36e5;
  const amts = csvAmounts(rows.slice(1).map(r=>r[c.dose]));
  let ri = -1;
  for(const r of rows.slice(1)){
    ri++;
    const name = csvText(r[c.name]); if(!name) continue;
    const when = doseCsvDate(String(r[c.date]||'').trim() + (c.time>=0 && r[c.time] ? ' ' + String(r[c.time]).trim() : ''), dateOrder);
    if(!when){ skipped.baddate++; continue; }
    if(+when > soon){ skipped.future++; continue; }
    const a = amts.nums[ri];
    const amount = a ? a.n : NaN;
    if(!(amount > 0)){ skipped.nodose++; continue; }
    const unit = DOSE_UNIT((a.rest.match(/^[a-zA-Zµμ.]*/)||[''])[0]) || (c.unit>=0 ? DOSE_UNIT(r[c.unit]) : '') || headUnit;
    const nk = strongNorm(name);
    out.push({date:when, name, nk, amount, unit, site:c.site>=0 ? csvText(r[c.site]).slice(0,40) : '', notes:c.notes>=0 ? csvText(r[c.notes]).slice(0,500) : ''});
    const e = names[nk] = names[nk] || {name, count:0, units:Object.create(null)}; e.count++; if(unit) e.units[unit] = 1;
  }
  if(!out.length) throw new Error(__('No doses with a date, compound and amount found in this file.'));
  out.sort((a,b)=>a.date-b.date);
  return {rows:out, names, skipped, ambiguous:amts.ambiguous, ambiguousDec:amts.ambiguousDec, ambiguousDot:amts.ambiguousDot, ambiguousDotDec:amts.ambiguousDotDec};
}
function openDoseImport(){
  openSheet(`<h2>${__`Import doses from a CSV`}</h2>
    <p class="small muted" style="margin-top:-8px">${__`From another app or a spreadsheet. The first row needs headings: <b>Date</b> (with the time, or a separate <b>Time</b> column), <b>Compound</b>, <b>Dose</b>, and if you have them <b>Unit</b>, <b>Site</b> and <b>Notes</b>. The file is read on ${thisDev()}, and you'll see what will be added before anything is saved.`}</p>
    <p class="small muted">${__`Tip: add your compounds in ETS first, so the history links to them and counts towards levels and site rotation.`}</p>
    <div class="field"><label for="diFile">${__`CSV file`}</label><input id="diFile" type="file" accept=".csv,text/csv,text/comma-separated-values,text/x-csv,text/x-comma-separated-values,application/csv,text/plain,application/vnd.ms-excel,application/octet-stream"></div>
    <div id="diReview"></div><div class="form-err" id="diErr" role="alert"></div>`);
  $('#diFile').addEventListener('change', async e=>{
    const file = e.target.files[0]; if(!file) return;
    $('#diErr').textContent = ''; $('#diReview').innerHTML = '';
    if(file.size > 5e6) return $('#diErr').textContent = __('That file is too big (over 5 MB).');
    try{ doseImportReview(parseDoseCsv(await file.text())); }
    catch(ex){ $('#diErr').textContent = (ex && ex.message) || __('Couldn’t read that file.'); }
  });
}
/* the amount in mg (or IU) for compound c, or null when it can't be worked out (mL with no strength) */
function doseImportMg(row, c){
  let unit = row.unit || (c && c.unit) || 'mg';
  if(unit === 'u'){                 // "units": IU for an IU compound, otherwise U-100 syringe units (100 = 1 mL)
    if(c && c.unit === 'iu') unit = 'iu';
    else return c && c.strength > 0 ? {mg: row.amount / 100 * c.strength, unit: c.unit || 'mg'} : null;
  }
  if(unit === 'ml') return c && c.strength > 0 ? {mg: row.amount * c.strength, unit: c.unit || 'mg'} : null;
  if(c && c.unit === 'iu' && unit !== 'iu') return null;
  if(c && c.unit !== 'iu' && unit === 'iu') return null;
  return {mg: toMg(row.amount, unit), unit: c && c.unit !== 'iu' ? (c.unit || unit) : unit};
}
function doseImportReview(data){
  const existing = db.compounds.slice().sort((a,b)=>a.name.localeCompare(b.name));
  const byNorm = {}; existing.forEach(c=>{ byNorm[strongNorm(c.name)] = c.id; });
  Object.entries(db.settings.doseCsvMap||{}).forEach(([nk,id])=>{ if(db.compounds.some(c=>c.id===id)) byNorm[nk] = id; });
  const list = Object.entries(data.names).sort((a,b)=>b[1].count-a[1].count);
  const opt = sel => `<option value="">${__`History only (not linked)`}</option>` + existing.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?'selected':''}>${escV(c.name)}</option>`).join('');
  const sk = data.skipped;
  const notes = [sk.baddate && __`${sk.baddate} with a date that couldn't be read`, sk.nodose && __`${sk.nodose} without an amount`, sk.future && __`${sk.future} dated in the future`].filter(Boolean);
  $('#diReview').innerHTML = `<div class="readout" style="margin-bottom:12px">
      <div><span>${__`Doses`}</span><span id="diCount">${data.rows.length}</span></div>
      <div><span>${__`Compounds`}</span><span>${list.length}</span></div></div>
    <p class="small" style="margin:0 0 10px">${escV(fmtDate(data.rows[0].date))} – ${escV(fmtDate(data.rows[data.rows.length-1].date))}${notes.length ? __` · left out: ${notes.join(', ')}` : ''}</p>
    <div class="card" style="padding:0 14px">${list.map(([nk,e])=>`<div class="list-item" style="display:block">
      <div class="list-title" style="margin-bottom:6px">${escV(e.name)} <span class="small muted">· ${e.count} ${__p(e.count,'dose','doses')}${Object.keys(e.units).length ? ' · ' + Object.keys(e.units).map(u=>u==='ml'?__v('mL'):u==='u'?__('units'):uL(u)).join(', ') : ''}</span></div>
      <select class="di-map" data-nk="${esc(nk)}" aria-label="${__`Import ${escV(e.name)} as`}">${opt(byNorm[nk])}</select></div>`).join('')}</div>
    ${data.ambiguous ? `<p class="small" id="diAmb" style="margin:10px 0 0">${__`${data.ambiguous} ${__p(data.ambiguous,'amount','amounts')} like 1,250 read as thousands (1250). If your file uses a comma for decimals, change ${__p(data.ambiguous,'it','them')} to 1.25 in the file and import again.`}</p>` : ''}
    ${data.ambiguousDec ? `<p class="small" id="diAmbDec" style="margin:10px 0 0">${__`${data.ambiguousDec} ${__p(data.ambiguousDec,'amount','amounts')} like 1,250 read as decimals (1.25), because other amounts in the file use a comma for decimals. If you meant 1250, write ${__p(data.ambiguousDec,'it','them')} without the comma in the file and import again.`}</p>` : ''}
    ${data.ambiguousDot ? `<p class="small" id="diAmbDot" style="margin:10px 0 0">${__`${data.ambiguousDot} ${__p(data.ambiguousDot,'amount','amounts')} like 1.250 read as thousands (1250), because other amounts in the file use a comma for decimals. If you meant 1.25, write ${__p(data.ambiguousDot,'it','them')} as 1,25 in the file and import again.`}</p>` : ''}
    ${data.ambiguousDotDec ? `<p class="small" id="diAmbDotDec" style="margin:10px 0 0">${__`${data.ambiguousDotDec} ${__p(data.ambiguousDotDec,'amount','amounts')} like 1.250 read as decimals (1.25). If you meant 1250, write ${__p(data.ambiguousDotDec,'it','them')} without the point in the file and import again.`}</p>` : ''}
    <p class="small muted" id="diWarn" style="margin:10px 0 0"></p>
    <div class="sheet-actions"><button class="btn btn-block" id="diGo">${__`Import`}</button></div>`;
  const plan = () => {
    const map = {}; document.querySelectorAll('.di-map').forEach(s=>{ map[s.dataset.nk] = s.value; });
    const have = new Set(db.logs.map(l=>`${l.compoundId}|${Math.floor(+new Date(l.date)/6e4)}`));
    const add = [], dup = {n:0}, noConv = Object.create(null);
    for(const r of data.rows){
      const c = map[r.nk] ? db.compounds.find(x=>x.id===map[r.nk]) : null;
      const cid = c ? c.id : 'csv:' + r.nk;
      const k = `${cid}|${Math.floor(+r.date/6e4)}`;
      if(have.has(k)){ dup.n++; continue; }
      const amt = doseImportMg(r, c);
      if(!amt){ noConv[r.name] = (noConv[r.name]||0) + 1; continue; }
      have.add(k);
      const strength = c && c.strength > 0 ? c.strength : null;
      add.push({id:uid(), compoundId:cid, compoundName:c ? c.name : r.name, strength, unit:amt.unit, dose:round(amt.mg, 6),
        volumeMl: strength ? round(amt.mg/strength, 4) : null, date:r.date.toISOString(), site:r.site, notes:r.notes, src:'csv',
        ...(c && isOral(c) ? {piece:c.piece||'tablet'} : {})});
    }
    return {map, add, dup:dup.n, noConv};
  };
  const go = $('#diGo');
  const refresh = () => {
    const p = plan(), n = p.add.length;
    $('#diCount').textContent = n;
    const w = [];
    if(p.dup) w.push(__`${p.dup} already in your log (or repeated in the file at the same minute), skipped.`);
    Object.entries(p.noConv).forEach(([name,k])=>w.push(__`${k} ${escV(name)} ${__p(k,'dose','doses')} can't be converted: amounts in mL or syringe units need a compound with a strength, and IU can't become mg. Link ${__p(k,'it','them')} to a compound in ETS with the right strength and unit.`));
    $('#diWarn').innerHTML = w.join(' ');
    go.textContent = n ? __`Import ${n} ${__p(n,'dose','doses')}` : __('Nothing to import'); go.disabled = !n;
  };
  document.querySelectorAll('.di-map').forEach(s=>s.addEventListener('change', refresh));
  refresh();
  go.addEventListener('click', ()=>{
    const p = plan(); if(!p.add.length) return;
    takeSnapshot(__('CSV dose import'));
    db.logs.push(...p.add);
    db.settings.doseCsvMap = Object.assign({}, db.settings.doseCsvMap||{}, ...Object.entries(p.map).filter(([,id])=>id).map(([nk,id])=>({[nk]:id})));
    save(); closeSheet(); ui.mode = 'inj'; ui.tab = 'history'; ui.histFilter = 'all'; render();
    toast(__`Imported ${p.add.length} ${__p(p.add.length,'dose','doses')}`, {label:__('Undo'), fn:undoSnapshot});
  });
}
const csvCell = v => { const t = v==null ? '' : String(v); return /[",\n\r]/.test(t) || /^[=+\-@\t\r]/.test(t) ? '"' + (/^[=+\-@\t\r]/.test(t) ? "'" : '') + t.replace(/"/g,'""') + '"' : t; };
/* The file is the same in every language: English headings, mg/mcg/IU, a decimal point and the stored site names, so it
   opens in any spreadsheet and imports back whatever the app is set to (the import also takes Russian headings and 2,5). */
function doseCsvText(){
  const byId = {}; db.compounds.forEach(c=>{ byId[c.id] = c; });
  const pad = n => String(n).padStart(2,'0');
  const rows = db.logs.filter(l=>!l.skipped).slice().sort((a,b)=>+new Date(a.date) - +new Date(b.date)).map(l=>{
    const d = new Date(l.date), c = byId[l.compoundId], unit = l.unit || (c && c.unit) || 'mg';
    return [`${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`, c ? c.name : (l.compoundName || ''), round(fromMg(l.dose, unit), 4), uRaw(unit),
      l.volumeMl > 0 ? round(l.volumeMl, 3) : '', l.site || '', l.notes || ''].map(csvCell).join(',');
  });
  return '﻿' + ['Date,Compound,Dose,Unit,Volume (mL),Site,Notes', ...rows].join('\r\n') + '\r\n';
}
async function exportDoseCsv(){
  if(!db.logs.some(l=>!l.skipped)) return toast(__('No doses logged yet.'));
  const text = doseCsvText(), name = `ets-doses-${ymd(new Date())}.csv`;
  const FS = plugin('Filesystem'), Share = plugin('Share');
  if(FS && Share){
    try{
      const r = await FS.writeFile({path:name, data:text, directory:'CACHE', encoding:'utf8'});
      suppressLockOnce();
      await Share.share({title:__('Dose log'), text:__('Dose log (CSV)'), files:[r.uri], dialogTitle:__('Save or send the dose log')});
      return;
    }catch(e){ if(String(e && e.message).match(/cancel/i)) return; }
  }
  if(webApp()){ if(await webSaveFile(new Blob([text], {type:'text/csv'}), name, __('Dose log'))) toast(__('Dose log saved')); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:'text/csv'})); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
/* hand a text file to the share sheet (Android), a save dialog (web app) or a download */
async function shareTextFile(name, text){
  const FS = plugin('Filesystem'), Share = plugin('Share');
  if(FS && Share){
    const r = await FS.writeFile({path:name, data:text, directory:'CACHE', encoding:'utf8'});
    suppressLockOnce();
    try{ await Share.share({title:name, files:[r.uri], dialogTitle:__('Save or send the file')}); }catch(e){ if(!String(e && e.message).match(/cancel/i)) throw e; }
    return;
  }
  if(webApp()){ await webSaveFile(new Blob([text], {type:'text/plain'}), name, name); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:'text/plain'})); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function snapshotInfo(){ try{ const r = await rawGet(SNAP_KEY); if(!r) return null; const o = JSON.parse(r); return o && o.data ? o : null; }catch(e){ return null; } }
async function undoSnapshot(){
  const o = await snapshotInfo(); if(!o) return toast(__('Nothing to undo.'));
  clearTimeout(saveTimer); clearTimeout(wkSaveT); clearTimeout(modeSaveT); wkSaveT = modeSaveT = null; reloading = true;
  await rawSet(STORE_KEY, JSON.stringify(o.data)); await rawSet(SNAP_KEY, '');
  location.reload();
}
/* Replace everything with a parsed backup. Settings that belong to this phone (lock, reminders, band, Google account…) stay. */
function applyBackup(parsed){
  takeSnapshot('restore'); clearBadLog();
  db.compounds = parsed.compounds; db.logs = parsed.logs; db.labs = parsed.labs; db.checkins = parsed.checkins || []; db.programmes = parsed.programmes || []; db.measures = parsed.measures || []; db.weights = parsed.weights || []; db.bps = parsed.bps || []; db.supplies = parsed.supplies || []; db.health = parsed.health || {days:{}};
  db.exercises = parsed.exercises; db.templates = parsed.templates; db.workouts = parsed.workouts; db.activities = parsed.activities; db.assistant = parsed.assistant || null;
  
  db.activeActivity = null; db.activeWorkout = parsed.activeWorkout; ui.draft = null; ui.tplEdit = null; ui.mode = 'inj';
  // these belong to this phone: privacy and security choices, its band, Google account, watch-data link, calendar export
  const PHONE_KEYS = ['lockEnabled','lockAfter','autoBackup','lastBackupAt','lastBackupFile','lastBackupError','reminders','secureScreen','privateNotifs','launcherShare','launcherNames','widgetNames','remindEve','remindAgain',
    'health','hr','gdrive','backupCrypto','purgePlainLocal','purgePlainDrive','calUntil','calSig','calCount','calNudgeOff','installHintOff','usage','usageStats','usageNoticeAt','usageNoticeDone'];
  const local = {}, seeded = !!db.settings.tplSeeded;
  PHONE_KEYS.forEach(k=>{ if(k in db.settings) local[k] = db.settings[k]; });
  const fromBackup = Object.assign({}, parsed.settings); PHONE_KEYS.forEach(k=>{ delete fromBackup[k]; });
  db.settings = Object.assign({}, DEFAULT_SETTINGS, fromBackup, local);
  if(seeded) db.settings.tplSeeded = true;       // an older backup mustn't bring back starter templates you deleted here
  // keep encrypting after restoring an encrypted backup on a new phone (same password); otherwise don't claim
  // encryption this phone has no key for
  if(parsed._crypto && !local.backupCrypto){
    const {pass, salt, iter} = parsed._crypto;
    db.settings.backupCrypto = {salt, iter};
    deriveBackupKey(pass, salt, iter).then(async k=>{ _bkKey = k; await rawSet(BK_KEY_STORE, b64enc(await crypto.subtle.exportKey('raw', k))); }).catch(()=>{});
  } else if(!local.backupCrypto) db.settings.backupCrypto = null;
  if(!parsed.health && db.settings.health){ db.settings.health.lastSync = null; db.settings.health.syncedTypes = []; }
  migrate(); save(); closeSheet(); ui.tab='today'; render(); toast(__('Backup restored'), {label:__('Undo'), fn:undoSnapshot});
  if(I18N.pref !== langPref()) setTimeout(()=>{ if(I18N.setPref(langPref())){ clearTimeout(saveTimer); Promise.resolve(rawSet(STORE_KEY, JSON.stringify(db))).then(()=>location.reload()); } }, 1500);   // the backup's language
  
}
function openImport(){
  openSheet(`<h2>${__`Restore backup`}</h2>
    <p class="small muted" style="margin-top:-6px">${__`Restoring replaces everything currently in the app.`}</p>
    <div class="field"><label for="impFile">${__`Backup file`}</label><input id="impFile" type="file" accept="application/json,.json,text/plain"></div>
    <div class="field"><label for="impText">${__`Or paste backup text`}</label><textarea id="impText" style="font-family:monospace; font-size:0.75rem"></textarea></div>
    <div class="calc" id="impInfo"></div>
    <button class="btn btn-block" id="impGo" disabled>${__`Replace my data with this backup`}</button>
    <div class="form-err" id="impErr" role="alert"></div><div id="impUndo"></div>`);
  snapshotInfo().then(o=>{ const b = $('#impUndo'); if(!o || !b) return;
    b.innerHTML = `<button type="button" class="btn btn-outline btn-block" style="margin-top:14px" id="impUndoBtn">${__`Undo the last ${escV(o.what)} (${escV(fmtShort(o.at))} ${escV(fmtTime(o.at))})`}</button>`;
    $('#impUndoBtn').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to go back'), undoSnapshot)); });
  let parsed = null, seq = 0;
  const check = async text => {
    const mine = ++seq;
    parsed = null; $('#impGo').disabled = true; $('#impErr').textContent=''; $('#impInfo').innerHTML='';
    if(!text.trim()) return;
    try{
      const p = await readBackupText(text, $('#impInfo'));
      if(mine !== seq || !$('#impInfo')) return;
      parsed = p; $('#impInfo').innerHTML = backupSummary(parsed); $('#impGo').disabled = false;
    }
    catch(e){ if(mine === seq && $('#impErr')) $('#impErr').textContent = __('That is not an Enhanced Training Studio backup. Check you copied all of it.'); }
  };
  $('#impText').addEventListener('input', e=>check(e.target.value));
  $('#impFile').addEventListener('change', e=>{
    const file = e.target.files[0]; if(!file) return;
    // a backup with photos can be tens of MB: read it, but don't show it in the text box
    const r = new FileReader(); r.onload = ()=>{ const t = String(r.result); $('#impText').value = t.length > 2e6 ? '' : t; check(t); }; r.readAsText(file);
  });
  $('#impGo').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to replace all data'), ()=>applyBackup(parsed)));
}

/* ================= Google account: backups in Google Drive =================
   Backups go to the app's private folder in your Drive (hidden in the Drive app; only this app reads it). */
function gdPlugin(){ return plugin('GoogleDrive'); }
function gdCfg(){ return db.settings.gdrive || (db.settings.gdrive = {email:null, name:null, auto:true, lastAt:null, lastError:null}); }
const gd = { busy:false };
async function gdSignIn(){
  const G = gdPlugin(); if(!G) return toast(__('Google sign-in works in the Android app.'));
  if(gd.signing) return; gd.signing = true;
  suppressLockOnce();
  try{
    const r = await G.signIn();
    const c = gdCfg(); c.email = r.email || c.email || __('Google account'); c.name = r.name || ''; c.lastError = null; c.needsSignIn = false; save(); render();
    toast(__`Signed in as ${c.email}`);
    gdBackup(false, true);
  }catch(e){ if(e && e.code!=='cancelled') toast(e && e.message || __('Google sign-in failed')); }
  finally{ gd.signing = false; }
}
async function gdSignOut(){
  const G = gdPlugin(), c = gdCfg();
  let revokeFailed = false;
  if(G) try{ const r = await G.signOut({email:c.email}); revokeFailed = !!(r && r.revoked === false && c.email); }catch(e){}
  c.email = null; c.name = null; c.lastAt = null; c.lastError = null; c.needsSignIn = false; save(); render();
  toast(revokeFailed ? __('Signed out on this phone. To remove the app’s Google access too, go to your Google account > Security > Third-party apps.') : __('Signed out of Google'));
}
/* manual: show toasts. Otherwise only runs when auto is on and the last Drive backup is over 20 hours old. */
async function gdBackup(manual, force){
  const G = gdPlugin(), c = gdCfg();
  if(!G || !c.email || gd.busy) return false;
  if(!manual && badLog && badLog.kind==='damaged') return false;
  if(!manual && !force && (c.auto===false || (c.lastAt && Date.now() - new Date(c.lastAt) < 20*3600e3))) return false;
  gd.busy = true; if(manual) render();
  try{
    const stamp = new Date(); const name = `ets-backup-${ymd(stamp)}-${String(stamp.getHours()).padStart(2,'0')}${String(stamp.getMinutes()).padStart(2,'0')}.json`;
    if(manual) suppressLockOnce();
    const purge = !!(db.settings.backupCrypto && db.settings.purgePlainDrive);      // keep only this encrypted copy
    await G.upload({name, data: await backupPayload(), keep: purge ? 1 : 10, interactive: !!manual});
    if(purge) db.settings.purgePlainDrive = false;
    c.lastAt = stamp.toISOString(); db.settings.lastBackupAt = c.lastAt; if(!isNative || !db.settings.autoBackup) db.settings.lastBackupFile = __("Google Drive"); c.lastError = null; c.needsSignIn = false; persistQuiet();
    if(manual) toast(__('Backed up to Google Drive'));
    return true;
  }catch(e){
    c.lastError = (e && e.message) || __('Backup failed'); if(e && e.code==='consent') c.needsSignIn = true; persistQuiet();
    if(manual) toast(c.lastError);
    return false;
  }finally{ gd.busy = false; if(ui.tab==='app' && !sheetOpen) render(); }
}
async function gdOpenRestore(){
  const G = gdPlugin(); if(!G) return;
  openSheet(`<h2>${__`Restore from Google Drive`}</h2>
    <p class="small muted" style="margin-top:-6px">${__`Pick a backup. Restoring replaces everything currently in the app.`}</p>
    <div class="card" style="padding:0 14px" id="gdList"><div class="empty small">${__`Loading backups…`}</div></div>
    <div class="calc" id="gdInfo"></div><div class="form-err" id="gdErr" role="alert"></div>`);
  try{
    suppressLockOnce();
    const r = await G.list({interactive:true});
    const files = r.files || [];
    const box = $('#gdList'); if(!box) return;
    box.innerHTML = files.length ? files.map(f=>`<button type="button" class="list-item tap-row" data-gdfile="${esc(f.id)}" style="width:100%; text-align:left; background:none; border-left:0; border-right:0; border-top:0">
        <div class="list-main"><div class="list-title">${escV(fmtDate(f.modifiedTime))} ${escV(fmtTime(f.modifiedTime))}</div><div class="list-sub">${f.size ? Math.round(f.size/1024).toLocaleString(LOC)+__(' KB') : ''}</div></div>
        <svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></button>`).join('')
      : `<div class="empty small">${__`No backups in Google Drive yet.`}</div>`;
    let pick = 0;
    box.querySelectorAll('[data-gdfile]').forEach(b=>b.addEventListener('click', async ()=>{
      const mine = ++pick;
      box.querySelectorAll('[data-gdfile]').forEach(x=>x.classList.toggle('picked', x===b));
      $('#gdErr').textContent = ''; $('#gdInfo').textContent = __('Downloading…');
      try{
        const d = await G.download({id:b.dataset.gdfile});
        if(mine !== pick) return;                      // a newer choice is loading
        const parsed = await readBackupText(d.data, $('#gdInfo'));
        if(mine !== pick) return;
        $('#gdInfo').innerHTML = backupSummary(parsed) + `<button class="btn btn-block" id="gdGo" style="margin-top:10px">${__`Replace my data with this backup`}</button>`;
        $('#gdGo').addEventListener('click', e=>armButton(e.currentTarget, __('Tap again to replace all data'), ()=>applyBackup(parsed)));
      }catch(e){ if(mine !== pick) return; $('#gdInfo').textContent = ''; $('#gdErr').textContent = nMsg(e) || __('Couldn\u2019t read that backup.'); }
    }));
  }catch(e){ const box = $('#gdList'); if(box) box.innerHTML = ''; const er = $('#gdErr'); if(er) er.textContent = nMsg(e) || __('Couldn’t reach Google Drive.'); }
}
function renderGoogleCard(){
  const G = gdPlugin(), c = gdCfg();
  let html = `<div class="section-label">${__`Google account`}</div><div class="card">`;
  if(!G) return html + `<p class="small muted" style="margin:0">${__`Sign in with Google to back everything up to your Google Drive. Available in the Android app.`}</p></div>`;
  if(!c.email) return html + `<p class="small" style="margin:0 0 12px">${EDITION === 'free' ? __`Sign in to back up your protocol and settings to a private folder in your Google Drive, and restore it on a new phone.` : __`Sign in to back up everything (protocol, training, labs, health, settings) to a private folder in your Google Drive, and restore it on a new phone.`}</p>
    <button class="btn btn-block" data-action="gd-signin">${__`Sign in with Google`}</button></div>`;
  html += `<div class="kv"><span>${__`Signed in`}</span><span>${escV(c.email)}</span></div>
    <div class="kv"><span>${__`Last Drive backup`}</span><span>${c.lastAt ? escV(fmtDate(c.lastAt)+' '+fmtTime(c.lastAt)) : __('Not yet')}</span></div>
    ${c.needsSignIn ? `<div class="form-err" style="margin:6px 0 0">${__`Google needs you to sign in again.`}</div><button class="btn btn-block" data-action="gd-signin" style="margin-top:8px">${__`Sign in again`}</button>`
      : c.lastError ? `<div class="form-err" style="margin:6px 0 0">${escV(c.lastError)}</div>` : ''}
    <div class="switch-row" style="border-top:1px solid var(--hair); margin-top:8px"><div><div class="list-title">${__`Daily backup to Google Drive`}</div><div class="list-sub">${__`Once a day when the app is open. The 10 newest are kept.`}</div></div>
      <label class="switch"><input type="checkbox" id="setGdAuto" ${c.auto!==false?'checked':''} aria-label="${__`Daily backup to Google Drive`}"><span></span></label></div>
    <div class="btn-row" style="margin-top:10px"><button class="btn" data-action="gd-backup" ${gd.busy?'disabled':''}>${gd.busy?__('Backing up…'):__('Back up now')}</button><button class="btn btn-outline" data-action="gd-restore">${__`Restore`}</button></div>
    <button class="btn btn-outline btn-block" data-action="gd-signout" style="margin-top:10px">${__`Sign out`}</button></div>`;
  return html;
}

/* ================= App lock (Android) =================
   Uses the phone's own fingerprint / face / screen lock through the AppLock native plugin. */
/* shell: locked since the app started, so nothing of the log has been drawn yet (render() waits for the unlock) */
const lock = { locked:false, authing:false, pausedAt:null, lastAuth:0, suppressUntil:0, skipNext:false, shell:false, pending:[] };
function lockPlugin(){ return plugin('AppLock'); }
function lockOn(){ return !!(isNative && db.settings.lockEnabled && lockPlugin()); }
function showLock(){
  if(lock.locked) return;
  lock.locked = true;
  $('#lockScreen').hidden = false;
  // everything behind the lock is unreachable, including by screen readers and keyboard: the app, any open sheet, toasts
  ['#app','#sheetRoot','#toast'].forEach(q=>{ const el = $(q); if(el){ el.setAttribute('aria-hidden','true'); el.inert = true; } });
}
function hideLock(){
  lock.locked = false;
  $('#lockScreen').hidden = true;
  ['#app','#sheetRoot','#toast'].forEach(q=>{ const el = $(q); if(el){ el.removeAttribute('aria-hidden'); el.inert = false; } });
  if(lock.shell){ lock.shell = false; render(); }        // first unlock since the app started: draw the app now
  lock.pending.splice(0).forEach(fn=>{ try{ fn(); }catch(e){} });
}
/* One biometric attempt at a time. Leaving the app mid-prompt can leave the native call hanging
   (no success or error ever arrives), so every attempt has an id and a stale one is cancelled and replaced. */
async function unlock(force){
  const L = lockPlugin();
  if(!L){ hideLock(); return; }
  if(lock.authing && !force) return;
  if(lock.authing && L.cancel) L.cancel().catch(()=>{});
  const id = lock.attempt = (lock.attempt||0) + 1;
  lock.authing = true; lock.authStart = Date.now(); $('#lockMsg').textContent = '';
  try{
    await L.authenticate({title:__('Unlock Enhanced Training Studio'), subtitle:__('Use your fingerprint, face or screen lock')});
    hideLock();                                   // a success always counts, even from an older attempt
  }catch(e){
    if(id !== lock.attempt) return;               // superseded attempt: ignore its error
    const code = String(e && e.code || ''), msg = String(e && e.message || '');
    // 10 = cancelled by user, 13 = negative button, 5 = cancelled by system
    $('#lockMsg').textContent = ['5','10','13'].includes(code) || /cancel/i.test(msg) ? '' : (I18N.native(msg) || __('Couldn’t unlock. Try again.'));
  }finally{
    if(id === lock.attempt){ lock.authing = false; lock.lastAuth = Date.now(); }
  }
}
/* Opening the file picker, share sheet or Android settings leaves the app briefly — don't lock for that. It covers
   the next time the app goes to the background, if that's within 30 seconds (the picker opens straight away), and is
   used up by that pause: a picker that never left the app can't leave the lock off for long, and the pause after
   coming back locks as usual. */
const LOCK_SKIP_MS = 30000;
function suppressLockOnce(){ lock.suppressUntil = Date.now() + LOCK_SKIP_MS; }
const ACTIVITY_LOCK_MS = 15*60000;   // during a run: lock only after 15 minutes away, not on every glance
function onAppPause(){
  flushPending();
  
  lock.pausedAt = Date.now();
  lock.skipNext = Date.now() <= lock.suppressUntil; lock.suppressUntil = 0;     // used up by this pause either way
  if(db.activeActivity) return;
  if(lockOn() && !lock.authing && (db.settings.lockAfter||0)===0 && !lock.skipNext) showLock();
}
function onAppResume(){
  const skip = lock.skipNext; lock.skipNext = false;
  if(!lockOn()) return;
  if(db.activeActivity && !lock.locked){
    if(lock.pausedAt && Date.now() - lock.pausedAt >= ACTIVITY_LOCK_MS && !lock.authing && !skip){ showLock(); unlock(); }
    return;
  }
  if(lock.locked){
    // Back on the lock screen: ask again. The PIN/pattern screen itself pauses and resumes the app,
    // so give a running attempt a moment to report before treating it as abandoned.
    clearTimeout(lock.resumeT);
    lock.resumeT = setTimeout(()=>{
      if(!lock.locked) return;
      if(!lock.authing) unlock();
      else unlock(true);
    }, lock.authing ? 1200 : 250);
    return;
  }
  if(lock.authing || Date.now() - lock.lastAuth < 2000) return;
  if(skip) return;
  const away = lock.pausedAt ? Date.now() - lock.pausedAt : Infinity;
  if(away >= (db.settings.lockAfter||0)*60000){ showLock(); unlock(); }
}
async function setLockEnabled(on){
  const L = lockPlugin();
  if(!L){ db.settings.lockEnabled = false; render(); return; }
  if(on){
    let ok = false;
    try{
      const a = await L.isAvailable();
      if(!a.available){
        render();
        return toast(a.reason==='none_enrolled' || a.reason==='unavailable'
          ? __('Set up a screen lock or fingerprint in Android Settings first.')
          : __('This phone can’t use fingerprint or screen-lock unlocking.'));
      }
      lock.authing = true;
      await L.authenticate({title:__('Turn on app lock'), subtitle:__('Confirm it’s you')});
      ok = true;
    }catch(e){ /* cancelled */ }
    finally{ lock.authing = false; lock.lastAuth = Date.now(); }
    if(!ok){ render(); return; }
    db.settings.lockEnabled = true;
    save(); applySecureScreen(); render(); toast(__('App lock on'));
  } else {
    let ok = false;
    try{ lock.authing = true; await L.authenticate({title:__('Turn off app lock'), subtitle:__('Confirm it’s you')}); ok = true; }
    catch(e){} finally{ lock.authing = false; lock.lastAuth = Date.now(); }
    if(!ok){ render(); return; }
    db.settings.lockEnabled = false;
    save(); applySecureScreen(); render(); toast(__('App lock off'));
  }
}

/* ================= Doctor report (PDF) ================= */
function loadScript(src){
  return new Promise((res, rej)=>{
    if(document.querySelector(`script[data-src="${esc(src)}"]`)) return res();
    const s = document.createElement('script'); s.src = src; s.dataset.src = src;
    s.onload = ()=>res(); s.onerror = ()=>rej(new Error(__('Could not load ') + src));
    document.head.appendChild(s);
  });
}
async function loadJsPdf(){
  if(!(window.jspdf && window.jspdf.jsPDF)) await loadScript('vendor/jspdf.umd.min.js');
  if(!window.jspdf.jsPDF.API.autoTable) await loadScript('vendor/jspdf.plugin.autotable.min.js');
  if(I18N.lang !== 'en') await loadPdfFonts(window.jspdf.jsPDF);
  return window.jspdf.jsPDF;
}
/* jsPDF's built-in fonts have no Cyrillic: the report in another language uses IBM Plex Sans (fonts/pdf), fetched
   only when a report is made. If it can't be loaded the report falls back to the built-in font. */
let PDF_FONT = 'helvetica';
async function loadPdfFonts(jsPDF){
  if(PDF_FONT !== 'helvetica') return;
  try{
    const b64 = async f => { const r = await fetch('fonts/pdf/' + f); if(!r.ok) throw new Error(f); const u = new Uint8Array(await r.arrayBuffer()); let o = ''; for(let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(o); };
    const [reg, bold] = await Promise.all([b64('IBMPlexSans-Regular.ttf'), b64('IBMPlexSans-Bold.ttf')]);
    jsPDF.API.events.push(['addFonts', function(){
      this.addFileToVFS('IBMPlexSans-Regular.ttf', reg); this.addFont('IBMPlexSans-Regular.ttf', 'PlexSans', 'normal');
      this.addFileToVFS('IBMPlexSans-Bold.ttf', bold); this.addFont('IBMPlexSans-Bold.ttf', 'PlexSans', 'bold');
    }]);
    PDF_FONT = 'PlexSans';
  }catch(e){}
}
function openReportSheet(){
  const s = db.settings;
  const periods = [[3,__('3 months')],[6,__('6 months')],[12,__('12 months')],[0,__('Everything')]];
  const pm = s.reportMonths==null ? 6 : s.reportMonths;
  openSheet(`<h2>${__`Doctor report`}</h2>
    <p class="small muted" style="margin-top:-8px">${__`A PDF summary of your regimen, doses${premiumOn() ? __(', blood tests') : ''} and estimated levels. It's made on ${thisDev()}; you choose where to send it.`}</p>
    <div class="field"><span class="field-label">${__`Period`}</span>${segHtml('rPeriod', periods.map(([v,l])=>[String(v), l]), String(pm))}</div>
    <div class="field"><label for="rName">${__`Name on report (optional)`}</label><input id="rName" autocomplete="name" value="${esc(s.reportName||'')}" placeholder="${__`Your name`}"></div>
    <div class="field"><span class="field-label">${__`Include`}</span>
      <label class="switch-row"><span>${__`Estimated levels charts`}</span><span class="switch"><input type="checkbox" id="rCharts" ${s.reportCharts!==false?'checked':''}><span></span></span></label>
      <label class="switch-row"><span>${__`Full dose log`}</span><span class="switch"><input type="checkbox" id="rLog" ${s.reportLog!==false?'checked':''}><span></span></span></label>
      <label class="switch-row"><span>${__`Notes on doses`}</span><span class="switch"><input type="checkbox" id="rNotes" ${s.reportNotes?'checked':''}><span></span></span></label>
      ${(db.checkins||[]).length ? `<label class="switch-row"><span>${__`How I felt (check-ins)`}</span><span class="switch"><input type="checkbox" id="rFeel" ${s.reportFeel!==false?'checked':''}><span></span></span></label>` : ''}
      ${''}
      ${''}
    </div>
    <div class="sheet-actions"><button class="btn btn-block" id="rGo">${__`Create PDF`}</button><div class="form-err" id="rErr" role="alert" style="margin-top:6px; min-height:0"></div></div>
    `);
  bindSeg('rPeriod', ()=>{});
  $('#rGo').addEventListener('click', async ()=>{
    const btn = $('#rGo'), err = $('#rErr'); err.textContent = '';
    const opts = { months: +segVal('rPeriod'), name: $('#rName').value.trim(), charts: $('#rCharts').checked, log: $('#rLog').checked, notes: $('#rNotes').checked, health: !!($('#rHealth') && $('#rHealth').checked), feel: !!($('#rFeel') && $('#rFeel').checked), bp: !!($('#rBp') && $('#rBp').checked) };
    Object.assign(db.settings, {reportMonths:opts.months, reportName:opts.name, reportCharts:opts.charts, reportLog:opts.log, reportNotes:opts.notes, reportHealth:opts.health, ...($('#rFeel') ? {reportFeel:opts.feel} : {}), ...($('#rBp') ? {reportBp:opts.bp} : {})});
    save();
    btn.disabled = true; btn.textContent = __('Creating…');
    try{
      const jsPDF = await loadJsPdf();
      const doc = buildReport(jsPDF, opts);
      await deliverPdf(doc, `ets-doctor-report-${ymd(new Date())}.pdf`);
      closeSheet();
    }catch(e){
      err.textContent = __('Couldn’t create the report: ') + (e && e.message || e);
    }finally{
      if(btn.isConnected){ btn.disabled = false; btn.textContent = __('Create PDF'); }
    }
  });
}
async function deliverPdf(doc, name){
  const FS = plugin('Filesystem'), Share = plugin('Share');
  if(FS && Share){
    const b64 = doc.output('datauristring').split(',')[1];
    const r = await FS.writeFile({path:name, data:b64, directory:'CACHE'});
    suppressLockOnce();
    try{ await Share.share({title:__('Doctor report'), files:[r.uri], dialogTitle:__('Send or save report')}); }
    catch(e){ if(!/cancel/i.test(String(e && e.message))) throw e; }
    return;
  }
  if(webApp()){ await webSaveFile(doc.output('blob'), name, __('Doctor report')); return; }
  // browser: open the PDF in a new tab (downloads may be blocked)
  const url = URL.createObjectURL(doc.output('blob'));
  const w = window.open(url, '_blank');
  if(!w) doc.save(name);
}

/* Report content. Pure: reads db, draws into a jsPDF document. */
function reportData(months){
  const now = new Date();
  const end = now;
  let start;
  if(months>0){ start = new Date(now); start.setMonth(start.getMonth()-months); start = dayStart(start); }
  else {
    const ts = [...db.logs.map(l=>+new Date(l.date)), ...db.labs.map(r=>+parseYmd(r.date)), ...db.compounds.map(c=>+new Date(c.createdAt||now))];
    start = dayStart(ts.length ? Math.min(...ts) : now);
  }
  const inRange = d => { const t = new Date(d); return t >= start && t <= end; };
  const logs = db.logs.filter(l=>inRange(l.date)).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const labs = premiumOn() ? db.labs.filter(r=>inRange(parseYmd(r.date))) : [];     // blood tests are part of the full app (a restored backup can bring some into the free one)
  const adherence = db.compounds.filter(hasSchedule).map(c=>{
    const tl = timeline(c, start, dayStart(now)).filter(t=>t.day <= dayStart(now));
    const n = st => tl.filter(t=>t.status===st).length;
    const taken = n('taken'), skipped = n('skipped'), missed = n('missed'), due = n('due');
    const sched = taken + skipped + missed;
    const ds = logs.filter(l=>l.compoundId===c.id && !l.skipped).map(l=>+new Date(l.date));
    const gaps = ds.slice(1).map((t,i)=>(t-ds[i])/DAY);
    return {c, sched, taken, skipped, missed, due, pct: sched ? Math.round(taken/sched*100) : null,
            avgGap: gaps.length ? round(gaps.reduce((a,b)=>a+b,0)/gaps.length, 1) : null, count: ds.length};
  });
  return {start, end, logs, labs, adherence};
}
function buildReport(jsPDF, opts){
  const D = reportData(opts.months);
  // compressed: text and tables deflate to a fraction, and the charts go in as JPEG (an uncompressed 1800×600 PNG per
  // chart made a 3-month report about 9 MB)
  const doc = new jsPDF({unit:'mm', format:'a4', compress:true});
  const W = 210, M = 16, CW = W - 2*M;
  const INK = [26,28,30], MUTED = [98,102,106], SIG = [200,64,27], HAIR = [207,205,196], PAPER = [242,241,236];
  const at = (o)=> doc.autoTable(o);
  let y = M;
  const fmtD = d => noYearWord(new Date(d).toLocaleDateString(LOC, {day:'numeric', month:'short', year:'numeric'}));
  const ensure = h => { if(y + h > 297 - 18){ doc.addPage(); y = M; } };
  const heading = (t)=>{
    ensure(14);
    doc.setFont(PDF_FONT,'bold'); doc.setFontSize(8.5); doc.setTextColor(...MUTED);
    doc.text(t.toUpperCase(), M, y+4, {charSpace:0.6});
    doc.setDrawColor(...HAIR); doc.setLineWidth(0.3); doc.line(M, y+6, M+CW, y+6);
    y += 10;
  };
  const para = (t, size=9, color=INK)=>{
    doc.setFont(PDF_FONT,'normal'); doc.setFontSize(size); doc.setTextColor(...color);
    const lines = doc.splitTextToSize(t, CW);
    ensure(lines.length*size*0.42 + 2);
    doc.text(lines, M, y+3.2); y += lines.length*size*0.42 + 2.5;
  };
  const tableBase = {
    margin:{left:M, right:M, bottom:18}, theme:'plain',
    styles:{font:PDF_FONT, fontSize:8.2, textColor:INK, cellPadding:{top:1.6,bottom:1.6,left:2,right:2}, lineColor:HAIR, lineWidth:{bottom:0.2}},
    headStyles:{fontStyle:'bold', textColor:MUTED, fontSize:7.2, lineColor:INK, lineWidth:{bottom:0.4}},
  };

  // ---- title block
  doc.setFillColor(...PAPER); doc.rect(0,0,W,40,'F');
  doc.setFont(PDF_FONT,'bold'); doc.setFontSize(20); doc.setTextColor(...INK);
  doc.text(D.labs.length ? __('Protocol & blood test report') : __('Protocol report'), M, 20);
  doc.setFont(PDF_FONT,'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUTED);
  const who = opts.name ? `${opts.name}  ·  ` : '';
  doc.text(__`${who}Period ${fmtD(D.start)} – ${fmtD(D.end)}  ·  Generated ${fmtD(new Date())}`, M, 28);
  doc.setDrawColor(...INK); doc.setLineWidth(0.6); doc.line(M, 34, W-M, 34);
  y = 44;

  // ---- summary
  heading(__('Summary'));
  const taken = D.logs.filter(l=>!l.skipped).length;
  const allSched = D.adherence.reduce((a,x)=>a+x.sched,0), allTaken = D.adherence.reduce((a,x)=>a+x.taken,0);
  const tests = labTests().filter(t=>t.date >= ymd(D.start) && t.date <= ymd(D.end));    // by date, like the table below
  const lastTest = tests[tests.length-1];
  const summary = [
    [__('Compounds'), (()=>{ const fin = c=>{ const cy = cycleState(c); return cy && cy.state==='done'; };
      const cs = db.compounds.filter(inProtocol);
      const nAct = cs.filter(c=>!currentPause(c) && !fin(c)).length, nP = cs.filter(c=>currentPause(c) && !fin(c)).length, nF = cs.filter(fin).length;
      return __`${nAct} active${nP ? __`, ${nP} paused` : ''}${nF ? __`, ${nF} finished cycle${nF===1?'':'s'}` : ''}`; })()],
    [__('Doses logged'), String(taken)],
    [__('Doses taken as scheduled'), allSched ? __`${Math.round(allTaken/allSched*100)}% (${allTaken} of ${allSched})` : '—'],
    [__('Blood tests'), tests.length ? __`${tests.length} in period${lastTest ? __`, latest ${fmtD(lastTest.at)}${labTimingText(lastTest.at) ? ' (' + labTimingText(lastTest.at) + ')' : ''}` : ''}` : __('None in period')],
  ];
  if(!premiumOn()) summary.pop();          // no blood tests row in the free edition
  at({...tableBase, startY:y, body:summary, columnStyles:{0:{textColor:MUTED, cellWidth:52}}, styles:{...tableBase.styles, fontSize:9}});
  y = doc.lastAutoTable.finalY + 6;

  // ---- current regimen
  heading(__('Current regimen'));
  const reg = db.compounds.filter(inProtocol).map(c=>{
    const notes = [];
    const cyr = cycleState(c); if(cyr) notes.push(__`${cyr.state==='done' ? __('Cycle finished') : cyr.state==='before' ? __('Cycle planned') : __('Cycle')}: ${cycleLengthText(c.cycle)}, ${fmtD(parseYmd(cyr.start))} to ${fmtD(parseYmd(cyr.lastDay))}`);
    const pz = currentPause(c); if(pz) notes.push(__`Paused since ${fmtD(parseYmd(pz.from))}${pz.to?__` until ${fmtD(parseYmd(pz.to))}`:''}`);
    const nx = nextDoseChange(c); if(nx) notes.push(__`${fmtAmt(nx.dose,c.unit)} from ${fmtD(parseYmd(nx.from))}`);
    if(c.blend) notes.push(__`Blend: ${c.blend.map(p=>`${__v(p.name)} ${__n(round(p.amt, 3))} ${isPowder(c) ? sU(c) : sU(c)+'/'+__v('mL')}${p.halfLife ? __` (half-life ${p.halfLife} d)` : ''}`).join(', ')}`);
    else if(c.halfLife) notes.push(__`Half-life ${c.halfLife} d (entered)`);
    if(isOral(c) && c.supplement) notes.unshift(__('Supplement'));
    const strength = (c.form==='powder' && c.powderMg ? __`${c.powderMg} ${sU(c)} + ${c.waterMl} mL water (${round(c.strength,3)} ${sU(c)}/mL)` : strengthText(c)) + (labTested(c) ? __`\nLab-tested (label ${labAmountText(c, labTested(c).label)})` : '');
    const pv = plannedVol(c);
    const per = isOral(c) ? (pv ? `\n${takeText(c, pv)}` : '') : pv ? __`\n${round(pv,2)} mL${scaleFor(c, pv).units ? ` / ${unitsText(c, pv, true)}` : ''}` : '';
    return [__v(c.name), strength, c.dosePerInj ? `${fmtAmt(c.dosePerInj,c.unit)}${per}` : '—',
            scheduleLabel(c), routeLabel(c), notes.join('\n')];
  });
  at({...tableBase, startY:y, head:[[__('Compound'),__('Strength'),__('Dose'),__('Schedule'),__('Route'),__('Notes')]], body:reg.length?reg:[[__('No compounds'),'','','','','']],
      columnStyles:{0:{fontStyle:'bold', cellWidth:28}, 1:{cellWidth:32}, 2:{cellWidth:27}, 4:{cellWidth: I18N.lang==='en' ? 13 : 19}}});
  y = doc.lastAutoTable.finalY + 6;

  // dose changes and pauses in period
  const changes = [];
  db.compounds.forEach(c=>{
    (c.doseHistory||[]).slice().sort((a,b)=>a.from<b.from?-1:1).forEach((e,i,arr)=>{
      if(i===0) return;
      const d = parseYmd(e.from); if(d < D.start) return;
      changes.push([+d, __v(c.name), __`Dose ${fmtAmt(arr[i-1].dose,c.unit)} to ${fmtAmt(e.dose,c.unit)}${d>new Date()?__(' (planned)'):''}`]);
    });
    (c.pauses||[]).forEach(p=>{
      const d = parseYmd(p.from); if(p.to && parseYmd(p.to) < D.start) return;
      changes.push([+d, __v(c.name), __`Paused${p.to?__` until ${fmtD(parseYmd(p.to))}`:''}`]);
    });
  });
  if(changes.length){
    heading(__('Dose changes and pauses'));
    at({...tableBase, startY:y, head:[[__('Date'),__('Compound'),__('Change')]], body:changes.sort((a,b)=>a[0]-b[0]).map(([t, ...r])=>[fmtD(new Date(t)), ...r]), columnStyles:{0:{cellWidth:28}, 1:{cellWidth:36}}});
    y = doc.lastAutoTable.finalY + 6;
  }

  // ---- adherence
  if(D.adherence.length){
    heading(__('Adherence'));
    at({...tableBase, startY:y, head:[[__('Compound'),__('Scheduled'),__('Taken'),__('Skipped'),__('Missed'),__('Taken %'),__('Avg days between doses')]],
      body:D.adherence.map(a=>[__v(a.c.name), a.sched, a.taken, a.skipped, a.missed, a.pct==null?'—':a.pct+'%', a.avgGap==null?'—':__n(a.avgGap)]),
      columnStyles:{0:{fontStyle:'bold'}, 1:{halign:'right'}, 2:{halign:'right'}, 3:{halign:'right'}, 4:{halign:'right'}, 5:{halign:'right'}, 6:{halign:'right'}},
      didParseCell: h=>{ if(h.section==='body' && h.column.index===4 && +h.cell.raw>0) h.cell.styles.textColor = SIG; }});
    y = doc.lastAutoTable.finalY + 2;
    para(__('Scheduled doses are counted from the schedule entered in the app. A dose logged up to a day early counts for that scheduled day.'), 7.5, MUTED);
    y += 3;
  }

  // ---- levels charts
  if(opts.charts){
    const hl = db.compounds.filter(c=>hasLevels(c) && db.logs.some(l=>l.compoundId===c.id && !l.skipped));
    if(hl.length){
      ensure(10 + CW*300/900 + 18);   // keep the heading with the first chart
      heading(__('Estimated levels'));
      const weeks = Math.min(52, Math.max(4, Math.ceil((D.end - D.start)/(7*DAY))));
      const light = {'--card':'#FFFFFF','--grid':'#E3E1DA','--muted':'#62666A','--text':'#1A1C1E','--signal':'#C8401B'};
      hl.forEach(c=>{
        const cv = document.createElement('canvas');
        // 900×300 at 2× (about 280 dpi across the page): sharp in print. paintLevels fills the white card first, so
        // the JPEG has no transparency to lose.
        const cs = paintLevels(cv, c, weeks, 900, 300, 2, n=>light[n]||'#000', 'Helvetica, Arial, sans-serif');
        const img = cv.toDataURL('image/jpeg', 0.85);
        const h = CW * 300/900;
        ensure(h + 16);
        doc.setFont(PDF_FONT,'bold'); doc.setFontSize(9); doc.setTextColor(...INK);
        doc.text(c.blend ? __`${c.name}  ·  blend (${(levelParts(c)||[]).map(p=>__`${p.name} ${p.hl} d`).join(', ')})` : __`${c.name}  ·  half-life ${c.halfLife} d`, M, y+3); y += 5;
        doc.addImage(img, 'JPEG', M, y, CW, h); y += h + 2;
        if(cs.cal && cs.cal.ok) para(calibText(cs.S, cs.cal) + __(' Right axis: estimated level.'), 7.8, INK);
        cs.marks.forEach(mk=>{
          const k = mk.tst.key;
          para(__`Blood test ${fmtD(mk.tst.at)}: ${labTimingText(mk.tst.at, c) || __('no dose logged before it')}${mk.v!=null?__`, est. ${fmtEst(mk.v, c.unit)} remaining`:''}${k?`, ${__v(k.marker)} ${labValueText(k)} ${__v(k.unit||'')}${k.flag?' ('+flagL(k.flag)+')':''}`:''}.`, 7.8, INK);
        });
        y += 3;
      });
      para(__('Estimated amount remaining from logged doses and the half-life entered in the app; not a measured blood level. Dashed line = planned doses.') + (premiumOn() ? __(' Squares = blood tests.') : ''), 7.5, MUTED);
      y += 3;
    }
  }

  // ---- blood tests
  if(D.labs.length){
    heading(__('Blood tests'));
    const allDates = [...new Set(D.labs.map(r=>r.date))].sort().reverse();
    const order = ['Total testosterone','Free testosterone','SHBG','Oestradiol (E2)','LH','FSH','Prolactin','PSA','Haematocrit','Haemoglobin'];
    // one row per test and unit: a result in a different unit gets its own row rather than sharing a column label
    const uKey = r => `${r.marker}\u0000${String(r.unit||'').trim()}`;
    const rowKeys = [...new Set(D.labs.map(uKey))].sort((a,b)=>{
      const [ma] = a.split('\u0000'), [mb] = b.split('\u0000'), ia = order.indexOf(ma), ib = order.indexOf(mb);
      return (ia<0?99:ia)-(ib<0?99:ib) || a.localeCompare(b);
    });
    const cellOf = (k, d)=>{ const r = D.labs.find(x=>uKey(x)===k && x.date===d); return r ? `${labValueText(r)}${r.flag?' '+flagL(r.flag):''}` : ''; };
    const rangeOf = k => { const r = D.labs.filter(x=>uKey(x)===k && x.refText).sort((a,b)=>a.date<b.date?1:-1)[0]; return r ? r.refText : ''; };
    // five test dates per table, newest first; every date in the period is included
    for(let p = 0; p < allDates.length; p += 5){
      const dates = allDates.slice(p, p + 5);
      if(p) { para(__`Blood tests (continued, ${p+1}\u2013${p+dates.length} of ${allDates.length} test dates)`, 8.5, MUTED); y += 1; }
      const keys = rowKeys.filter(k=>dates.some(d=>cellOf(k, d)));
      const timingRow = [__('Time since last dose'), '', '', ...dates.map(d=>{ const t = labTests().find(x=>x.date===d); return t ? (labTimingText(t.at) || '\u2014') : ''; })];
      const body = [timingRow, ...keys.map(k=>{ const [m, unit] = k.split('\u0000'); return [__v(m), __v(unit), rangeOf(k), ...dates.map(d=>cellOf(k,d))]; })];
      at({...tableBase, startY:y, head:[[__('Test'),__('Unit'),__('Range', 'lab'), ...dates.map(d=>fmtD(parseYmd(d)))]], body,
        columnStyles:{0:{fontStyle:'bold', cellWidth:38}, 1:{textColor:MUTED, cellWidth:18}, 2:{textColor:MUTED, cellWidth:22}},
        didParseCell: h=>{
          if(h.section!=='body') return;
          if(h.row.index===0){ h.cell.styles.textColor = MUTED; h.cell.styles.fontStyle = PDF_FONT==='helvetica' ? 'italic' : 'normal'; h.cell.styles.fontSize = 7; }
          if(h.column.index>=3){ h.cell.styles.halign = 'right'; if([flagL('H'), flagL('L')].some(f=>String(h.cell.raw).endsWith(' ' + f))){ h.cell.styles.textColor = SIG; h.cell.styles.fontStyle = 'bold'; } }
          if(h.column.index>=1 && h.column.index<3) h.cell.styles.fontSize = 7.4;
        }});
      y = doc.lastAutoTable.finalY + 4;
    }
    y -= 2;
    para(__('H / L = above / below the reference range printed on the lab report. "Time since last dose" is from the dose log (supplements left out).'), 7.5, MUTED);
    y += 3;
  }

  // ---- how the patient felt (daily check-ins): weekly averages, then site reactions
  const cis = opts.feel ? (db.checkins||[]).filter(x=>parseYmd(x.date) >= D.start && parseYmd(x.date) <= D.end) : [];
  if(cis.length){
    heading(__('How I felt (daily check-ins)'));
    const weeks = [];
    for(let w=0; w<8; w++){
      const endD = addDays(dayStart(new Date()), -7*w), startD = addDays(endD, -6);
      if(endD < D.start) break;
      const inW = cis.filter(x=>x.date >= ymd(startD) && x.date <= ymd(endD));
      if(inW.length) weeks.push({endD, inW});
    }
    weeks.reverse();
    if(weeks.length){
      const cell = (list, k)=>{ const v = list.map(x=>x[k]).filter(n=>n!=null); return v.length ? __n((v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)) : ''; };
      const body = CHECK_FIELDS.map(([k,l])=>[l, ...weeks.map(w=>cell(w.inW, k))]).concat([[__('Days checked in'), ...weeks.map(w=>String(w.inW.length))]]);
      at({...tableBase, startY:y, head:[[__('Weekly average, last 8 weeks (1\u20135)'), ...weeks.map(w=>__`w/e ${fmtShort(w.endD)}`)]], body,
        styles:{...tableBase.styles, fontSize:7.6}, columnStyles:{0:{fontStyle:'bold', cellWidth:40}},
        didParseCell: h=>{ if(h.section==='body' && h.column.index>0) h.cell.styles.halign = 'right'; if(h.section==='body' && h.row.index===CHECK_FIELDS.length) h.cell.styles.textColor = MUTED; }});
      y = doc.lastAutoTable.finalY + 3;
    }
    const reacts = cis.filter(x=>x.site && x.site.issues.length);
    if(reacts.length){
      const rows = reacts.map(x=>{ const l = db.logs.find(g=>g.id===x.site.logId); return [fmtD(parseYmd(x.date)), l ? __`${l.site || ''}${l.site ? ', ' : ''}injected ${fmtShort(l.date)}` : '', x.site.issues.map(siteIssueLabel).join(', ')]; });
      at({...tableBase, startY:y, head:[[__('Check-in'),__('Injection'),__('Site reaction')]], body:rows, styles:{...tableBase.styles, fontSize:7.6}});
      y = doc.lastAutoTable.finalY + 2;
    }
    const noted = cis.filter(x=>x.note);
    if(noted.length && opts.notes) noted.slice(-12).forEach(x=>para(`${fmtD(parseYmd(x.date))}: ${x.note}`, 7.8));
    para(__('Scores are the patient\u2019s own daily ratings from 1 (low) to 5 (high).'), 7.5, MUTED);
    y += 3;
  }

  

  // ---- injection sites
  const sites = {};
  D.logs.filter(l=>!l.skipped && l.site).forEach(l=>{ sites[l.site] = (sites[l.site]||0) + 1; });
  if(Object.keys(sites).length){
    heading(__('Injection sites'));
    const rows = Object.entries(sites).sort((a,b)=>b[1]-a[1]).map(([s,n])=>[__v(s), n]);
    at({...tableBase, startY:y, head:[[__('Site'),__('Injections')]], body:rows, tableWidth:80, columnStyles:{1:{halign:'right'}}});
    y = doc.lastAutoTable.finalY + 6;
  }

  // ---- injection log
  if(opts.log && D.logs.length){
    heading(__('Dose log'));
    const head = [__('Date'),__('Time'),__('Compound'),__('Dose'),__('Amount', 'report'),__('Site')].concat(opts.notes ? [__('Notes')] : []);
    const body = D.logs.slice().reverse().map(l=>{
      const lc = db.compounds.find(x=>x.id===l.compoundId), vt = l.skipped ? '' : logVolText(l, lc).replace(/ \(.*\)$/, '');
      const row = [fmtD(l.date), new Date(l.date).toLocaleTimeString(LOC,{hour:'numeric', minute:'2-digit'}), __v(l.compoundName || ''),
        l.skipped ? __('Skipped') : fmtAmt(l.dose, l.unit), vt, __v(l.site || '') || (isOral(lc) ? routeLabel(lc) : l.piece ? __('Oral') : '')];
      if(opts.notes) row.push(l.notes || '');
      return row;
    });
    at({...tableBase, startY:y, head:[head], body, columnStyles:{0:{cellWidth:24}, 1:{cellWidth:16}, 3:{cellWidth:20}, 4:{cellWidth:17}},
      didParseCell: h=>{ if(h.section==='body' && h.cell.raw===__('Skipped')) h.cell.styles.textColor = MUTED; }});
    y = doc.lastAutoTable.finalY + 6;
  }

  // ---- footer on every page
  const pages = doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){
    doc.setPage(i);
    doc.setDrawColor(...HAIR); doc.setLineWidth(0.3); doc.line(M, 297-12, W-M, 297-12);
    doc.setFont(PDF_FONT,'normal'); doc.setFontSize(7); doc.setTextColor(...MUTED);
    doc.text(__('Enhanced Training Studio · all data entered by the patient · estimates are not measured blood levels'), M, 297-8);
    doc.text(__`Page ${i} of ${pages}`, W-M, 297-8, {align:'right'});
    if(DEMO){ doc.setFont(PDF_FONT,'bold'); doc.setFontSize(9); doc.setTextColor(200,64,27); doc.text(__('SAMPLE DATA · DEMO REPORT · NOT A REAL PATIENT'), W/2, 8, {align:'center'}); }
  }
  return doc;
}


/* ================= Automatic backup (Android) =================
   One file per day in Documents/ETS, rewritten after every change that day. Last 14 kept.
   Back up now can include progress photos: that goes in a separate ets-backup-<day>-photos.json, which the daily
   file never overwrites (last 3 kept). Files in Documents survive uninstalling the app. */
const BACKUP_DIR = 'ETS';
let backupTimer = null;
function scheduleAutoBackup(){ clearTimeout(backupTimer); backupTimer = setTimeout(()=>autoBackup(false), 20000); }
async function autoBackup(force, photos){
  const FS = plugin('Filesystem'); if(!FS) return false;
  if(!force && !db.settings.autoBackup) return false;
  if(!force && badLog && badLog.kind==='damaged') return false;      // don't replace a good backup with a log that started empty
  if(!db.compounds.length && !db.logs.length && !db.labs.length && !(db.workouts||[]).length && !(db.activities||[]).length && !(db.weights||[]).length && !Object.keys((db.health&&db.health.days)||{}).length) return false;
  const name = `ets-backup-${ymd(new Date())}${photos ? '-photos' : ''}.json`;
  let data;
  const write = () => FS.writeFile({path:`${BACKUP_DIR}/${name}`, data, directory:'DOCUMENTS', encoding:'utf8', recursive:true});
  try{
    data = await backupPayload(photos);
    try{ await write(); }
    catch(e){
      // older Android versions need storage permission for Documents
      const p = FS.requestPermissions ? await FS.requestPermissions() : null;
      if(p && p.publicStorage==='granted') await write(); else throw e;
    }
    db.settings.lastBackupAt = new Date().toISOString();
    db.settings.lastBackupFile = `Documents/${BACKUP_DIR}/${name}`;
    db.settings.lastBackupError = null;
    try{
      const r = await FS.readdir({path:BACKUP_DIR, directory:'DOCUMENTS'});
      const all = (r.files||[]).map(f=>typeof f==='string'?f:f.name);
      const files = all.filter(n=>/^ets-backup-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
      const withPhotos = all.filter(n=>/^ets-backup-\d{4}-\d{2}-\d{2}-photos\.json$/.test(n)).sort();
      // just turned on a backup password: remove every older (unencrypted) copy, keep only the one just written
      const purge = db.settings.backupCrypto && db.settings.purgePlainLocal;
      const drop = purge ? files.concat(withPhotos).filter(n=>n!==name) : files.slice(0, -14).concat(withPhotos.slice(0, -3));
      for(const f of drop) { try{ await FS.deleteFile({path:`${BACKUP_DIR}/${f}`, directory:'DOCUMENTS'}); }catch(e){} }
      if(purge) db.settings.purgePlainLocal = false;
    }catch(e){}
    persistQuiet();
    return true;
  }catch(e){
    db.settings.lastBackupError = String((e && e.message) || e).slice(0,140);
    persistQuiet();
    return false;
  }
}
async function backupNow(withPhotos){
  let photos = null;
  
  const ok = await autoBackup(true, photos);
  if(['setup','today','app'].includes(ui.tab)) render();
  toast(ok ? __`Backed up${photos && photos.length ? __` with ${photos.length} photo${photos.length === 1 ? '' : 's'}` : ''} to ${db.settings.lastBackupFile}` : __('Backup failed. Use Share backup instead.'));
}

/* ================= Reminders (Android) ================= */
let remTimer = null;
function scheduleReminders(){ clearTimeout(remTimer); remTimer = setTimeout(doScheduleReminders, 400); }
let lastRemSig = null;
/* What the reminders depend on. save() runs on every edit (a whole workout's worth of typing),
   so the native cancel + reschedule only happens when one of these actually changed. */
function reminderSig(){
  const s = db.settings, since = ymd(addDays(new Date(), -70));
  // the phone's time zone too: on a trip "8 am" has to become 8 am there, and the alarms are set for fixed moments
  return JSON.stringify([ymd(new Date()), new Date().getTimezoneOffset(), s.reminders, s.remindEve, s.remindAgain, s.morning, s.night, s.privateNotifs, db.compounds, s.planNotifs, s.checkin, s.checkinRemind, s.leadDays,
    s.labPlan, s.labPlanFrom, (db.checkins||[]).slice(-15).map(x=>x.date), db.labs.length && labTests().length ? +labTests()[labTests().length-1].at : 0,
    db.logs.filter(l=>ymd(l.date) >= since).map(l=>[l.compoundId, l.date, !!l.skipped])]);
}
/* One at a time: two overlapping runs could cancel and set each other's alarms, leaving a reminder for a dose just logged. */
let remRun = Promise.resolve();
function doScheduleReminders(force){ return remRun = remRun.then(()=>scheduleRemindersNow(force), ()=>scheduleRemindersNow(force)); }
const AGAIN_H = 2;          // "Remind me again": this many hours after the reminder, if the dose still isn't logged
async function scheduleRemindersNow(force){
  const LN = plugin('LocalNotifications'); if(!LN) return;
  const sig = reminderSig();
  if(!force && sig === lastRemSig) return;
  lastRemSig = sig;
  try{
    const pending = await LN.getPending();
    const pend = (pending && pending.notifications) || [];
    // daily reminders are rebuilt each time; a snoozed reminder is kept unless its doses are already logged
    const drop = pend.filter(n=>{
      if(n.id === REST_NOTIF_ID || n.id === WEEKLY_NOTIF_ID || n.id === ASSIST_NOTIF_ID) return false;   // rest timer / weekly report / assistant: leave alone
      if(n.id < SNOOZE_BASE) return true;
      const ids = (n.extra && n.extra.ids) || [];
      return !ids.some(id=>{ const c = db.compounds.find(c=>c.id===id); return c && dueFor(c, n.extra && n.extra.time); });
    });
    if(drop.length) await LN.cancel({notifications: drop.map(n=>({id:n.id}))});
    const plan = plannerEvents();
    if(!db.settings.reminders && !plan.length) return;
    const now = new Date(), today = dayStart(now), until = addDays(today, 60);
    const groups = {}, again = !!db.settings.remindAgain, againAt = at => new Date(+at + AGAIN_H*3600e3);
    if(db.settings.reminders) db.compounds.forEach(c=>{
      if(!hasSchedule(c)) return;
      timeline(c, today, until).forEach(t=>{
        if(t.status==='taken' || t.status==='skipped') return;
        const tm = slotTime(c, t);
        const [h,m] = hm(tm==='night' ? db.settings.night : db.settings.morning);
        const at = new Date(t.day); at.setHours(h,m,0,0);
        if(at <= now && !(again && againAt(at) > now)) return;      // its reminder has gone off; the second one may still be to come
        const key = `${ymd(t.day)}|${tm}`;
        const g = (groups[key] = groups[key] || {at, items:[], ids:[], supp:0});
        const dd = doseOn(c, t.day);
        if(isOral(c) && c.supplement) g.supp++; else g.items.push(`${c.name}${dd?' '+fmtAmt(dd,c.unit):''}`);
        g.ids.push(c.id);
        if(!isOral(c)) (g.inj = g.inj || []).push(`${c.name}${dd?' '+fmtAmt(dd,c.unit):''}`);
      });
    });
    // the evening before: one more notification at the night time the day before each injection day, so there's time
    // to take the vial out of the fridge, find the pins or plan the day (tablets and supplements don't get one)
    const eve = {};
    if(db.settings.reminders && db.settings.remindEve) Object.entries(groups).forEach(([key, g])=>{
      if(!(g.inj && g.inj.length)) return;
      const d = key.split('|')[0], [h,m] = hm(db.settings.night), at = addDays(parseYmd(d), -1); at.setHours(h,m,0,0);
      if(at <= now) return;
      const e = (eve[d] = eve[d] || {at, items:[]}); g.inj.forEach(x=>{ if(!e.items.includes(x)) e.items.push(x); });
    });
    const notifications = Object.entries(groups).filter(([, g])=>g.at > now).map(([key, g])=>{
      const [d, time] = key.split('|');
      return {
        id: (Number(d.replace(/-/g,''))*10 + (time==='night'?1:0)) % 2147483647,
        title: db.settings.privateNotifs ? __('Reminder') : (g.ids.length>1 ? __`${g.ids.length} doses due` : __('Dose due')),
        body: db.settings.privateNotifs ? __('You have something scheduled. Tap to open.') : g.items.concat(g.supp ? [`${g.supp} ${__p(g.supp,'supplement','supplements')}`] : []).join(' · '),
        schedule: {at: g.at, allowWhileIdle: true},
        channelId: 'doses', smallIcon: 'ic_stat_injection',
        actionTypeId: 'DOSE', extra: {ids: g.ids, day: d, time}
      };
    });
    // logging (or skipping) the dose reschedules everything, which takes this one away. A month ahead is plenty, and keeps
    // the total well under Android's limit of 500 alarms.
    if(again) Object.entries(groups).forEach(([key, g])=>{
      const [d, time] = key.split('|'); if(!g.items.length || parseYmd(d) > addDays(today, 30)) return;   // not for supplements alone
      notifications.push({
        id: (Number(d.replace(/-/g,''))*10 + (time==='night' ? 4 : 3)) % 2147483647,
        title: db.settings.privateNotifs ? __('Reminder') : __('Not logged yet'),
        body: db.settings.privateNotifs ? __('Something from earlier isn’t logged yet. Tap to open.') : g.items.join(' · '),
        schedule: {at: againAt(g.at), allowWhileIdle: true}, channelId: 'doses', smallIcon: 'ic_stat_injection',
        actionTypeId: 'DOSE', extra: {ids: g.ids, day: d, time, again: true}
      });
    });
    Object.entries(eve).forEach(([d, e])=>notifications.push({
      id: (Number(d.replace(/-/g,''))*10 + 2) % 2147483647,
      title: db.settings.privateNotifs ? __('Reminder') : (e.items.length>1 ? __`Tomorrow: ${e.items.length} injections` : __('Injection tomorrow')),
      body: db.settings.privateNotifs ? __('You have something scheduled tomorrow. Tap to open.') : e.items.join(' · '),
      schedule: {at: e.at, allowWhileIdle: true}, channelId: 'doses', smallIcon: 'ic_stat_injection', extra: {route: 'today', day: d, eve: true}
    }));
    // stock, blood test and check-in reminders (only with notification permission; they're never asked for from here)
    if(plan.length){
      const perm = await LN.checkPermissions().catch(()=>null);
      if(perm && perm.display==='granted') plan.forEach((e, i)=>notifications.push({
        id: PLAN_BASE + i, title: db.settings.privateNotifs ? __('Reminder') : e.title,
        body: db.settings.privateNotifs ? __('Open the app to see what it is.') : e.body,
        schedule: {at: e.at, allowWhileIdle: true}, channelId: 'planner', smallIcon: 'ic_stat_injection', extra: {route: e.route, ...(e.day ? {day: e.day} : {})}
      }));
    }
    if(notifications.length) await LN.schedule({notifications});
  }catch(e){ lastRemSig = null; console.warn('reminders', e); }
}
/* Dated reminders besides doses: reorder, expiring stock, the next blood test, and the daily check-in. */
const PLAN_BASE = 1900000400;
function plannerEvents(){
  const s = db.settings, out = [], now = new Date(), today = dayStart(now);
  const at = (d, hhmm) => { const x = new Date(d); const [h,m] = hm(hhmm || '08:00'); x.setHours(h,m,0,0); return x; };
  if(s.planNotifs !== false){
    db.compounds.forEach(c=>{
      const ro = reorderInfo(c);
      if(ro && !ro.ordered) out.push({at: at(ro.due ? addDays(today, 1) : ro.by, s.morning), title: __('Time to reorder'),
        body: __`${c.name}: your stock lasts until about ${fmtShortY(ro.runway.last || today)}. Delivery takes about ${leadDays()} days.`, route: 'stock'});
      const exps = stockLines(c).filter(x=>x.count>0 && x.expiry).map(x=>({k:x.expiry, what:__`${x.count} sealed ${contWn(c, x.count)}${x.batch ? __` (batch ${x.batch})` : ''}`}));
      if(c.vial && c.vial.expiry && (c.vial.remainingMl ?? c.vial.sizeMl) > 0) exps.push({k:c.vial.expiry, what:__`your open ${contW(c)}`, open:true});
      exps.forEach(e=>{
        out.push({at: at(addDays(parseYmd(e.k), -30), s.morning), title: e.open ? __`Your open ${contW(c)} expires in 30 days` : __`${cap1(contW(c))}s expire in 30 days`, body: __`${c.name}: ${e.what} ${e.open ? 'expires' : 'expire'} ${fmtShortY(parseYmd(e.k))}.`, route: 'stock'});
        out.push({at: at(parseYmd(e.k), s.morning), title: __`${cap1(contW(c))}s expire today`, body: __`${c.name}: ${e.what} ${e.open ? __('expires') : __('expire')} today.`, route: 'stock'});
      });
    });
    
  }
  if(s.checkinRemind && s.checkin !== false){
    for(let k=0; k<14; k++){
      const d = addDays(today, k); if(checkinOn(ymd(d))) continue;
      out.push({at: at(d, s.night), title: __('Daily check-in'), body: __('How was today? Rate your energy, mood, libido and sleep.'), route: 'checkin', day: ymd(d)});
    }
  }
  return out.filter(e=>e.at > now && e.at < addDays(now, 60)).sort((a,b)=>a.at-b.at).slice(0, 120);
}
const SNOOZE_BASE = 2000000000;
/* Log the planned dose for each compound in a reminder, at the suggested site. */
/* is this compound's dose still to take? For twice-daily ones, the morning or night dose a reminder was for */
function dueFor(c, time){
  if(perDay(c)!==2 || !time) return statusFor(c).due;
  if(!statusFor(c).due) return false;
  const today = dayStart(new Date());
  const t = timeline(c, today, today).find(x=>x.slot===(time==='night' ? 1 : 0));
  return !!t && t.status==='due';
}
function quickLog(ids, time){
  const done = [], needInput = [];
  const now = new Date();
  ids.forEach(id=>{
    const c = db.compounds.find(c=>c.id===id); if(!c) return;
    if(!dueFor(c, time)) return;                        // already logged since the reminder
    const dose = doseOn(c, now) || c.dosePerInj;      // today's planned dose, even if a change started overnight
    if(!(dose>0) || !(c.strength>0)){ needInput.push(c); return; }
    const site = isOral(c) ? null : suggestSite(c.route, c), vol = dose / c.strength;
    const log = {id:uid(), compoundId:c.id, compoundName:c.name, strength:c.strength, unit:c.unit, dose, volumeMl:vol, date:now.toISOString(), site, notes:'', ...(isOral(c) ? {piece:c.piece||'tablet'} : {}), ...logStamp(c),
      ...(perDay(c)===2 && (time==='morning' || time==='night') ? {slot: time==='night' ? 1 : 0} : {})};   // counts as the dose the reminder was for
    db.logs.push(log); takeDose(log); useSupplies(log); done.push(log);
  });
  if(done.length) save();
  return {done, needInput};
}
function undoLogs(logs){
  logs.forEach(l=>{ putDoseBack(l); returnSupplies(l); });
  const ids = new Set(logs.map(l=>l.id));
  db.logs = db.logs.filter(l=>!ids.has(l.id)); save(); render(); toast(__('Undone'));
}
async function handleNotificationAction(a){
  if(lock.locked){ lock.pending.push(()=>handleNotificationAction(a)); return; }
  const LN = plugin('LocalNotifications');
  const n = (a && a.notification) || {}, extra = n.extra || {}, ids = extra.ids || [];
  closeSheet();
  if(n.id === REST_NOTIF_ID || n.channelId === 'rest'){ ui.mode = 'train'; ui.tab = 'workout'; render(); return; }
  if(n.id === WEEKLY_NOTIF_ID || extra.route === 'weekly'){ ui.mode = 'health'; ui.tab = 'hweek'; ui.weekOff = 0; render(); return; }
  if(extra.route === 'assist'){  ui.mode = 'inj'; ui.tab = 'today'; render(); return; }
  if(extra.route === 'stock' || extra.route === 'labs'){ ui.mode = 'inj'; ui.tab = extra.route==='labs' && premiumOn() ? 'labs' : 'stock'; render(); return; }
  if(extra.route === 'checkin'){ ui.mode = 'inj'; ui.tab = 'today'; render(); openCheckinSheet(okYmd(extra.day) && extra.day <= ymd(new Date()) ? extra.day : ymd(new Date())); return; }
  ui.mode = 'inj'; ui.tab = 'today';
  if(a.actionId==='log'){
    const {done, needInput} = quickLog(ids, extra.time);
    render();
    if(done.length){
      haptic('success');
      toast(__`Logged ${done.map(l=>`${l.compoundName} ${fmtAmt(l.dose,l.unit)}${l.site ? ' · ' + l.site : ''}`).join(', ')}`, {label:__('Undo'), fn:()=>undoLogs(done)});
    } else if(!needInput.length) toast(__('Already logged'));
    if(needInput.length) openLogSheet({compoundId: needInput[0].id});
  } else if(a.actionId==='snooze' && LN){
    try{
      await LN.schedule({notifications:[{
        id: SNOOZE_BASE + Math.floor(Math.random()*1e8), title: n.title || __('Dose due'), body: n.body || '',
        schedule: {at: new Date(Date.now() + 3600e3), allowWhileIdle: true},
        channelId: 'doses', smallIcon: 'ic_stat_injection', actionTypeId: 'DOSE', extra
      }]});
      render(); toast(__('Snoozed. Reminder again in 1 hour.'));
    }catch(e){ render(); toast(__('Could not snooze.')); }
  } else {
    render();
  }
}
async function enableReminders(on){
  const LN = plugin('LocalNotifications');
  if(!LN){ db.settings.reminders = false; return render(); }
  if(on){
    try{
      let p = await LN.checkPermissions();
      if(p.display!=='granted') p = await LN.requestPermissions();
      if(p.display!=='granted'){ db.settings.reminders=false; save(); render(); return toast(__('Notifications are turned off for this app in Android settings.')); }
      if(LN.checkExactNotificationSetting && !playStore()){      // the Google Play copy has no exact-alarm permission (Play's rules): reminders come within a few minutes
        const ex = await LN.checkExactNotificationSetting();
        if(ex && ex.exact_alarm && ex.exact_alarm!=='granted' && LN.changeExactNotificationSetting){
          toast(__('Allow "Alarms & reminders" so reminders arrive on time.'));
          suppressLockOnce();
          await LN.changeExactNotificationSetting();
        }
      }
    }catch(e){}
  }
  db.settings.reminders = on; save(); render();
  toast(on ? __('Reminders on') : __('Reminders off'));
}
/* the first time stock or a blood test plan is set up, ask for the permission the planning reminders need */
function firstPlanPermission(){
  if(!isNative || db.settings.planNotifs === false || db.settings.planAsked) return;
  db.settings.planAsked = true; save(); askNotifPermission();
}
/* planning reminders work without dose reminders, but need Android's permission to notify */
async function askNotifPermission(){
  const LN = plugin('LocalNotifications'); if(!LN) return;
  try{ let p = await LN.checkPermissions(); if(p.display!=='granted') p = await LN.requestPermissions(); if(p.display!=='granted') toast(__('Notifications are turned off for this app in Android settings.')); doScheduleReminders(true); }catch(e){}
}
async function testNotification(){
  const LN = plugin('LocalNotifications'); if(!LN) return;
  try{
    let p = await LN.checkPermissions(); if(p.display!=='granted') p = await LN.requestPermissions();
    if(p.display!=='granted') return toast(__('Notifications are turned off for this app in Android settings.'));
    await LN.schedule({notifications:[{id:1, title:__('Enhanced Training Studio'), body:__('Reminders are working.'), schedule:{at:new Date(Date.now()+3000)}, channelId:'doses', smallIcon:'ic_stat_injection', extra:{route:'test'}}]});   // no Log/Snooze buttons: there's no dose
    toast(__('Test notification in 3 seconds'));
  }catch(e){ toast(__('Could not send a notification.')); }
}



/* ================= Events ================= */
document.addEventListener('click', e=>{
  const rangeBtn = e.target.closest('#hRange .opt');
  if(rangeBtn){ ui.hRange = +rangeBtn.dataset.v; ui.hShow = 0; render(); return; }
  const tabBtn = e.target.closest('.tab-btn');
  if(tabBtn){ ui.tab = tabBtn.dataset.tab; render(); $('#main').scrollTop = 0; return; }
  const modeBtn = e.target.closest('.mode-btn');
  if(modeBtn){ setMode(modeBtn.dataset.mode); return; }
  const a = e.target.closest('[data-action]'); if(!a || !a.dataset.action) return;
  const id = a.dataset.id;
  if(DEMO && DEMO_BLOCK[a.dataset.action]){ toast(__`Not available in the demo (${DEMO_BLOCK[a.dataset.action]}). Use the app itself for that.`); return; }
  if(a.dataset.action==='demo-exit'){ location.replace(location.pathname); return; }
  
  switch(a.dataset.action){
    case 'log': openLogSheet({compoundId:id, day:a.dataset.day, slot: a.dataset.slot==='0' ? 0 : a.dataset.slot==='1' ? 1 : undefined}); break;
    case 'log-edit': openLogSheet({logId:id}); break;
    case 'skip': { const sl = a.dataset.slot==='0' ? 0 : a.dataset.slot==='1' ? 1 : undefined;
      if(a.dataset.day) skipDose(id, a.dataset.day, sl); else armButton(a, __('Confirm skip'), ()=>skipDose(id, undefined, sl)); } break;
    case 'compound-add': openCompoundSheet(); break;
    case 'search': openSearch(); break;
    
    case 'backup-pass': openBackupPassword(); break;
    case 'skip-all': skipAllMissed(id); break;
    case 'cycle-next': closeSheet(); openNextCycleSheet(id); break;
    case 'compound-edit': openCompoundSheet(id); break;
    case 'vial-new': newVial(id); break;
    case 'stock-batches': openBatchSheet(id); break;
    case 'supply-add': openSupplySheet(null); break;
    case 'supply-edit': openSupplySheet(id); break;
    case 'stock-add': openStockSheet(id); break;
    case 'stock-detail': openStockDetail(id); break;
    case 'lab-test': closeSheet(); openLabTestSheet(id); break;
    case 'stock-new': closeSheet(); openCompoundSheet(null, {stockOnly:true, thenStock:true}); break;
    case 'stock-use': closeSheet(); openCompoundSheet(id, {startUsing:true}); break;
    case 'supp-take': case 'supp-all': {
      const ids = a.dataset.action==='supp-all' ? db.compounds.filter(c=>isOral(c) && c.supplement && statusFor(c).dueToday).map(c=>c.id) : [id];
      const {done, needInput} = quickLog(ids); render();
      if(done.length){ haptic('success'); toast((done.length===1 ? __`Logged ${done[0].compoundName} ${fmtAmt(done[0].dose, done[0].unit)}` : __`Logged ${done.length} supplements`) + (needInput.length > 1 ? __`. ${needInput.length} need a dose set first.` : ''), {label:__('Undo'), fn:()=>undoLogs(done)}); }
      if(needInput.length) openLogSheet({compoundId: needInput[0].id});
    } break;
    case 'checkin-open': openCheckinSheet(a.dataset.day); break;
    case 'checkin-skip': db.settings.checkinSkip = ymd(new Date()); save(); render(); break;
    case 'usage-ok': db.settings.usageNoticeDone = true; save(); render(); setTimeout(usageTick, 500); break;
    case 'usage-off': db.settings.usageStats = false; db.settings.usageNoticeDone = true; delete db.settings.usage; save(); render(); toast(__('No usage count is sent. You can turn it on in Setup > App settings.')); break;
    case 'usage-show': openUsageSheet(); break;
    case 'feel-pick': ui.feel = a.dataset.k; render(); break;
    case 'stock-edit': openStockSheet(id, a.dataset.line); break;
    case 'stock-ordered': { const c = db.compounds.find(x=>x.id===id); if(c){ c.orderedAt = ymd(new Date()); save(); render(); toast(__('Marked as ordered. Add the vials when they arrive.')); } } break;
    case 'go-stock': ui.mode = 'inj'; ui.tab = 'stock'; render(); $('#main').scrollTop = 0; break;
    case 'chart-compound': ui.chartCompound = id; render(); break;
    case 'chart-weeks': ui.chartWeeks = +a.dataset.w; render(); break;
    
    case 'cal-prev': ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth()-1, 1); render(); break;
    case 'cal-next': ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth()+1, 1); render(); break;
    case 'cal-sel': ui.calSel = a.dataset.d; { const d=parseYmd(ui.calSel); if(d.getMonth()!==ui.calMonth.getMonth()) ui.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); } render(); break;
    case 'hist-filter': ui.histFilter = a.dataset.f; render(); break;
    case 'hist-view': ui.histView = a.dataset.v; render(); $('#main').scrollTop = 0; break;
    case 'w-range': ui.hwRange = +a.dataset.d; render(); break;
    case 'site-open': openSiteSheet(a.dataset.s); break;
    case 'site-heat': ui.siteHeat = a.dataset.v === '1'; render(); break;
    
    
    
    
    
    
    
    case 'export': exportBackup(); break;
    case 'import': openImport(); break;
    case 'badlog-ok': clearBadLog(); render(); break;
    case 'badlog-fresh': armButton(a, __('Tap again to start fresh'), ()=>{ clearBadLog(); save(); render(); toast(__('Starting fresh. Automatic backups are on again.')); }); break;
    case 'badlog-share': rawGet(badLog.key).then(x=>shareTextFile('ets-damaged-log.txt', x || '')).catch(()=>toast(__('Couldn’t save the file. Try again.'))); break;
    
    case 'dose-import': openDoseImport(); break;
    case 'dose-export': exportDoseCsv(); break;
    case 'rem-test': testNotification(); break;
    case 'backup-now': backupNow(); break;
    case 'report': openReportSheet(); break;
    
    case 'ih-more': ui.ihLimit = (ui.ihLimit||60) + 60; render(); break;
    case 'cal-export': calExport(); break;
    case 'cal-nudge-off': db.settings.calNudgeOff = true; save(); render(); break;
    case 'install-hint-off': db.settings.installHintOff = true; save(); render(); break;
    case 'web-reload': webReload(); break;
    case 'web-install': webInstall(); break;
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    case 'gd-signin': gdSignIn(); break;
    case 'gd-signout': armButton(a, __('Tap again to sign out'), gdSignOut); break;
    case 'gd-backup': gdBackup(true); break;
    case 'gd-restore': gdOpenRestore(); break;
    
    
    
    
    
    
    case 'app-back': ui.tab = 'setup'; render(); break;
    case 'app-settings': ui.tab = 'app'; render(); $('#main').scrollTop = 0; break;
    
    
    
    
    
    
    case 'unlock': unlock(lock.authing && Date.now() - lock.authStart > 1500); break;
  }
});
document.addEventListener('input', e=>{
  
});
document.addEventListener('change', e=>{
  const t = e.target;
  if(t.id==='setRem') enableReminders(t.checked);
  else if((t.id==='setMorning' || t.id==='setNight') && t.value){
    const m = t.id==='setMorning' ? t.value : db.settings.morning, n = t.id==='setNight' ? t.value : db.settings.night;
    if(!HM_RE.test(t.value)) { t.value = t.id==='setMorning' ? db.settings.morning : db.settings.night; return; }
    if(m < '04:00'){ t.value = db.settings.morning; return toast(__('The morning time can be from 4:00 am. A dose logged before 4 am counts for the night before.')); }
    if(n <= m){ t.value = t.id==='setMorning' ? db.settings.morning : db.settings.night; return toast(__('The night time has to be later than the morning time.')); }
    db.settings.morning = m; db.settings.night = n; save();
  }
  else if(t.id==='setLock'){ setLockEnabled(t.checked); }
  else if(t.id==='setLockAfter'){ db.settings.lockAfter = +t.value; save(); }
  else if(t.id==='setLang'){ setLanguage(t.value); }
  
  else if(t.id==='setRestNotify'){ db.settings.restNotify = t.checked; save(); }
  else if(t.id==='setSecure'){ db.settings.secureScreen = t.checked; save(); applySecureScreen(); toast(t.checked ? __('Screenshots blocked') : __('Screenshots allowed')); }
  else if(t.id==='setPrivNotif'){ db.settings.privateNotifs = t.checked; save(); toast(t.checked ? __('Reminders will not show names or doses') : __('Reminders show names and doses')); }
  else if(t.id==='setLauncher'){ db.settings.launcherShare = t.checked; save(); render(); toast(t.checked ? __('Your launcher can show today\u2019s doses') : __('Stopped sharing with your launcher')); }
  else if(t.id==='setWidgetNames'){ db.settings.widgetNames = t.checked; save(); toast(t.checked ? __('Names show on the widget') : __('Names hidden on the widget')); }
  else if(t.id==='setLauncherNames'){ db.settings.launcherNames = t.checked; save(); toast(t.checked ? __('Names show on the home screen') : __('Names hidden on the home screen')); }
  else if(t.id==='setAutoBackup'){ db.settings.autoBackup = t.checked; save(); if(t.checked) backupNow(false); }
  else if(t.id==='setWeekly'){ db.settings.weeklyReport = t.checked; save();  toast(t.checked ? __('Weekly report notification on') : __('Weekly report notification off')); }
  
  else if(t.id==='setGdAuto'){ gdCfg().auto = t.checked; save(); if(t.checked) gdBackup(false); }
  
  
  
  else if(t.id==='setLow'){ const n = parseInt(t.value,10); if(n>=0){ db.settings.lowStockDoses = n; save(); } }
  else if(t.id==='setCheckin'){ db.settings.checkin = t.checked; save(); }
  
  else if(t.id==='setUsage'){ db.settings.usageStats = t.checked; db.settings.usageNoticeDone = true; if(!t.checked) delete db.settings.usage; save(); if(t.checked) setTimeout(usageTick, 500); }
  else if(t.id==='setWUnit'){ db.settings.wUnit = t.value; save(); render(); }
  else if(t.id==='setCiRem'){ db.settings.checkinRemind = t.checked; save(); if(t.checked) askNotifPermission(); toast(t.checked ? __('Check-in reminder at your night time') : __('Check-in reminder off')); }
  else if(t.id==='setRemAgain'){ db.settings.remindAgain = t.checked; save(); toast(t.checked ? (db.settings.reminders ? __('You’ll be reminded once more if a dose isn’t logged') : __('Turn on dose reminders too: this one comes with them')) : __('One reminder per dose')); }
  else if(t.id==='setRemEve'){ db.settings.remindEve = t.checked; save(); toast(t.checked ? (db.settings.reminders ? __('You\u2019ll also be reminded the evening before each injection') : __('Turn on dose reminders too: this one comes with them')) : __('No reminder the evening before')); }
  else if(t.id==='setPlanNotif'){ db.settings.planNotifs = t.checked; save(); if(t.checked) askNotifPermission(); }
  else if(t.id==='setLead'){ const n = parseInt(t.value,10); if(n>=0 && n<=120){ db.settings.leadDays = n; save(); } else t.value = leadDays(); }
  else if(t.id==='setCur'){ const v = t.value.trim().slice(0, 4); db.settings.currency = v || '$'; t.value = db.settings.currency; save(); }
});
document.addEventListener('click', e=>{ if(e.target && e.target.matches && e.target.matches('input[type=file]')) suppressLockOnce(); }, true);
/* Tapping a set or template number selects what's there, so typing replaces it. The tap's own
   mouseup would drop the selection again, so it's re-applied after the tap settles. */
const QUICK_EDIT = '.set-in, .tpl-in';
document.addEventListener('focusin', e=>{
  const el = e.target;
  if(el && el.matches && el.matches(QUICK_EDIT)){
    const sel = ()=>{ if(document.activeElement===el){ try{ el.select(); }catch(x){} } };
    sel(); el._qsel = Date.now(); setTimeout(sel, 0); setTimeout(sel, 120);
  }
});
document.addEventListener('mouseup', e=>{
  const el = e.target;
  if(el && el.matches && el.matches(QUICK_EDIT) && el._qsel && Date.now() - el._qsel < 600){ e.preventDefault(); el._qsel = 0; }
}, true);
document.addEventListener('focusin', e=>{
  const el = e.target;
  if(el && el.matches && el.matches('input:not([type=checkbox]):not([type=file]):not([type=range]):not([type=radio]), textarea, select')){   // sliders bring up no keyboard: never scroll for them
    setTimeout(()=>{ if(document.activeElement===el){ try{ el.scrollIntoView({block:'center', behavior:'smooth'}); }catch(x){} } }, 350);
  }
});
document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && sheetOpen) closeSheet();
  
  // keyboards (tablets, the web app): / or Ctrl+K opens search, unless you're typing somewhere
  if(!sheetOpen && !e.altKey && ((e.key==='/' && !e.ctrlKey && !e.metaKey) || (e.key.toLowerCase()==='k' && (e.ctrlKey || e.metaKey))) && !(e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) && $('#lockScreen').hidden){ e.preventDefault(); openSearch(); }
  // tappable rows act like buttons for keyboards and switch access
  if((e.key==='Enter' || e.key===' ') && e.target && e.target.matches && e.target.matches('.tap-row[role=button]')){ e.preventDefault(); e.target.click(); }
  // body map sites are SVG groups (no .click() of their own)
  if((e.key==='Enter' || e.key===' ') && e.target && e.target.matches && e.target.matches('.bm-site[data-action]')){ e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', {bubbles:true})); }
});
/* Rows built as <div class="tap-row" data-action> are announced and focusable as buttons. */
/* Tablet mode helpers (only matter in two columns, see styles.css): a card with no card beside it takes the full
   width ("solo"), and a long list or table of readings inside one flows its rows in two columns ("list2"). */
function markColumns(main){
  if(main.dataset.cols !== '2') return;
  const isCard = el => !!el && (el.classList.contains('card') || el.classList.contains('dose'));
  [...main.children].forEach(el=>{
    if(!isCard(el)) return;
    const solo = !isCard(el.previousElementSibling) && !isCard(el.nextElementSibling);
    el.classList.toggle('solo', solo);
    const kids = [...el.children];
    const rows = kids.filter(k=>k.classList.contains('list-item') || k.classList.contains('kv'));
    el.classList.toggle('list2', solo && rows.length >= 4 && rows.length >= kids.length - 1);
  });
}
function markTapRows(root){ root.querySelectorAll('div.tap-row[data-action]:not([role])').forEach(el=>{ el.setAttribute('role','button'); el.tabIndex = 0; }); }
['pointermove','pointerdown'].forEach(ev=>document.addEventListener(ev, e=>{ if(e.target && e.target.id==='levels') chartHover(e); }));
document.addEventListener('pointerleave', e=>{ if(e.target && e.target.id==='levels') { const t=$('#chartTip'); if(t) t.hidden=true; } }, true);
let resizeT; window.addEventListener('resize', ()=>{ clearTimeout(resizeT); resizeT = setTimeout(drawLevels, 120); });
if(window.matchMedia) window.matchMedia(__('(prefers-color-scheme: dark)')).addEventListener?.('change', ()=>{ drawLevels(); styleStatusBar(); });

/* ================= Native integration ================= */
async function styleStatusBar(){
  const SB = plugin('StatusBar'); if(!SB) return;
  const dark = window.matchMedia && window.matchMedia(__('(prefers-color-scheme: dark)')).matches;
  try{
    await SB.setStyle({style: dark ? 'DARK' : 'LIGHT'});
    await SB.setBackgroundColor({color: dark ? '#111315' : '#F2F1EC'});
  }catch(e){}
}
function initNative(){
  if(!isNative) return;
  const App = plugin('App'), LN = plugin('LocalNotifications');
  styleStatusBar();
  if(App){
    App.addListener('backButton', ()=>{
      if(lock.locked) return App.minimizeApp ? App.minimizeApp() : App.exitApp();
      if(sheetOpen) return closeSheet();
      if(ui.tplEdit){ ui.tplEdit = null; return render(); }
      if(ui.tab==='app'){ ui.tab = 'setup'; return render(); }
      const first = FIRST_TAB[ui.mode] || 'today';
      if(ui.tab!==first){ ui.tab = first; return render(); }
      App.minimizeApp ? App.minimizeApp() : App.exitApp();
    });
    // day may have changed while in the background
    App.addListener('pause', onAppPause);
    App.addListener('resume', ()=>{ onAppResume(); launcherPublish(); widgetPublish(); if(!sheetOpen) render(); scheduleReminders(); scheduleAutoBackup();  setTimeout(()=>gdBackup(false), 3000); });
  }
  if(LN){
    
    LN.createChannel && LN.createChannel({id:'planner', name:__('Stock and planning'), description:__('Reorder, expiring stock, blood tests and the daily check-in'), importance:3, visibility:0}).catch(()=>{});
    LN.createChannel && LN.createChannel({id:'doses', name:__('Dose reminders'), description:__('Reminders on scheduled dose days'), importance:4, visibility:0, vibration:true}).catch(()=>{});
    LN.registerActionTypes && LN.registerActionTypes({types:[{id:'DOSE', actions:[
      {id:'log', title:__('Log now'), foreground:true},
      {id:'snooze', title:__('Snooze 1 h'), foreground:true}
    ]}]}).catch(()=>{});
    LN.addListener('localNotificationActionPerformed', handleNotificationAction);
  }
}

/* A new day while the app stays open: refresh what's due and the reminders. */
let lastDayKey = ymd(new Date());
setInterval(()=>{
  const k = ymd(new Date());
  if(k !== lastDayKey){ lastDayKey = k; if(!sheetOpen) render(); else closeSheet.stale = true; scheduleReminders(); }   // a new day: redraw now, or when the open sheet closes
  
}, 60000);

/* ================= Language choice =================
   db.settings.lang is 'en', 'ru' or absent (Automatic: the phone's language). i18n.js has to know the language before
   the log is loaded, so the choice is mirrored in localStorage; when the two differ (a restored backup, another
   phone) the mirror is corrected and the page reloads once. */
function langPref(){ const l = db.settings.lang; return l==='en' || l==='ru' ? l : 'auto'; }
function setLanguage(v){
  if(v==='en' || v==='ru') db.settings.lang = v; else delete db.settings.lang;
  const reload = I18N.setPref(langPref());
  clearTimeout(saveTimer);
  persist().then(()=>{
    if(!reload) return render();
    try{ sessionStorage.setItem('ets-open-app', '1'); }catch(e){}
    location.reload();
  });
}
/* true when the page is reloading to pick up the language saved with the log */
function syncLanguage(){
  if(DEMO) return false;
  let again = false; try{ again = sessionStorage.getItem('ets-lang-reload')==='1'; }catch(e){ again = true; }
  if(I18N.pref !== langPref() && I18N.setPref(langPref()) && !again){
    try{ sessionStorage.setItem('ets-lang-reload', '1'); }catch(e){}
    location.reload(); return true;
  }
  try{ sessionStorage.removeItem('ets-lang-reload'); }catch(e){}
  return false;
}

/* ================= Boot ================= */
/* Screenshots and the recent-apps preview are blocked when asked for, and always while the app lock is on
   (otherwise the preview would show the data the lock is hiding). */
function applySecureScreen(){
  const L = isNative ? plugin('AppLock') : null;
  if(L) L.setSecure({enabled: !!(db.settings.secureScreen || db.settings.lockEnabled)}).catch(()=>{});
}
/* Shared backups and reports are written to the cache for the share sheet; clear old ones on start. */
async function cleanShareCache(){
  const FS = isNative ? plugin('Filesystem') : null; if(!FS) return;
  try{
    const r = await FS.readdir({path:'', directory:'CACHE'});
    for(const f of (r.files||[])){
      const n = typeof f==='string' ? f : f.name;
      if(/\.(json|pdf)$/i.test(n) && /backup|report|ets-|injection-tracker/i.test(n)) { try{ await FS.deleteFile({path:n, directory:'CACHE'}); }catch(e){} }
    }
  }catch(e){}
}
load().then(async ()=>{
  if(syncLanguage()) return;
  setTimeout(usageTick, 3000);
  
  applySecureScreen();
  setTimeout(cleanShareCache, 5000);
  webInit();
  if(lockOn()){
    lock.shell = true;                  // nothing of the log is drawn behind the lock until it's unlocked
    showLock();
    setTimeout(unlock, 250);
  }
  syncDoses();
  if(db.settings.mode==='train' || db.settings.mode==='health'){ ui.mode = db.settings.mode; ui.tab = FIRST_TAB[ui.mode]; }
  try{ if(sessionStorage.getItem('ets-open-app')){ sessionStorage.removeItem('ets-open-app'); ui.mode = 'inj'; ui.tab = 'app'; } }catch(e){}   // back to App settings after a language change
  
  render();
  if(hlFilled.length){
    const n = hlFilled.length;
    setTimeout(()=>toast(n===1 ? __`Added the published half-life for ${hlFilled[0]}, for the levels chart. Change it in Setup.` : __`Added published half-lives for ${n} compounds, for the levels chart. Change them in Setup.`), 1500);
    save();
  }
  initNative();
  
  scheduleReminders();
  scheduleAutoBackup();
  
  setTimeout(()=>gdBackup(false), 6000);
  
  persist(); // any migration
  launcherPublish(); widgetPublish();
});

// expose for debugging in dev tools
// test hook: only in development builds (build-info.js says version "dev"), never in a release
if(BUILD.version === 'dev') window.__injtrack = { get db(){ return db; }, cycleState, addDays, ymd, gdBackup, planCompare, timeline, statusFor, occurrences, handleNotificationAction, quickLog, buildReport, loadJsPdf, reportData, I18N, parseDoseCsv, doseCsvText, unitsText, scaleFor, plannedVol, levelSeries, hlText, usageTick, lockState: ()=>({locked:lock.locked, shell:lock.shell, suppressUntil:lock.suppressUntil}), suppressLockOnce,
   };
})();
