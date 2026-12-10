/* =========================================================
   ABI STORE — APP LOGIC
   ========================================================= */
(() => {
'use strict';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const money = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WA_NUM = '6289603532926';
const state = { view: 'home', user: null, products: [], filter: 'ALL', promo: null, order: null, zoom: 1, surah: 1 };

/* ---------------- TOAST ---------------- */
function toast(msg, type = 'ok', ms = 3200) {
  const icons = { ok: ic('checkCircle'), err: ic('xCircle'), warn: ic('alert'), info: ic('info') };
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = '<span class="ti">' + (icons[type] || icons.info) + '</span><span>' + esc(msg) + '</span>';
  $('#toastWrap').appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .4s, transform .4s'; el.style.opacity = '0'; el.style.transform = 'translateX(30px)'; setTimeout(() => el.remove(), 420); }, ms);
}

/* ---------------- THEME + VIDEO ---------------- */
const THEME_KEY = 'abi_theme', VID_KEY = 'abi_video_on';
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem(THEME_KEY, t);
  const icon = $('#themeIcon');
  if (icon) icon.innerHTML = t === 'dark'
    ? '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'
    : '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9"/>';
}
function toggleVideo() {
  const v = $('#bgVideo');
  const on = localStorage.getItem(VID_KEY) !== '0';
  if (on) { v.pause(); localStorage.setItem(VID_KEY, '0'); $('#bgIcon').innerHTML = ic('pause'); }
  else { v.play().catch(() => {}); localStorage.setItem(VID_KEY, '1'); $('#bgIcon').innerHTML = ic('film'); }
  toast('Efek video ' + (on ? 'dimatikan' : 'diaktifkan'), 'info', 1800);
}

/* ---------------- MODAL ---------------- */
function openModal(title, sub, bodyHTML, wide) {
  $('#modalTitle').textContent = title;
  $('#modalSub').textContent = sub || '';
  $('#modalBody').innerHTML = bodyHTML;
  const box = $('#modalBox');
  box.classList.toggle('wide', !!wide);
  $('#modalBack').classList.add('open');
  document.body.classList.add('no-scroll');
  return $('#modalBody');
}
function closeModal() { $('#modalBack').classList.remove('open'); document.body.classList.remove('no-scroll'); }
$('#modalX').addEventListener('click', closeModal);
$('#modalBack').addEventListener('click', e => { if (e.target === $('#modalBack')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeZoom(); } });

/* ---------------- QRIS ZOOM ---------------- */
const zCanvas = $('#zoomCanvas'), zImg = $('#zoomImg');
let zScale = 1, zPanX = 0, zPanY = 0, dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
function applyZoom() {
  zImg.style.transform = 'translate(' + zPanX + 'px,' + zPanY + 'px) scale(' + zScale + ')';
  $('#zoomLabel').textContent = Math.round(zScale * 100) + '%';
}
function openZoom(src) {
  if (src) zImg.src = src;
  zScale = 1; zPanX = 0; zPanY = 0; applyZoom();
  $('#zoomStage').classList.add('open');
  document.body.classList.add('no-scroll');
}
function closeZoom() { $('#zoomStage').classList.remove('open'); document.body.classList.remove('no-scroll'); }
$('#zoomIn').addEventListener('click', () => { zScale = Math.min(4, zScale + 0.25); applyZoom(); });
$('#zoomOut').addEventListener('click', () => { zScale = Math.max(0.5, zScale - 0.25); applyZoom(); });
$('#zoomReset').addEventListener('click', () => { zScale = 1; zPanX = 0; zPanY = 0; applyZoom(); });
$('#zoomClose').addEventListener('click', closeZoom);
zCanvas.addEventListener('click', e => { if (e.target === zCanvas) closeZoom(); });
zCanvas.addEventListener('wheel', e => { e.preventDefault(); zScale = Math.max(0.5, Math.min(4, zScale + (e.deltaY < 0 ? 0.15 : -0.15))); applyZoom(); }, { passive: false });
zCanvas.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; sy = e.clientY; ox = zPanX; oy = zPanY; zCanvas.classList.add('dragging'); zCanvas.setPointerCapture(e.pointerId); });
zCanvas.addEventListener('pointermove', e => { if (!dragging) return; zPanX = ox + (e.clientX - sx); zPanY = oy + (e.clientY - sy); applyZoom(); });
zCanvas.addEventListener('pointerup', e => { dragging = false; zCanvas.classList.remove('dragging'); });

/* ---------------- SCHEDULE ---------------- */
function toMin(t) { const p = String(t || '00:00').split(':'); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }
function scheduleState() {
  const s = DB.settings();
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const open = toMin(s.openTime), close = toMin(s.closeTime);
  const isOpen = close > open ? (cur >= open && cur < close) : (cur >= open || cur < close);
  let next = '';
  if (!isOpen) {
    const target = cur < open ? open : close;
    const diff = target - cur; if (diff < 0) diff += 1440;
    const h = Math.floor(diff / 60), m = diff % 60;
    next = (cur < open ? 'Buka dalam ' : 'Buka lagi dalam ') + h + 'j ' + m + 'm';
  }
  return { isOpen, next, openTime: s.openTime, closeTime: s.closeTime, s };
}
function renderSchedule() {
  const st = scheduleState();
  $('#openTimeTxt').textContent = st.openTime;
  $('#closeTimeTxt').textContent = st.closeTime;
  $('#heroBadge').textContent = 'Terbuka ' + st.openTime + ' – ' + st.closeTime;
  const chip = $('#statusChip'); chip.classList.toggle('open', st.isOpen); chip.classList.toggle('closed', !st.isOpen);
  $('#statusText').textContent = st.isOpen ? 'Buka' : 'Tutup';
  const oc = $('#openChip'); oc.classList.toggle('open', st.isOpen); oc.classList.toggle('closed', !st.isOpen);
  $('#openChipText').textContent = st.isOpen ? 'Buka sekarang' : 'Tutup';
  const box = $('#scheduleBox');
  const rows = [
    [ic('clock'), 'Jam buka', st.openTime],
    [ic('clock'), 'Jam tutup', st.closeTime],
    [ic('calendar'), 'Hari Operasional', 'Setiap hari'],
    [st.isOpen ? ic('play') : ic('pause'), 'Status', st.isOpen ? 'Sedang buka' : (st.next || 'Tutup')]
  ];
  box.innerHTML = rows.map(r => '<div class="prayer-row' + (r[1] === 'Status' ? ' next' : '') + '"><span>' + r[0] + '</span><span class="nm">' + r[1] + '</span><span class="tm">' + esc(r[2]) + '</span></div>').join('');
}

/* ---------------- PRAYER ---------------- */
const PRAYER_FALLBACK = { Fajr: '04:32', Dhuhr: '11:54', Asr: '15:07', Maghrib: '18:02', Isha: '19:11' };
async function loadPrayer() {
  const s = DB.settings();
  const city = s.prayerCity || 'Jakarta';
  const key = 'abi_prayer_' + new Date().toDateString() + '_' + city;
  const cached = localStorage.getItem(key);
  if (cached) { renderPrayer(JSON.parse(cached)); return; }
  let data = null;
  try {
    const url = 'https://api.aladhan.com/v1/timingsByCity?city=' + encodeURIComponent(city) + '&country=' + encodeURIComponent(s.prayerCountry || 'Indonesia') + '&method=' + (s.prayerMethod || 20);
    const res = await fetch(url, { cache: 'no-store' });
    const j = await res.json();
    if (j && j.data && j.data.timings) {
      const t = j.data.timings;
      data = { Fajr: t.Fajr, Dhuhr: t.Dhuhr, Asr: t.Asr, Maghrib: t.Maghrib, Isha: t.Isha };
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch (e) { data = null; }
  renderPrayer(data || PRAYER_FALLBACK);
}
function renderPrayer(t) {
  const names = [['Fajr', 'Subuh'], ['Dhuhr', 'Dzuhur'], ['Asr', 'Ashar'], ['Maghrib', 'Maghrib'], ['Isha', 'Isya']];
  const now = new Date(); const cur = now.getHours() * 60 + now.getMinutes();
  const mins = v => { const p = String(v).split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  let nextIdx = -1;
  names.forEach((n, i) => { if (nextIdx < 0 && mins(t[n[0]]) > cur) nextIdx = i; });
  if (nextIdx < 0) nextIdx = 0;
  $('#prayerList').innerHTML = names.map((n, i) =>
    '<div class="prayer-row' + (i === nextIdx ? ' next' : '') + '"><span class="pic">' + ic(['sunrise','sun','dusk','sunset','moon'][i]) + '</span><span class="nm">' + n[1] + '</span><span class="tm">' + esc(String(t[n[0]]).slice(0, 5)) + '</span></div>'
  ).join('');
}

/* ---------------- QURAN ---------------- */
const SURAH_NAMES = ["Al-Fatihah","Al-Baqarah","Ali 'Imran","An-Nisa","Al-Ma'idah","Al-An'am","Al-A'raf","Al-Anfal","At-Tawbah","Yunus","Hud","Yusuf","Ar-Ra'd","Ibrahim","Al-Hijr","An-Nahl","Al-Isra","Al-Kahf","Maryam","Taha","Al-Anbiya","Al-Hajj","Al-Mu'minun","An-Nur","Al-Furqan","Asy-Syu'ara","An-Naml","Al-Qasas","Al-Ankabut","Ar-Rum","Luqman","As-Sajdah","Al-Ahzab","Saba","Fatir","Ya-Sin","As-Saffat","Sad","Az-Zumar","Ghafir","Fussilat","Asy-Syura","Az-Zukhruf","Ad-Dukhan","Al-Jathiyah","Al-Ahqaf","Muhammad","Al-Fath","Al-Hujurat","Qaf","Adz-Dzariyat","At-Tur","An-Najm","Al-Qamar","Ar-Rahman","Al-Waqi'ah","Al-Hadid","Al-Mujadila","Al-Hashr","Al-Mumtahanah","As-Saff","Al-Jumu'ah","Al-Munafiqun","At-Taghabun","At-Talaq","At-Tahrim","Al-Mulk","Al-Qalam","Al-Haqqah","Al-Ma'arij","Nuh","Al-Jinn","Al-Muzzammil","Al-Muddaththir","Al-Qiyamah","Al-Insan","Al-Mursalat","An-Naba","An-Nazi'at","Abasa","At-Takwir","Al-Infitar","Al-Mutaffifin","Al-Inshiqaq","Al-Buruj","At-Tariq","Al-A'la","Al-Ghashiyah","Al-Fajr","Al-Balad","Asy-Syams","Al-Layl","Ad-Duha","Asy-Syarh","At-Tin","Al-Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Adiyat","Al-Qari'ah","At-Takathur","Al-Asr","Al-Humazah","Al-Fil","Quraysh","Al-Ma'un","Al-Kawthar","Al-Kafirun","An-Nasr","Al-Masad","Al-Ikhlas","Al-Falaq","An-Nas"];
const FATIHAH = [
  { ar: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', tr: 'Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang.' },
  { ar: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', tr: 'Segala puji bagi Allah, Rabb semesta alam.' },
  { ar: 'الرَّحْمَٰنِ الرَّحِيمِ', tr: 'Yang Maha Pengasih lagi Maha Penyayang.' },
  { ar: 'مَالِكِ يَوْمِ الدِّينِ', tr: 'Pemilik hari kiamat (hari pengakhiran).' },
  { ar: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', tr: 'Hanya Engkau yang kami menyembah dan hanya Engkau yang kami minta pertolongan.' },
  { ar: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', tr: 'Berilah kami petunjuk jalan yang lurus,' },
  { ar: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', tr: 'yaitu jalan orang-orang yang telah Engkau beri petunjuk, bukan orang-orang yang pemecah-belah, dan bukan pula orang-orang yang salah.' }
];
function fillSurahSelect() {
  const sel = $('#surahSelect');
  if (!sel) return;
  sel.innerHTML = SURAH_NAMES.map((n, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '. ' + n + '</option>').join('');
  sel.value = String(state.surah);
  sel.onchange = () => { state.surah = Number(sel.value); loadSurah(); };
}
async function loadSurah() {
  const n = state.surah;
  const box = $('#quranBox');
  box.innerHTML = '<div class="skeleton" style="height:80px"></div><div class="skeleton" style="height:80px;margin-top:10px"></div>';
  const key = 'abi_surah_' + n;
  const cached = localStorage.getItem(key);
  if (cached) { renderSurah(JSON.parse(cached), n); return; }
  let ayat = null;
  try {
    const res = await fetch('https://api.alquran.cloud/v1/surah/' + n + '/editions/quran-uthmani,id-indonesian');
    const j = await res.json();
    if (j && j.data) {
      const eds = Array.isArray(j.data) ? j.data : [j.data];
      const ar = eds.find(e => /uthmani|arabic/i.test(e.edition && e.edition.identifier || '')) || eds[0];
      const tr = eds.find(e => e !== ar) || eds[0];
      ayat = ar.ayahs.map((a, i) => ({ ar: a.text, tr: (tr.ayahs[i] && tr.ayahs[i].text) || '' }));
      localStorage.setItem(key, JSON.stringify(ayat));
    }
  } catch (e) { ayat = null; }
  if (ayat && ayat.length) renderSurah(ayat, n);
  else if (n === 1) renderSurah(FATIHAH, 1);
  else { box.innerHTML = '<div class="empty" style="padding:26px"><div class="e-ico">' + ic('info') + '</div><p class="small">Surah ini belum tersimpan offline. Sambungkan internet untuk memuatnya.</p></div>'; }
}
function renderSurah(ayat, n) {
  $('#quranBox').innerHTML = '<div style="font-size:12px;font-weight:800;color:var(--brand-2);margin-bottom:8px">Surah ' + SURAH_NAMES[n - 1] + ' • ' + ayat.length + ' ayat</div>' +
    ayat.map((a, i) => '<div class="ayah"><div class="num">AYAT ' + (i + 1) + '</div><div class="ar">' + esc(a.ar) + '</div><div class="tr">' + esc(a.tr) + '</div></div>').join('');
}

/* ---------------- RENDER: HOME ---------------- */
function renderHeroStats() {
  const products = DB.all('products').filter(p => p.active !== false);
  const opts = products.reduce((a, p) => a + (p.options ? p.options.length : 0), 0);
  const promos = DB.all('promos').filter(p => p.active);
  const st = scheduleState();
  const data = [
    [products.length + '', 'LAYANAN'],
    [opts + '', 'PILIHAN PAKET'],
    [st.openTime + '–' + st.closeTime, 'JAM BUKA'],
    [promos.length + '', 'PROMO AKTIF']
  ];
  $('#heroStats').innerHTML = data.map(d => '<div class="stat-pill"><b class="tabnum">' + esc(d[0]) + '</b><span>' + d[1] + '</span></div>').join('');
}
function renderServices() {
  const grid = $('#serviceGrid');
  const prods = DB.all('products').filter(p => p.active !== false);
  const card = (p, span) => {
    const opts = p.options || [];
    const min = opts.length ? Math.min.apply(null, opts.map(o => o.price)) : 0;
    const tags = opts.slice(0, 4).map(o => '<span class="tag">' + esc(o.label) + '</span>').join('');
    return '<div class="b-card ' + span + '" style="--c:' + (p.color || 'rgba(56,189,248,.3)') + '">' +
      '<div class="b-ico">' + ic(p.icon) + '</div>' +
      (p.badge ? '<span class="badge ' + (p.hot ? 'hot' : p.vip ? 'vip' : 'new') + '" style="position:absolute;top:18px;right:18px;z-index:2">' + esc(p.badge) + '</span>' : '') +
      '<h3>' + esc(p.name) + '</h3>' +
      '<div class="tags" style="margin:8px 0 4px"><span class="tag" style="color:var(--brand-2)">' + esc(p.category) + '</span></div>' +
      '<p>' + esc(p.desc) + '</p>' +
      '<div class="tags">' + tags + (opts.length > 4 ? '<span class="tag">+' + (opts.length - 4) + ' paket</span>' : '') + '</div>' +
      '<div class="foot"><span class="price-tag">mulai ' + money(min) + '</span>' +
      '<button class="btn btn-primary btn-sm" style="margin-left:auto" data-order="' + p.id + '">Pesan →</button></div></div>';
  };
  let html = '';
  for (let i = 0; i < prods.length; i += 3) {
    const chunk = prods.slice(i, i + 3);
    const span = chunk.length === 3 ? 'col-4' : chunk.length === 2 ? 'col-6' : 'col-12';
    chunk.forEach(p => { html += card(p, span); });
  }
  grid.innerHTML = html || '<div class="b-card col-12"><p>Belum ada layanan aktif.</p></div>';
}
function renderPromos() {
  const list = DB.all('promos').filter(p => p.active);
  $('#promoList').innerHTML = list.length ? list.map(p =>
    '<div class="prayer-row"><span>' + ic('tag') + '</span><span class="nm">' + esc(p.code) + ' <span class="muted" style="font-weight:600">• ' +
    (p.type === 'percent' ? p.value + '%' : money(p.value)) + '</span></span><span class="tm">' + (p.minOrder ? 'min ' + money(p.minOrder) : 'tanpa min') + '</span></div>'
  ).join('') : '<div class="prayer-row"><span class="nm muted">Belum ada promo aktif</span></div>';
}
function renderContacts() {
  const s = DB.settings();
  $('#adminWa').href = 'https://wa.me/' + WA_NUM;
  $('#adminMail').href = 'mailto:' + s.adminEmail;
  $('#adminChannel').href = s.waChannel;
  $('#waChannelBtn').href = s.waChannel;
  $('#announceBox').innerHTML = ic('info') + ' ' + esc(s.announcement || '');
  $('#navLogo').src = s.logo || 'assets/img/logo.jpg';
  $('#navTitle').textContent = s.storeName;
  $('#navSub').textContent = s.tagline || 'Jasa Digital';
  $('#prayerCityTxt').textContent = s.prayerCity;
  $('#prayerCityTxt2').textContent = s.prayerCity;
  $('#authLogo').src = s.logo || 'assets/img/logo.jpg';
}
function renderRecentOrders() {
  const box = $('#recentOrders');
  if (!state.user) { box.innerHTML = ''; return; }
  const list = DB.ordersOf(state.user.id).slice(0, 4);
  if (!list.length) { box.innerHTML = '<div class="empty" style="padding:30px"><div class="e-ico">' + ic('receipt') + '</div><p class="small">Belum ada pesanan. Yuk pilih layanan di menu!</p></div>'; return; }
  box.innerHTML = list.map(o => orderRow(o)).join('');
}
function orderRow(o) {
  const st = { pending: 'Menunggu Bayar', paid: 'Sudah Bayar', proc: 'Diproses', done: 'Selesai', rej: 'Ditolak' }[o.status] || o.status;
  const it = (o.items || [])[0] || {};
  const ico = ic(it.icon || 'receipt');
  return '<div class="hist glass" style="margin-bottom:12px;padding:14px 16px">' +
    '<div class="h-ico">' + ico + '</div>' +
    '<div class="h-main"><h4>' + esc(it.productName || 'Pesanan') + ' <span class="st ' + o.status + '">' + st + '</span></h4>' +
    '<p>' + esc(it.optionLabel || '') + ' • ' + esc(o.code) + ' • ' + new Date(o.createdAt).toLocaleString('id-ID') + '</p></div>' +
    '<div class="h-right"><div class="amt">' + money(o.total) + '</div>' +
    '<button class="btn btn-sm" style="margin-top:8px" data-orderdetail="' + o.id + '">Detail</button></div></div>';
}

/* ---------------- MENU ---------------- */
const CATS = [['ALL', 'Semua'], ['JASTEB', 'Jasa Order JASTEB'], ['RESELLER', 'Reseller'], ['PROMOTED', 'PP Grup'], ['BUG', 'Bug WhatsApp']];
function renderFilters() {
  $('#filterRow').innerHTML = CATS.map(c => '<button class="f-chip' + (state.filter === c[0] ? ' active' : '') + '" data-filter="' + c[0] + '">' + c[1] + '</button>').join('');
}
function renderProducts() {
  const prods = DB.all('products').filter(p => p.active !== false);
  const list = state.filter === 'ALL' ? prods : prods.filter(p => p.category === state.filter);
  const grid = $('#prodGrid');
  if (!list.length) { grid.innerHTML = '<div class="empty col-12"><div class="e-ico">' + ic('box') + '</div><p>Belum ada produk pada kategori ini.</p></div>'; return; }
  grid.innerHTML = list.map(p => {
    const min = Math.min.apply(null, (p.options || []).map(o => o.price));
    return '<article class="prod glass" data-product="' + p.id + '" style="--c:' + p.color + '">' +
      '<div class="prod-top"><div class="prod-ico">' + ic(p.icon) + '</div></div>' +
      '<div class="prod-body"><h3>' + esc(p.name) + (p.badge ? ' <span class="badge ' + (p.hot ? 'hot' : p.vip ? 'vip' : 'new') + '">' + esc(p.badge) + '</span>' : '') + '</h3>' +
      '<p>' + esc(p.desc) + '</p>' +
      '<div class="prod-off">' + (p.options || []).slice(0, 3).map(o => '<span class="off-chip">' + esc(o.label) + ' • ' + money(o.price) + '</span>').join('') +
      ((p.options || []).length > 3 ? '<span class="off-chip">+' + (p.options.length - 3) + ' paket lain</span>' : '') + '</div>' +
      '<div class="prod-foot"><span class="price-tag">mulai ' + money(min) + '</span>' +
      '<button class="btn btn-primary btn-sm" style="margin-left:auto">Pesan Sekarang</button></div></div></article>';
  }).join('');
}

/* ---------------- PRODUCT / CHECKOUT MODAL ---------------- */
function openProduct(id) {
  const p = DB.all('products').find(x => x.id === id);
  if (!p) return;
  state.promo = null;
  const opts = p.options || [];
  if (!opts.length) { toast('Produk ini belum memiliki paket harga', 'err'); return; }
  const body = openModal(p.name, p.desc, '', true);
  body.innerHTML =
    '<div class="row wrap" style="gap:10px;margin-bottom:16px">' +
      '<div class="b-ico" style="width:44px;height:44px;margin:0">' + ic(p.icon) + '</div>' +
      '<div class="grow"><div style="font-size:12px;color:var(--muted)">Mulai dari</div><div class="price-tag" style="font-size:19px">' + money(Math.min.apply(null, opts.map(o => o.price))) + '</div></div>' +
      (p.badge ? '<span class="badge new">' + esc(p.badge) + '</span>' : '') +
    '</div>' +
    ((p.features && p.features.length) ? '<div class="prayer-list" style="margin-bottom:16px">' + p.features.map(f => '<div class="prayer-row"><span>' + ic('check') + '</span><span class="nm">' + esc(f) + '</span></div>').join('') + '</div>' : '') +
    '<h4 style="font-size:13.5px;font-weight:800;margin:16px 0 9px">Langkah 1 &mdash; Pilih Paket</h4>' +
    '<div class="opt-list" id="optList">' + opts.map((o, i) =>
      '<div class="opt' + (i === 0 ? ' on' : '') + '" data-opt="' + i + '">' +
        '<span class="radio"></span><span><span class="o-name">' + esc(o.label) + '</span>' +
        (o.note ? '<span class="o-sub">' + esc(o.note) + '</span>' : '') + '</span>' +
        '<span class="o-price">' + money(o.price) + '</span></div>').join('') + '</div>' +
    '<h4 style="font-size:13.5px;font-weight:800;margin:16px 0 9px">Langkah 2 &mdash; Data yang Dibutuhkan</h4>' +
    '<div id="fieldBox">' + (p.fields || []).map(f =>
      '<div class="field"><label>' + esc(f.label) + (f.required ? ' <span style="color:var(--danger)">*</span>' : '') + '</label>' +
      (f.type === 'textarea'
        ? '<textarea class="input" data-f="' + f.key + '" placeholder="' + esc(f.placeholder || '') + '"></textarea>'
        : '<input class="input" data-f="' + f.key + '" type="' + (f.type || 'text') + '" placeholder="' + esc(f.placeholder || '') + '">') +
      (f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '') + '</div>').join('') + '</div>' +
    '<h4 style="font-size:13.5px;font-weight:800;margin:16px 0 9px">Langkah 3 &mdash; Promo (opsional)</h4>' +
    '<div class="promo-row"><input class="input" id="promoInput" placeholder="Masukkan kode promo" style="text-transform:uppercase">' +
    '<button class="btn" id="promoBtn" type="button">Pakai</button></div>' +
    '<div id="promoMsg" class="hint" style="margin-top:6px"></div>' +
    '<div class="sum" id="sumBox" style="margin-top:14px"></div>' +
    '<button class="btn btn-primary btn-block btn-lg" id="toPayBtn" style="margin-top:16px">Lanjut ke Pembayaran QRIS →</button>';

  $$('#optList .opt').forEach(el => el.addEventListener('click', () => {
    $$('#optList .opt').forEach(o => o.classList.remove('on'));
    el.classList.add('on'); updateSummary(p);
  }));
  $('#promoBtn').addEventListener('click', () => {
    const code = $('#promoInput').value.trim().toUpperCase();
    const total = currentPrice(p);
    const res = DB.validatePromo(code, total);
    if (!res.ok) { state.promo = null; $('#promoMsg').innerHTML = '<span style="color:var(--danger)">' + ic('xCircle') + ' ' + esc(res.msg) + '</span>'; }
    else { state.promo = res; $('#promoMsg').innerHTML = '<span style="color:var(--ok)">' + ic('checkCircle') + ' Kode <b>' + esc(res.code) + '</b> dipakai — potongan ' + money(res.discount) + '</span>'; }
    updateSummary(p);
  });
  $('#toPayBtn').addEventListener('click', () => submitOrder(p));
  updateSummary(p);
}
function currentPrice(p) {
  const idx = $('#optList .opt.on') ? Number($('#optList .opt.on').dataset.opt) : 0;
  return (p.options[idx] || p.options[0]).price;
}
function currentOption(p) {
  const idx = $('#optList .opt.on') ? Number($('#optList .opt.on').dataset.opt) : 0;
  return p.options[idx] || p.options[0];
}
function updateSummary(p) {
  const o = currentOption(p);
  const disc = state.promo ? state.promo.discount : 0;
  const total = o.price - disc;
  $('#sumBox').innerHTML =
    '<div class="sum-row"><span class="muted">Layanan</span><span>' + esc(p.name) + '</span></div>' +
    '<div class="sum-row"><span class="muted">Paket</span><span>' + esc(o.label) + '</span></div>' +
    '<div class="sum-row"><span class="muted">Harga</span><span>' + money(o.price) + '</span></div>' +
    (disc ? '<div class="sum-row" style="color:var(--ok)"><span>Diskon ' + esc(state.promo.code) + '</span><span>− ' + money(disc) + '</span></div>' : '') +
    '<div class="sum-row total"><span>Total Bayar</span><span class="price-tag">' + money(total) + '</span></div>';
}
function submitOrder(p) {
  if (!state.user) { toast('Silakan masuk terlebih dahulu', 'err'); return; }
  const data = {};
  let ok = true;
  (p.fields || []).forEach(f => {
    const el = $('[data-f="' + f.key + '"]');
    const v = el ? el.value.trim() : '';
    data[f.key] = v;
    if (f.required && !v) { ok = false; if (el) { el.style.borderColor = 'var(--danger)'; el.focus(); } }
  });
  if (!ok) { toast('Lengkapi data yang wajib diisi', 'err'); return; }
  if (data.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) { toast('Format email tidak valid', 'err'); return; }
  const o = currentOption(p);
  const disc = state.promo ? state.promo.discount : 0;
  const total = o.price - disc;
  const order = DB.createOrder({
    userId: state.user.id, userName: state.user.name, userEmail: state.user.email,
    items: [{ productId: p.id, productName: p.name, icon: p.icon, optionLabel: o.label, optionNote: o.note || '', price: o.price, qty: 1 }],
    subtotal: o.price, discount: disc, promoCode: state.promo ? state.promo.code : '', total: total,
    data: data, payment: 'QRIS', status: 'pending',
    note: (p.fields || []).map(f => f.label + ': ' + (data[f.key] || '-')).join(' | ')
  });
  state.order = order;
  closeModal();
  setTimeout(() => showPayment(order), 180);
}

/* ---------------- PAYMENT MODAL ---------------- */
function showPayment(order) {
  const s = DB.settings();
  const it = order.items[0];
  const msg = 'Halo Admin ABI STORE, saya konfirmasi pembayaran pesanan:\n' +
    'Kode Pesanan: ' + order.code + '\n' +
    'Layanan: ' + it.productName + '\n' +
    'Paket: ' + it.optionLabel + '\n' +
    'Total: ' + money(order.total) + '\n' +
    'Nama: ' + order.userName + '\n' +
    'Email: ' + order.userEmail + '\n' +
    'Data: ' + (order.note || '-') + '\n' +
    'Pembayaran via QRIS sudah saya lakukan. Mohon dicek, terima kasih.';
  const body = openModal('Pembayaran QRIS', 'P-scan QRIS di bawah, lalu konfirmasi ke admin', '', false);
  body.innerHTML =
    '<div class="qris-box"><img class="qris-img" id="qrisImg" src="' + s.qris + '" alt="QRIS ABI STORE">' +
    '<div class="small muted" style="margin-top:12px">Klik gambar QRIS untuk <b style="color:var(--brand-2)">memperbesar</b></div>' +
    '<div style="margin-top:6px;font-size:12.5px">Penerima: <b>' + esc(s.qrisName || s.storeName) + '</b> • <b>' + esc(s.qrisNumber || s.adminPhone) + '</b></div></div>' +
    '<div class="sum" style="margin-top:14px">' +
      '<div class="sum-row"><span class="muted">Kode Pesanan</span><span><b>' + order.code + '</b></span></div>' +
      '<div class="sum-row"><span class="muted">Layanan</span><span>' + esc(it.productName) + '</span></div>' +
      '<div class="sum-row"><span class="muted">Paket</span><span>' + esc(it.optionLabel) + '</span></div>' +
      (order.discount ? '<div class="sum-row" style="color:var(--ok)"><span>Diskon ' + esc(order.promoCode) + '</span><span>− ' + money(order.discount) + '</span></div>' : '') +
      '<div class="sum-row total"><span>Total Transfer</span><span class="price-tag">' + money(order.total) + '</span></div>' +
    '</div>' +
    '<div class="divider"></div>' +
    '<div class="small muted" style="line-height:1.7;margin-bottom:14px">' + ic('alert') + ' Setelah transfer, mohon <b>konfirmasi ke admin melalui WhatsApp</b>. Admin akan memproses pesanan Anda. Pesanan <b>belum aktif</b> sebelum dikonfirmasi.</div>' +
    '<div class="row" style="gap:10px;flex-wrap:wrap">' +
      '<button class="btn btn-primary grow" id="waConfirmBtn" type="button">' + ic('chat') + ' Konfirmasi via WhatsApp</button>' +
      '<button class="btn" id="zoomQrisBtn" type="button">' + ic('zoom') + ' Perbesar QRIS</button>' +
      '<button class="btn btn-ghost" id="donePayBtn" type="button">Selesai</button>' +
    '</div>';
  $('#qrisImg').addEventListener('click', () => openZoom(s.qris));
  $('#zoomQrisBtn').addEventListener('click', () => openZoom(s.qris));
  $('#waConfirmBtn').addEventListener('click', () => {
    const o = DB.get('orders', order.id);
    if (o) DB.setOrderStatus(o.id, o.status, 'Pengguna konfirmasi transfer via WhatsApp — menunggu verifikasi admin');
    window.open('https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(msg), '_blank');
    toast('Pesanan tercatat. Tunggu konfirmasi admin ya!', 'ok', 4000);
  });
  $('#donePayBtn').addEventListener('click', () => { closeModal(); renderRecentOrders(); renderHistory(); });
}

/* ---------------- HISTORY ---------------- */
function renderHistory() {
  const box = $('#historyList');
  if (!state.user) { box.innerHTML = ''; return; }
  const list = DB.ordersOf(state.user.id);
  if (!list.length) { box.innerHTML = '<div class="empty glass"><div class="e-ico">' + ic('receipt') + '</div><h3 style="color:var(--text);font-size:17px">Belum ada riwayat</h3><p class="small" style="margin-top:7px">Pesanan yang kamu buat akan muncul di sini.</p><button class="btn btn-primary" style="margin-top:16px" data-goto="menu">Mulai Order →</button></div>'; return; }
  box.innerHTML = list.map(o => {
    const st = { pending: 'Menunggu Bayar', paid: 'Sudah Bayar', proc: 'Diproses Admin', done: 'Selesai', rej: 'Ditolak' }[o.status] || o.status;
    const it = (o.items || [])[0] || {};
    return '<div class="hist glass">' +
      '<div class="h-ico">' + ic(it.icon || 'receipt') + '</div>' +
      '<div class="h-main"><h4>' + esc(it.productName || 'Pesanan') + ' <span class="st ' + o.status + '">' + st + '</span></h4>' +
      '<p>' + esc(it.optionLabel || '') + ' • ' + esc(o.code) + ' • ' + new Date(o.createdAt).toLocaleString('id-ID') + '</p></div>' +
      '<div class="h-right"><div class="amt">' + money(o.total) + '</div>' +
      '<div class="code">' + esc(o.promoCode ? 'Promo ' + o.promoCode : '') + '</div>' +
      '<button class="btn btn-sm" style="margin-top:8px" data-orderdetail="' + o.id + '">Lihat Detail</button></div></div>';
  }).join('');
}
function showOrderDetail(id) {
  const o = DB.get('orders', id);
  if (!o) return;
  const st = { pending: 'Menunggu Bayar', paid: 'Sudah Bayar', proc: 'Diproses Admin', done: 'Selesai', rej: 'Ditolak' }[o.status] || o.status;
  const it = (o.items || [])[0] || {};
  const dataRows = Object.keys(o.data || {}).map(k => '<div class="sum-row"><span class="muted">' + esc(k) + '</span><span>' + esc(o.data[k]) + '</span></div>').join('');
  const hist = (o.history || []).map(h => '<div class="prayer-row"><span class="nm small">' + esc(h.note || h.status) + '</span><span class="tm" style="font-size:11px">' + new Date(h.at).toLocaleString('id-ID') + '</span></div>').join('');
  const body = openModal('Detail Pesanan ' + o.code, new Date(o.createdAt).toLocaleString('id-ID'), '', false);
  body.innerHTML =
    '<div class="sum">' +
      '<div class="sum-row"><span class="muted">Status</span><span><span class="st ' + o.status + '">' + st + '</span></span></div>' +
      '<div class="sum-row"><span class="muted">Layanan</span><span>' + esc(it.productName) + '</span></div>' +
      '<div class="sum-row"><span class="muted">Paket</span><span>' + esc(it.optionLabel) + '</span></div>' +
      '<div class="sum-row"><span class="muted">Pembayaran</span><span>QRIS</span></div>' +
      (o.discount ? '<div class="sum-row" style="color:var(--ok)"><span>Diskon ' + esc(o.promoCode) + '</span><span>− ' + money(o.discount) + '</span></div>' : '') +
      '<div class="sum-row total"><span>Total</span><span class="price-tag">' + money(o.total) + '</span></div>' +
    '</div>' +
    (dataRows ? '<h4 style="font-size:13px;font-weight:800;margin:16px 0 8px">Data yang kamu kirim</h4><div class="sum">' + dataRows + '</div>' : '') +
    '<h4 style="font-size:13px;font-weight:800;margin:16px 0 8px">Riwayat proses</h4><div class="prayer-list">' + hist + '</div>' +
    '<button class="btn btn-wa btn-block" style="margin-top:16px" id="detailWa">' + ic('chat') + ' Tanya admin tentang pesanan ini</button>';
  $('#detailWa').addEventListener('click', () => {
    const msg = 'Halo Admin ABI STORE, saya mau tanya pesanan ' + o.code + ' (' + it.productName + ' • ' + money(o.total) + ').';
    window.open('https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(msg), '_blank');
  });
}

/* ---------------- AUTH ---------------- */
function switchAuthTab(name) {
  $$('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.authtab === name));
  $('#loginForm').classList.toggle('hide', name !== 'login');
  $('#registerForm').classList.toggle('hide', name !== 'register');
}
function showApp() {
  $('#authScreen').classList.add('hide');
  $('#appScreen').classList.remove('hide');
  renderAll();
  requestAnimationFrame(movePill);
}
function showAuth() {
  $('#appScreen').classList.add('hide');
  $('#authScreen').classList.remove('hide');
}
async function doLogin(e) {
  e.preventDefault();
  const btn = $('#loginForm button[type=submit]'); btn.disabled = true; btn.textContent = 'Memproses...';
  try {
    const u = await DB.login($('#liEmail').value, $('#liPass').value);
    state.user = u; DB.setSession(u);
    toast('Selamat datang, ' + u.name + '!', 'ok');
    if (u.role === 'admin') { setTimeout(() => { location.href = 'admin.html'; }, 500); }
    else showApp();
  } catch (err) { toast(err.message, 'err'); }
  btn.disabled = false; btn.textContent = 'Masuk ke ABI STORE';
}
async function doRegister(e) {
  e.preventDefault();
  const btn = $('#registerForm button[type=submit]'); btn.disabled = true; btn.textContent = 'Membuat akun...';
  const p1 = $('#rgPass').value, p2 = $('#rgPass2').value;
  if (p1 !== p2) { toast('Password tidak sama', 'err'); btn.disabled = false; btn.textContent = 'Buat Akun Sekarang'; return; }
  if (p1.length < 6) { toast('Password minimal 6 karakter', 'err'); btn.disabled = false; btn.textContent = 'Buat Akun Sekarang'; return; }
  if (!$('#rgAgree').checked) { toast('Kamu harus menyetujui ketentuan layanan', 'err'); btn.disabled = false; btn.textContent = 'Buat Akun Sekarang'; return; }
  try {
    const u = await DB.register($('#rgName').value, $('#rgEmail').value, $('#rgPhone').value, p1);
    state.user = u; DB.setSession(u);
    toast('Akun berhasil dibuat. Selamat bergabung!', 'ok');
    switchAuthTab('login');
    $('#loginForm').reset();
    showApp();
  } catch (err) { toast(err.message, 'err'); }
  btn.disabled = false; btn.textContent = 'Buat Akun Sekarang';
}

/* ---------------- SECRET ADMIN ---------------- */
let clicks = 0, clickTimer = null;
function revealAdmin() {
  clicks++;
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => { clicks = 0; }, 2500);
  if (clicks >= 5) {
    clicks = 0;
    const body = openModal('Akses Administrator', 'Panel admin ABI STORE — tersembunyi demi keamanan', '', false);
    body.innerHTML = '<div class="field"><label>Kode Admin</label><input class="input" id="adminCode" type="password" placeholder="Masukkan kode admin"></div>' +
      '<button class="btn btn-primary btn-block" id="adminLoginBtn" type="button">Buka Panel Admin</button>' +
      '<div class="hint" style="text-align:center;margin-top:10px">Kode default: ABI2024 — ubah lewat pengaturan admin.</div>';
    $('#adminLoginBtn').addEventListener('click', async () => {
      const ok = await DB.checkPasscode($('#adminCode').value);
      if (ok) { closeModal(); window.location.href = 'admin.html'; }
      else toast('Kode admin salah', 'err');
    });
  }
}

/* ---------------- ACCOUNT ---------------- */
function openAccount() {
  if (!state.user) return;
  const u = state.user;
  const body = openModal('Akun Saya', u.email, '', false);
  body.innerHTML =
    '<div class="row" style="gap:14px;margin-bottom:16px"><div class="h-ico" style="width:54px;height:54px;font-size:24px">' + ic('user') + '</div>' +
    '<div><div style="font-weight:800;font-size:16px">' + esc(u.name) + '</div><div class="small muted">' + esc(u.email) + ' • ' + esc(u.phone || '-') + '</div>' +
    '<div class="small muted" style="margin-top:4px">Role: ' + esc(u.role || 'user') + '</div></div></div>' +
    '<div class="divider"></div>' +
    '<h4 style="font-size:13px;font-weight:800;margin-bottom:9px">Ganti Password</h4>' +
    '<div class="field"><label>Password Lama</label><input class="input" id="oldPass" type="password"></div>' +
    '<div class="field"><label>Password Baru</label><input class="input" id="newPass" type="password"></div>' +
    '<button class="btn btn-block" id="chgBtn" type="button">Simpan Password Baru</button>' +
    '<div class="row" style="gap:10px;margin-top:14px;flex-wrap:wrap">' +
      '<button class="btn btn-danger grow" id="logoutBtn" type="button">Keluar</button>' +
      (u.role === 'admin' ? '<button class="btn btn-primary grow" id="toAdmin" type="button">Panel Admin</button>' : '') +
    '</div>';
  $('#chgBtn').addEventListener('click', async () => {
    try {
      await DB.changePassword(u.id, $('#oldPass').value, $('#newPass').value);
      toast('Password berhasil diganti', 'ok'); closeModal();
    } catch (err) { toast(err.message, 'err'); }
  });
  $('#logoutBtn').addEventListener('click', () => { DB.clearSession(); state.user = null; closeModal(); showAuth(); toast('Kamu sudah keluar', 'info'); });
  if ($('#toAdmin')) $('#toAdmin').addEventListener('click', () => { location.href = 'admin.html'; });
}

/* ---------------- ROUTER ---------------- */
function go(view) {
  state.view = view;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $$('.nav-tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  movePill();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (view === 'riwayat') renderHistory();
  if (view === 'menu') renderProducts();
  history.replaceState(null, '', '#' + view);
}
function movePill() {
  const active = $('.nav-tab.active'), pill = $('#navPill');
  if (!active || !pill) return;
  if (window.innerWidth <= 760) { pill.style.opacity = '0'; return; }
  if (!active.offsetWidth) {
    /* navbar masih tersembunyi -> hitung ulang di frame berikutnya */
    if (active.offsetParent) requestAnimationFrame(movePill);
    return;
  }
  pill.style.opacity = '1';
  pill.style.width = active.offsetWidth + 'px';
  pill.style.transform = 'translateX(' + active.offsetLeft + 'px)';
}

/* ---------------- INIT ---------------- */
function renderAll() {
  renderHeroStats(); renderServices(); renderPromos(); renderContacts(); renderSchedule();
  renderRecentOrders(); renderHistory(); renderProducts(); renderFilters();
  loadPrayer();
  requestAnimationFrame(movePill);
}
function init() {
  hydrateIcons(document);
  applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
  if (localStorage.getItem(VID_KEY) === '0') { const v = $('#bgVideo'); v.pause(); $('#bgIcon').innerHTML = ic('pause'); }
  fillSurahSelect(); loadSurah();

  $$('.auth-tab, [data-authtab]').forEach(el => el.addEventListener('click', () => switchAuthTab(el.dataset.authtab)));
  $('#loginForm').addEventListener('submit', doLogin);
  $('#registerForm').addEventListener('submit', doRegister);
  $('#authLogo').addEventListener('click', revealAdmin);
  $('#navLogo').addEventListener('click', revealAdmin);
  $('#secretLink').addEventListener('click', revealAdmin);
  $('#themeToggle').addEventListener('click', () => {
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(t); toast('Mode ' + (t === 'dark' ? 'Gelap' : 'Terang') + ' aktif', 'info', 1600);
  });
  $('#bgToggle').addEventListener('click', toggleVideo);
  $('#userBtn').addEventListener('click', openAccount);
  $('#navBrand').addEventListener('click', () => go('home'));

  document.addEventListener('click', e => {
    const tab = e.target.closest('.nav-tab'); if (tab) { go(tab.dataset.view); return; }
    const gt = e.target.closest('[data-goto]'); if (gt) { go(gt.dataset.goto); return; }
    const fl = e.target.closest('[data-filter]'); if (fl) { state.filter = fl.dataset.filter; renderFilters(); renderProducts(); return; }
    const ob = e.target.closest('[data-order]'); if (ob) { openProduct(ob.dataset.order); return; }
    const od = e.target.closest('[data-orderdetail]'); if (od) { showOrderDetail(od.dataset.orderdetail); return; }
    const pr = e.target.closest('[data-product]'); if (pr) { openProduct(pr.dataset.product); }
  });
  window.addEventListener('resize', movePill);
  window.addEventListener('abi:db', () => { if (state.user) { renderHeroStats(); renderServices(); renderPromos(); } });

  const sess = DB.session();
  if (sess) { state.user = sess; showApp(); }
  else showAuth();

  const hash = (location.hash || '').replace('#', '');
  if (hash && ['home', 'riwayat', 'menu'].includes(hash) && sess) setTimeout(() => go(hash), 120);
  setTimeout(movePill, 300);
  setInterval(renderSchedule, 30000);
}
document.addEventListener('DOMContentLoaded', init);
})();
