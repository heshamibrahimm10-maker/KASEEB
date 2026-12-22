/* KASEEB: app logic
   1. Helpers and links      2. Intro            3. TradingView widgets
   4. Breaking-news ticker   5. Bitcoin live feed 6. Indicators
   7. Agent and board        8. Chat             9. Signals and academy
   10. App install (PWA)   11. Login and desk (Supabase)
   Settings live in assets/js/config.js */
'use strict';
{
const CFG = window.KASEEB_CONFIG;
const {WA, GOLD, GOLD_NAME, SIGNALS} = CFG;

/* 1. Helpers and links */
const $ = i => document.getElementById(i);
const fmt = (n, d = 2) => n == null || isNaN(n) ? '—' : n.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const waLink = t => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
$('waTop').href = waLink('عايز أشترك في توصيات Kaseeb');
$('waSub').href = waLink('عايز أشترك في توصيات Kaseeb على الواتساب');
$('waC').href = waLink('أهلا، عندي سؤال عن Kaseeb');
$('yr').textContent = new Date().getFullYear();
$('goldSrc').textContent = GOLD_NAME; $('goldSrc2').textContent = GOLD.replace(':', ' ');

/* 2. Intro */
const intro = $('intro');
let seen = false; try { seen = sessionStorage.getItem('mzi') === '1'; sessionStorage.setItem('mzi', '1'); } catch (e) {}
setTimeout(() => intro.classList.add('gone'), seen ? 0 : 1500);

/* 3. TradingView widgets */
function tv(el, name, cfg) {
  const box = typeof el === 'string' ? $(el) : el;
  box.innerHTML = '';
  const c = document.createElement('div'); c.className = 'tradingview-widget-container'; c.style.height = '100%'; c.style.width = '100%';
  const w = document.createElement('div'); w.className = 'tradingview-widget-container__widget'; w.style.height = '100%';
  const s = document.createElement('script'); s.src = 'https://s3.tradingview.com/external-embedding/embed-widget-' + name + '.js'; s.async = true;
  s.textContent = JSON.stringify(cfg);
  c.append(w, s); box.append(c);
}
const base = {locale: 'en', colorTheme: 'light', isTransparent: true};
const ar = {locale: 'ar_AE'}; // news and recommendations in Arabic
tv('tape', 'ticker-tape', {...base, symbols: [
  {proName: GOLD, title: 'Gold'}, {proName: 'BINANCE:BTCUSDT', title: 'Bitcoin'}, {proName: 'FX:EURUSD', title: 'EUR/USD'},
  {proName: 'OANDA:XAGUSD', title: 'Silver'}, {proName: 'TVC:DXY', title: 'DXY'}, {proName: 'BINANCE:ETHUSDT', title: 'Ethereum'},
  {proName: 'FX:GBPUSD', title: 'GBP/USD'}, {proName: 'FX:USDJPY', title: 'USD/JPY'}], showSymbolLogo: true, displayMode: 'adaptive'});
tv('goldQuote', 'mini-symbol-overview', {...base, symbol: GOLD, autosize: true, dateRange: '1D', chartOnly: false, noTimeScale: true, trendLineColor: '#b8862b', underLineColor: 'rgba(243,213,138,.35)', underLineBottomColor: 'rgba(243,213,138,0)'});
const ta = (id, h) => tv(id, 'technical-analysis', {...base, ...ar, symbol: GOLD, interval: '15m', width: '100%', height: h, showIntervalTabs: true, displayMode: 'single'});
ta('goldTA', 440); ta('goldTA2', 420);
tv('calendar', 'events', {...base, ...ar, width: '100%', height: '100%', importanceFilter: '0,1', countryFilter: 'us,eu,cn,gb,jp'});

const news = {
  all: {feedMode: 'all_symbols'},
  gold: {feedMode: 'symbol', symbol: GOLD},
  crypto: {feedMode: 'market', market: 'crypto'}
};
const nsbody = $('nsbody'), panes = {};
function showNews(k) {
  for (const b of $('ntabs').children) b.setAttribute('aria-pressed', b.dataset.k === k);
  for (const p in panes) panes[p].style.display = p === k ? 'block' : 'none';
  if (!panes[k]) {
    const d = document.createElement('div'); nsbody.append(d); panes[k] = d;
    if (k === 'cal') tv(d, 'events', {...base, ...ar, width: '100%', height: '100%', importanceFilter: '0,1', countryFilter: 'us,eu'});
    else tv(d, 'timeline', {...base, ...ar, ...news[k], displayMode: 'regular', width: '100%', height: '100%'});
  }
}
$('ntabs').onclick = e => { const b = e.target.closest('button'); if (b) showNews(b.dataset.k); };
showNews('all');

const charts = {gold: GOLD, btc: 'BINANCE:BTCUSDT'};
function showChart(k) {
  for (const b of $('ctabs').children) b.setAttribute('aria-pressed', b.dataset.s === k);
  tv('chartBox', 'advanced-chart', {autosize: true, symbol: charts[k], interval: '15', timezone: 'Africa/Cairo', theme: 'light', style: '1', locale: 'en', allow_symbol_change: true, hide_side_toolbar: false, studies: ['STD;RSI', 'STD;EMA'], support_host: 'https://www.tradingview.com'});
}
$('ctabs').onclick = e => { const b = e.target.closest('button'); if (b) showChart(b.dataset.s); };
showChart('gold');

/* 4. Breaking-news ticker (crypto headlines feed, keyless) */
const track = $('track');
let mx = 0, mw = 0, last = performance.now();
function marquee(t) {
  const dt = t - last; last = t;
  if (mw > 0) { mx += dt * 0.06; if (mx > mw) mx = -$('marq').clientWidth; track.style.transform = 'translateX(' + mx + 'px)'; }
  requestAnimationFrame(marquee);
}
const GN = 'https://news.google.com/rss/search?q=' + encodeURIComponent('الذهب OR بيتكوين OR الدولار') + '&hl=ar&gl=EG&ceid=EG:ar';
async function loadHeadlines() {
  let items = [];
  try { // Arabic headlines on gold, bitcoin and the dollar (Google News via rss2json, keyless, CORS-enabled)
    const r = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(GN));
    const j = await r.json();
    if (j.status === 'ok') items = (j.items || []).slice(0, 25).map(n => { const m = String(n.title).match(/^(.*)\s+-\s+([^-]+)$/); return {t: m ? m[1] : n.title, s: m ? m[2] : (n.author || 'Google News'), u: n.link}; });
  } catch (e) {}
  if (!items.length) {
    try { // backup: English crypto headlines
      const r = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN&sortOrder=latest');
      const j = await r.json();
      items = (Array.isArray(j.Data) ? j.Data : []).slice(0, 25).map(n => ({t: n.title, s: n.source_info?.name || n.source, u: n.url}));
    } catch (e) {}
  }
  if (!items.length) { if (!track.dataset.ok) $('newsbar').style.display = 'none'; return; }
  track.dataset.ok = 1; $('newsbar').style.display = '';
  track.innerHTML = items.map(n => '<a href="' + esc(n.u) + '" target="_blank" rel="noopener"><b>' + esc(n.s) + '</b>' + esc(n.t) + '</a>').join('');
  mw = track.scrollWidth; mx = -$('marq').clientWidth;
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(marquee);
loadHeadlines(); setInterval(loadHeadlines, 120000);

/* 5. Bitcoin live feed (Binance) */
const REST = ['https://data-api.binance.vision', 'https://api.binance.com'];
const WSS = ['wss://data-stream.binance.vision/stream?streams=btcusdt@trade/btcusdt@ticker', 'wss://stream.binance.com:9443/stream?streams=btcusdt@trade/btcusdt@ticker'];
const st = {px: null, prev: null, open24: null, chgPct: null, lastT: 0, lat: null, spark: []};
async function api(path) {
  for (const b of REST) { try { const r = await fetch(b + path); if (r.ok) return await r.json(); } catch (e) {} }
  throw new Error('rest');
}
let wsi = 0, ws, pollT;
function connect() {
  try { ws = new WebSocket(WSS[wsi % WSS.length]); } catch (e) { return retry(); }
  let opened = false;
  ws.onopen = () => { opened = true; clearInterval(pollT); pollT = null; };
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data), d = m.data || m;
    if (d.e === 'trade') tick(+d.p, d.T);
    else if (d.e === '24hrTicker') { st.open24 = +d.o; st.chgPct = +d.P; }
  };
  ws.onclose = () => { if (!opened) wsi++; retry(); };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}
function retry() {
  if (!pollT) pollT = setInterval(async () => { try { const j = await api('/api/v3/ticker/price?symbol=BTCUSDT'); tick(+j.price, Date.now()); } catch (e) {} }, 1000);
  setTimeout(connect, 2000);
}
function tick(p, t) {
  st.prev = st.px; st.px = p; st.lastT = Date.now();
  const l = Date.now() - t; st.lat = l >= 0 && l < 10000 ? l : null;
  if (st.spark.length) st.spark[st.spark.length - 1] = p;
  dirty = true;
}
let dirty = false;
function paint() {
  if (dirty && st.px != null) {
    dirty = false;
    const el = $('btcPx');
    el.textContent = '$' + fmt(st.px);
    if (st.prev != null && st.prev !== st.px) {
      el.classList.toggle('up', st.px > st.prev); el.classList.toggle('dn', st.px < st.prev);
    }
    if (st.open24) {
      const ch = st.px - st.open24, pc = ch / st.open24 * 100, c = $('btcChg');
      c.textContent = (ch >= 0 ? '+' : '') + fmt(ch) + '  (' + (pc >= 0 ? '+' : '') + fmt(pc) + '%)  24h';
      c.className = 'chg num ' + (ch >= 0 ? 'up' : 'dn');
    }
    drawSpark();
  }
  requestAnimationFrame(paint);
}
requestAnimationFrame(paint);
setInterval(() => {
  if (!st.lastT) return;
  const a = (Date.now() - st.lastT) / 1000;
  $('btcAge').textContent = a < 1 ? 'now' + (st.lat != null ? ' · ' + st.lat + 'ms delay' : '') : a.toFixed(1) + 's ago';
}, 200);
function drawSpark() {
  const svg = $('btcSpark'), w = svg.clientWidth || 300, h = 56, a = st.spark;
  if (a.length < 2) return;
  const mn = Math.min(...a), mxv = Math.max(...a), r = mxv - mn || 1;
  const pts = a.map((v, i) => (i / (a.length - 1) * w).toFixed(1) + ',' + (h - 4 - (v - mn) / r * (h - 8)).toFixed(1)).join(' ');
  const up = a[a.length - 1] >= a[0], col = up ? '#0b8f57' : '#d23b41';
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.innerHTML = '<polyline points="0,' + h + ' ' + pts + ' ' + w + ',' + h + '" fill="' + col + '" fill-opacity=".06" stroke="none"/><polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="1.6"/>';
}
const sparkRO = new ResizeObserver(drawSpark); sparkRO.observe($('btcSpark'));

/* 6. Indicators */
const ema = (a, n) => { const k = 2 / (n + 1), o = []; let e = a[0]; a.forEach((v, i) => { e = i ? v * k + e * (1 - k) : v; o.push(e); }); return o; };
function rsi(a, n = 14) {
  if (a.length <= n) return null;
  let g = 0, l = 0;
  for (let i = 1; i <= n; i++) { const d = a[i] - a[i - 1]; d > 0 ? g += d : l -= d; }
  g /= n; l /= n;
  for (let i = n + 1; i < a.length; i++) { const d = a[i] - a[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}
function atr(k, n = 14) {
  const tr = k.map((c, i) => i ? Math.max(c.h - c.l, Math.abs(c.h - k[i - 1].c), Math.abs(c.l - k[i - 1].c)) : c.h - c.l);
  let a = tr.slice(0, n).reduce((s, v) => s + v, 0) / n;
  for (let i = n; i < tr.length; i++) a = (a * (n - 1) + tr[i]) / n;
  return a;
}
function levels(k, px) {
  const w = 3, hi = [], lo = [], s = k.slice(-160);
  for (let i = w; i < s.length - w; i++) {
    let isH = true, isL = true;
    for (let j = i - w; j <= i + w; j++) { if (s[j].h > s[i].h) isH = false; if (s[j].l < s[i].l) isL = false; }
    if (isH) hi.push(s[i].h); if (isL) lo.push(s[i].l);
  }
  const res = hi.filter(v => v > px).sort((a, b) => a - b)[0] ?? Math.max(...s.slice(-50).map(c => c.h));
  const sup = lo.filter(v => v < px).sort((a, b) => b - a)[0] ?? Math.min(...s.slice(-50).map(c => c.l));
  return {sup, res};
}
function analyze(k, px) {
  if (!k || k.length < 60) return null;
  const c = k.map(x => x.c); c[c.length - 1] = px; k[k.length - 1].c = px;
  const e20 = ema(c, 20).at(-1), e50 = ema(c, 50).at(-1), e200 = ema(c, Math.min(200, c.length - 1)).at(-1);
  const m12 = ema(c, 12), m26 = ema(c, 26), macd = m12.map((v, i) => v - m26[i]), sig = ema(macd, 9), hist = macd.at(-1) - sig.at(-1);
  const r = rsi(c), A = atr(k), L = levels(k, px);
  let sc = 0; const why = [];
  if (px > e50) { sc++; why.push('السعر فوق متوسط 50 (' + fmt(e50, 0) + ')'); } else { sc--; why.push('السعر تحت متوسط 50 (' + fmt(e50, 0) + ')'); }
  if (e20 > e50) { sc++; why.push('متوسط 20 فوق 50: الزخم صاعد'); } else { sc--; why.push('متوسط 20 تحت 50: الزخم نازل'); }
  if (px > e200) { sc++; why.push('فوق متوسط 200: الاتجاه الكبير صاعد'); } else { sc--; why.push('تحت متوسط 200: الاتجاه الكبير نازل'); }
  if (hist > 0) { sc++; why.push('MACD إيجابي'); } else { sc--; why.push('MACD سلبي'); }
  if (r > 55) sc += .5; else if (r < 45) sc -= .5;
  if (r >= 70) why.push('RSI ' + fmt(r, 0) + ': تشبّع شراء'); else if (r <= 30) why.push('RSI ' + fmt(r, 0) + ': تشبّع بيع'); else why.push('RSI ' + fmt(r, 0));
  const bias = sc >= 2 ? 'bull' : sc <= -2 ? 'bear' : 'neu';
  return {px, e20, e50, e200, r, A, sup: L.sup, res: L.res, sc, bias, why, above200: px > e200};
}
/* 7. Agent and board */
const BN = {bull: 'صاعد', bear: 'هابط', neu: 'محايد'};
const TFS = ['15m', '1h', '4h', '1d'], TFN = {'15m': '15 دقيقة', '1h': 'ساعة', '4h': '4 ساعات', '1d': 'يومي'}, TFE = {'15m': '15m', '1h': '1H', '4h': '4H', '1d': 'Daily'};
const K = {}, R = {};
let curTF = '1h';
async function loadK(tf) {
  const j = await api('/api/v3/klines?symbol=BTCUSDT&interval=' + tf + '&limit=300');
  K[tf] = j.map(x => ({t: x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4]}));
}
async function loadAll() {
  await Promise.all(TFS.map(tf => loadK(tf).catch(() => {})));
  try {
    const m = await api('/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=90');
    st.spark = m.map(x => +x[4]); if (st.px) st.spark[st.spark.length - 1] = st.px;
    if (!st.px) { st.px = st.spark.at(-1); st.lastT = 0; dirty = true; }
  } catch (e) {}
  if (!st.open24) { try { const t = await api('/api/v3/ticker/24hr?symbol=BTCUSDT'); st.open24 = +t.openPrice; dirty = true; } catch (e) {} }
  recompute();
}
let sparkMin = -1;
setInterval(() => { // roll the 1m sparkline
  const m = Math.floor(Date.now() / 60000);
  if (sparkMin !== -1 && m !== sparkMin && st.px) { st.spark.push(st.px); if (st.spark.length > 90) st.spark.shift(); }
  sparkMin = m;
}, 1000);
function recompute() {
  if (!st.px) return;
  for (const tf of TFS) if (K[tf]) R[tf] = analyze(K[tf], st.px);
  renderAgent(); renderTable();
}
setInterval(recompute, 2000);
setInterval(loadAll, 60000);

function renderTable() {
  $('tbl').innerHTML = TFS.map(tf => {
    const a = R[tf]; if (!a) return '<tr><td>' + TFE[tf] + '</td><td>—</td><td>—</td><td>—</td></tr>';
    return '<tr><td>' + TFE[tf] + '</td><td><b class="' + a.bias + ' ar">' + BN[a.bias] + '</b></td><td class="num">' + fmt(a.r, 1) + '</td><td>' + (a.above200 ? 'Yes' : 'No') + '</td></tr>';
  }).join('');
}
function cairo() {
  const p = new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Cairo', hour: 'numeric', minute: 'numeric', hourCycle: 'h23', weekday: 'short'}).formatToParts(new Date());
  const g = t => p.find(x => x.type === t)?.value;
  return {h: +g('hour'), m: +g('minute'), wd: g('weekday')};
}
function sessions() {
  const u = new Date().getUTCHours() + new Date().getUTCMinutes() / 60, wd = new Date().getUTCDay();
  const fxOpen = !(wd === 6 || (wd === 5 && u >= 22) || (wd === 0 && u < 22));
  const S = [['Asia (Tokyo)', 0, 9], ['London', 8, 17], ['New York', 13, 22]];
  return {fxOpen, list: S.map(([n, a, b]) => ({n, on: fxOpen && u >= a && u < b}))};
}
function renderAgent() {
  const c = cairo(), s = sessions();
  $('hello').textContent = c.h < 12 ? 'Good morning' : 'Good evening';
  const d = new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}).format(new Date());
  $('today').textContent = d + ' Cairo time · ' + (s.fxOpen ? 'Gold and FX market open' : 'Gold and FX market closed for the weekend, Bitcoin trades 24/7');
  $('sess').innerHTML = s.list.map(x => '<span class="' + (x.on ? 'on' : '') + '">' + x.n + (x.on ? ' · open' : '') + '</span>').join('');
  const a = R[curTF]; if (!a) return;
  const tag = $('biasTag'); tag.textContent = BN[a.bias]; tag.className = 'bias ' + a.bias;
  $('meterDot').style.left = ((Math.max(-4.5, Math.min(4.5, a.sc)) + 4.5) / 9 * 100) + '%';
  $('aPx').textContent = fmt(a.px, 0); $('aRsi').textContent = fmt(a.r, 1); $('aSup').textContent = fmt(a.sup, 0); $('aRes').textContent = fmt(a.res, 0);
  $('why').innerHTML = a.why.map(w => '<li>' + w + '</li>').join('');
  const big = R['1d'], mid = R['4h'];
  const stopL = a.sup - a.A, stopS = a.res + a.A;
  let plan = '';
  $('planT').textContent = 'خطة النهارده لبيتكوين (فريم ' + TFN[curTF] + ')';
  if (a.bias === 'bull') plan = '<p><b>الميل: شراء.</b> أحسن دخول على رجوع قرب الدعم <span class="num">' + fmt(a.sup, 0) + '</span>، وقف الخسارة تحت <span class="num">' + fmt(stopL, 0) + '</span> (الدعم ناقص ATR)، والهدف الأول المقاومة <span class="num">' + fmt(a.res, 0) + '</span>.</p>';
  else if (a.bias === 'bear') plan = '<p><b>الميل: بيع.</b> أحسن دخول على ارتداد قرب المقاومة <span class="num">' + fmt(a.res, 0) + '</span>، وقف الخسارة فوق <span class="num">' + fmt(stopS, 0) + '</span> (المقاومة زائد ATR)، والهدف الأول الدعم <span class="num">' + fmt(a.sup, 0) + '</span>.</p>';
  else plan = '<p><b>الميل: انتظار.</b> السعر محصور بين <span class="num">' + fmt(a.sup, 0) + '</span> و<span class="num">' + fmt(a.res, 0) + '</span>. استنى إغلاق شمعة واضح فوق المقاومة للشراء أو تحت الدعم للبيع.</p>';
  if (big) plan += '<p>الاتجاه اليومي: <b>' + BN[big.bias] + '</b>' + (mid ? '، و4 ساعات: <b>' + BN[mid.bias] + '</b>' : '') + '. ' + (big.bias !== 'neu' && a.bias !== 'neu' && big.bias !== a.bias ? 'الفريم ده عكس اليومي، فخلي الصفقة أصغر والهدف أقرب.' : 'الفريمات متفقة أكتر، والصفقة مع الاتجاه أأمن.') + '</p>';
  plan += '<p>متوسط حركة الشمعة (ATR): <span class="num">' + fmt(a.A, 0) + '</span>$. ' + (s.list.find(x => x.n === 'New York').on ? 'جلسة نيويورك مفتوحة: السيولة والتذبذب أعلى.' : '') + '</p>';
  $('planB').innerHTML = plan;
  const dos = ['حط وقف خسارة مع كل صفقة قبل ما تدخل', 'خاطر بـ 1 لـ 2% بس من رأس مالك في الصفقة', 'شوف الأجندة قبل أخبار أمريكا القوية'];
  const donts = [];
  if (a.r >= 70) donts.push('ماتشتريش وهو مشدود (RSI فوق 70)، استنى تصحيح');
  if (a.r <= 30) donts.push('ماتبيعش في القاع (RSI تحت 30)، ممكن يرتد');
  if (a.bias === 'bull') { dos.unshift('دوّر على شراء مع الاتجاه'); donts.push('ماتبيعش عكس الاتجاه الصاعد'); }
  if (a.bias === 'bear') { dos.unshift('دوّر على بيع مع الاتجاه'); donts.push('ماتشتريش عكس الاتجاه الهابط'); }
  if (a.bias === 'neu') donts.push('ماتدخلش في نص الرينج من غير كسر واضح');
  donts.push('ماتزوّدش اللوت علشان تعوّض خسارة');
  $('doL').innerHTML = dos.slice(0, 4).map(x => '<li>' + x + '</li>').join('');
  $('dontL').innerHTML = donts.slice(0, 4).map(x => '<li>' + x + '</li>').join('');
}
$('tfs').onclick = e => { const b = e.target.closest('button'); if (!b) return; curTF = b.dataset.tf; for (const x of $('tfs').children) x.setAttribute('aria-pressed', x === b); renderAgent(); };

/* 8. Chat (rules on live data) */
const msgs = $('msgs');
function say(t, me) { const d = document.createElement('div'); d.className = 'm ' + (me ? 'me' : 'bot'); d.textContent = t; msgs.append(d); msgs.scrollTop = msgs.scrollHeight; }
function answer(q) {
  const a = R[curTF], s = sessions(); q = q.toLowerCase();
  const isGold = /دهب|ذهب|gold|xau/.test(q), isBtc = /بيتكوين|بتكوين|btc|bitcoin|كوين/.test(q);
  if (isGold) return 'الدهب: بص على مؤشر الدهب اللي فوق الشات، ده متحسب لحظيا على نفس سعر ' + GOLD_NAME + ' XAU/USD. اختار الفريم اللي بتتداول عليه (15 دقيقة للسكالب، ساعة أو 4 ساعات للسوينج).\n' + (s.fxOpen ? 'السوق مفتوح دلوقتي.' : 'سوق الدهب مقفول دلوقتي، بيفتح الأحد بالليل.') + '\nوقبل أي صفقة: شوف الأجندة، أخبار أمريكا بتحرك الدهب جامد.';
  if (!a) return 'لسه بحمّل البيانات، ثواني وأرد عليك.';
  if (/سعر|بكام|كام/.test(q)) return 'بيتكوين دلوقتي ' + fmt(st.px) + '$ من Binance.' + (st.open24 ? ' التغير في 24 ساعة ' + fmt((st.px - st.open24) / st.open24 * 100) + '%.' : '');
  if (/اشتري|أشتري|شراء|buy|ادخل|أدخل/.test(q)) return a.bias === 'bull' ? 'على فريم ' + TFN[curTF] + ' الميل شراء. الأفضل تستنى رجوع قرب ' + fmt(a.sup, 0) + '، وقفك تحت ' + fmt(a.sup - a.A, 0) + '، وهدفك الأول ' + fmt(a.res, 0) + '.' + (a.r >= 70 ? '\nبس RSI فوق 70، فماتطاردش السعر.' : '') : a.bias === 'bear' ? 'لأ، الميل على فريم ' + TFN[curTF] + ' هابط. الشراء دلوقتي ضد الاتجاه. لو مصمم، استنى إغلاق فوق ' + fmt(a.res, 0) + '.' : 'السوق محايد بين ' + fmt(a.sup, 0) + ' و' + fmt(a.res, 0) + '. استنى إغلاق فوق ' + fmt(a.res, 0) + ' قبل ما تشتري.';
  if (/ابيع|أبيع|بيع|sell|شورت/.test(q)) return a.bias === 'bear' ? 'على فريم ' + TFN[curTF] + ' الميل بيع. الأفضل بيع على ارتداد قرب ' + fmt(a.res, 0) + '، وقفك فوق ' + fmt(a.res + a.A, 0) + '، وهدفك ' + fmt(a.sup, 0) + '.' : a.bias === 'bull' ? 'الميل صاعد، فالبيع دلوقتي ضد الاتجاه. لو هتبيع، استنى كسر وإغلاق تحت ' + fmt(a.sup, 0) + '.' : 'محايد. البيع يبقى بعد إغلاق تحت ' + fmt(a.sup, 0) + '.';
  if (/دعم|مقاوم|مستوي|مستوى|level/.test(q)) return 'فريم ' + TFN[curTF] + ': الدعم الأقرب ' + fmt(a.sup, 0) + ' والمقاومة الأقرب ' + fmt(a.res, 0) + '. متوسط الحركة ATR حوالي ' + fmt(a.A, 0) + '$.';
  if (/خطة|النهارده|اعمل ايه|أعمل إيه|plan/.test(q)) return [...$('planB').children].map(p => p.textContent).join('\n');
  if (/اخبار|أخبار|news/.test(q)) return 'الأخبار بتنزل لحظة بلحظة في شاشة الأخبار فوق وفي الشريط الأحمر. وأهم أخبار الأسبوع في الأجندة تحت.';
  if (/rsi|اتجاه|ترند|trend/.test(q) || isBtc) return 'بيتكوين على فريم ' + TFN[curTF] + ': ' + BN[a.bias] + '. RSI ' + fmt(a.r, 1) + '. ' + a.why.slice(0, 3).join('، ') + '.';
  if (/مخاطر|لوت|رأس|راس|risk/.test(q)) return 'القاعدة: ماتخاطرش بأكتر من 1 لـ 2% من حسابك في الصفقة. يعني لو حسابك 1000$ ووقفك 20$ للأونصة، اللوت يبقى صغير بحيث الخسارة ماتعديش 10 لـ 20$.';
  return 'اسألني عن: سعر بيتكوين، أشتري ولا أبيع، الدعم والمقاومة، خطة النهارده، الدهب، أو إدارة المخاطر.';
}
const chips = ['خطة النهارده', 'أشتري بيتكوين؟', 'الدعم والمقاومة', 'الدهب', 'إدارة المخاطر'];
$('chips').innerHTML = chips.map(c => '<button type="button">' + c + '</button>').join('');
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { say(b.textContent, 1); say(answer(b.textContent)); } };
$('cf').onsubmit = e => { e.preventDefault(); const v = $('ci').value.trim(); if (!v) return; $('ci').value = ''; say(v, 1); say(answer(v)); };
say('أهلا، أنا وكيل Kaseeb. بقرا بيتكوين من الأسعار الحية، والدهب من مؤشر ' + GOLD_NAME + ' اللي فوقي. اسألني.');

/* 9. Signals and academy */
const SIDE = {buy: 'شراء', sell: 'بيع', 'شراء': 'شراء', 'بيع': 'بيع'};
const STATUS = {open: 'مفتوحة', tp: 'ضربت الهدف', sl: 'ضربت الوقف', closed: 'اتقفلت'};
const whenAr = t => new Intl.DateTimeFormat('ar-EG', {timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}).format(new Date(t));
function renderSignals(list, admin) {
  if (!list.length) {
    $('sigList').innerHTML = '<div class="sigi"><svg width="26" height="26" viewBox="0 0 24 24" style="color:#a97a22"><use href="#wa"/></svg><span>أول توصية النهارده هتوصلك على الواتساب أول ما تنزل.</span></div>';
    return;
  }
  $('sigList').innerHTML = list.map(s => {
    const side = SIDE[s.side] || esc(s.side), cls = s.side === 'sell' || s.side === 'بيع' ? 'sell' : 'buy';
    const st = s.status ? '<span class="st ' + esc(s.status) + '">' + (STATUS[s.status] || '') + '</span>' : '';
    const time = s.created_at ? whenAr(s.created_at) : esc(s.time || '');
    const acts = admin && s.id != null ? '<div class="acts" data-id="' + esc(s.id) + '"><button type="button" data-a="tp">ضرب الهدف</button><button type="button" data-a="sl">ضرب الوقف</button><button type="button" data-a="closed">اقفلها</button><button type="button" data-a="wa">ابعتها واتساب</button><button type="button" class="del" data-a="del">امسح</button></div>' : '';
    return '<div class="sigi"><b class="num">' + esc(s.asset) + '</b><span class="side ' + cls + '">' + side + '</span><span>دخول <span class="num">' + esc(s.entry) + '</span> · وقف <span class="num">' + esc(s.sl) + '</span> · هدف <span class="num">' + esc(s.tp) + '</span></span>' + st + '<small>' + time + '</small>' + (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + acts + '</div>';
  }).join('');
}
renderSignals(SIGNALS, false);
const C = [
  ['Trading basics', 'Spread, lot size and leverage, and how to open and close a trade on MT5.', 'M4 19h16M6 16l4-5 3 3 5-7'],
  ['Technical analysis', 'Trend, support and resistance, RSI and moving averages, and reading candles.', 'M5 20V9m5 11V4m5 16v-8m5 8V7'],
  ['Risk management', 'Position size, stop loss and risk-to-reward. The course that matters most.', 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z'],
  ['Gold and Bitcoin', 'How news and the dollar move gold, and how the crypto market behaves.', 'M4 18l3-9h10l3 9zM9 9l1.5-4h3L15 9']
];
$('courses').innerHTML = C.map(c => '<article class="course"><div class="n"><svg viewBox="0 0 24 24" fill="none" stroke="#a97a22" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + c[2] + '"/></svg></div><h3>' + c[0] + '</h3><p>' + c[1] + '</p><a target="_blank" rel="noopener" href="' + waLink('عايز أحجز كورس: ' + c[0]) + '">Book on WhatsApp</a></article>').join('');

/* 10. App install (PWA) */
let deferred;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('install').style.display = 'inline-flex'; });
$('install').onclick = async e => { e.preventDefault(); if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('install').style.display = 'none'; };
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone) $('iosHint').style.display = 'block';
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});


/* 11. Login and desk (Supabase)
   Hesham = admin: posts and manages signals, writes the day's note.
   Khaled = viewer: sees everything, changes nothing. Supabase enforces this on the server. */
const SB_ON = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
const gate = $('gate');
let sb = null, me = null, sigs = [];
const show = (el, on) => { el.hidden = !on; };
function toEmail(u) { u = u.trim().toLowerCase(); return u.includes('@') ? u : u + '@' + (CFG.LOGIN_DOMAIN || 'kaseeb.app'); }
async function loadSignals() {
  const {data, error} = await sb.from('signals').select('*').order('created_at', {ascending: false}).limit(50);
  if (!error) { sigs = data; renderSignals(sigs, me?.role === 'admin'); }
}
async function loadNote() {
  const {data} = await sb.from('desk_note').select('body,updated_at').eq('id', 1).maybeSingle();
  const body = data?.body?.trim();
  $('noteBody').textContent = body || 'مفيش ملاحظة لسه.';
  if (me?.role === 'admin') $('noteTa').value = data?.body || '';
}
async function enter(user) {
  const {data: prof} = await sb.from('profiles').select('username,display_name,role').eq('id', user.id).maybeSingle();
  if (!prof) { $('gErr').textContent = 'This account has no access to KASEEB.'; await sb.auth.signOut(); show(gate, true); return; }
  me = prof;
  show(gate, false); show($('signIn'), false); show($('who'), true);
  $('whoName').textContent = prof.display_name;
  $('whoRole').textContent = prof.role === 'admin' ? 'Admin' : 'View only';
  const admin = prof.role === 'admin';
  show($('deskNote'), true); show($('noteEdit'), admin); show($('sigForm'), admin);
  await Promise.all([loadSignals(), loadNote()]);
  sb.channel('desk').on('postgres_changes', {event: '*', schema: 'public', table: 'signals'}, loadSignals)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'desk_note'}, loadNote).subscribe();
}
async function startAuth() {
  if (!SB_ON) { show(gate, false); return; }      // not set up yet: site stays open
  sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  const {data} = await sb.auth.getSession();
  if (data.session) await enter(data.session.user);
  else { show(gate, !!CFG.LOCK_SITE); show($('signIn'), !CFG.LOCK_SITE); }
}
$('gateForm').onsubmit = async e => {
  e.preventDefault();
  if (!sb) return;
  $('gErr').textContent = ''; $('gBtn').disabled = true; $('gBtn').textContent = 'Signing in…';
  const {data, error} = await sb.auth.signInWithPassword({email: toEmail($('gUser').value), password: $('gPass').value});
  $('gBtn').disabled = false; $('gBtn').textContent = 'Sign in';
  if (error) { $('gErr').textContent = 'Wrong username or password.'; return; }
  $('gPass').value = '';
  await enter(data.user);
};
$('signIn').onclick = () => show(gate, true);
$('signOut').onclick = async () => { if (sb) await sb.auth.signOut(); location.reload(); };
$('noteSave').onclick = async () => {
  const {error} = await sb.from('desk_note').update({body: $('noteTa').value, updated_at: new Date().toISOString()}).eq('id', 1);
  $('noteMsg').textContent = error ? 'محصلش حفظ، جرب تاني' : 'اتحفظت';
  if (!error) loadNote();
  setTimeout(() => { $('noteMsg').textContent = ''; }, 3000);
};
$('sigForm').onsubmit = async e => {
  e.preventDefault();
  const row = {asset: $('fAsset').value, side: $('fSide').value, entry: +$('fEntry').value, sl: +$('fSl').value, tp: +$('fTp').value, note: $('fNote').value.trim()};
  const {error} = await sb.from('signals').insert(row);
  $('sigMsg').textContent = error ? 'محصلش نشر، جرب تاني' : 'اتنشرت';
  if (!error) { for (const id of ['fEntry', 'fSl', 'fTp', 'fNote']) $(id).value = ''; loadSignals(); }
  setTimeout(() => { $('sigMsg').textContent = ''; }, 3000);
};
$('sigList').onclick = async e => {
  const b = e.target.closest('button[data-a]'); if (!b || me?.role !== 'admin') return;
  const id = +b.parentElement.dataset.id, a = b.dataset.a, s = sigs.find(x => x.id === id);
  if (a === 'wa') {
    const t = 'توصية KASEEB\n' + s.asset + ' · ' + SIDE[s.side] + '\nدخول: ' + s.entry + '\nوقف خسارة: ' + s.sl + '\nهدف: ' + s.tp + (s.note ? '\n' + s.note : '') + '\nللتعليم فقط، وليست نصيحة مالية.';
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
    return;
  }
  if (a === 'del') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'متأكد؟ دوس تاني'; return; }
    await sb.from('signals').delete().eq('id', id);
  } else await sb.from('signals').update({status: a}).eq('id', id);
  loadSignals();
};
startAuth();

connect();
loadAll();
}
