/* =========================================================
   ABI STORE — ADMIN PANEL
   ========================================================= */
(() => {
'use strict';
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const money = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WA_NUM = '6289603532926';
let authed = false;
const ICON_OPTIONS = [['rocket','Rocket — JASTEB'],['crown','Crown — Reseller'],['megaphone','Megaphone — Promoted'],['bug','Bug — Bug WA'],['grid','Grid — Bug Grup'],['send','Send — Kirim'],['store','Store — Toko'],['box','Box — Paket'],['tag','Tag — Promo'],['wallet','Wallet — QRIS']];
let editProduct = null;

function toast(msg, type = 'ok', ms = 3200) {
  const icons = { ok: ic('checkCircle'), err: ic('xCircle'), warn: ic('alert'), info: ic('info') };
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = '<span class="ti">' + (icons[type] || icons.info) + '</span><span>' + esc(msg) + '</span>';
  $('#toastWrap').appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .4s, transform .4s'; el.style.opacity = '0'; el.style.transform = 'translateX(30px)'; setTimeout(() => el.remove(), 420); }, ms);
}
function openModal(title, sub, html) {
  $('#modalTitle').textContent = title;
  $('#modalSub').textContent = sub || '';
  $('#modalBody').innerHTML = html;
  $('#modalBack').classList.add('open');
  document.body.classList.add('no-scroll');
}
function closeModal() { $('#modalBack').classList.remove('open'); document.body.classList.remove('no-scroll'); }
$('#modalX').addEventListener('click', closeModal);
$('#modalBack').addEventListener('click', e => { if (e.target === $('#modalBack')) closeModal(); });

/* ---------- THEME ---------- */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('abi_theme', t);
  $('#themeIcon').innerHTML = t === 'dark'
    ? '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'
    : '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9"/>';
}

/* ---------- GATE ---------- */
async function tryGate() {
  const btn = $('#gateBtn'); btn.disabled = true; btn.textContent = 'Memverifikasi...';
  const ok = await DB.checkPasscode($('#gateCode').value);
  btn.disabled = false; btn.textContent = 'Masuk Panel';
  if (ok) { authed = true; $('#gate').classList.add('hide'); $('#panel').classList.remove('hide'); enterAdmin(); }
  else toast('Kode admin salah', 'err');
}
$('#gateBtn').addEventListener('click', tryGate);
$('#gateCode').addEventListener('keydown', e => { if (e.key === 'Enter') tryGate(); });

/* ---------- TABS ---------- */
function goTab(tab) {
  $$('.ai').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $$('#panel .view').forEach(v => v.classList.toggle('active', v.id === 'view-' + tab));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (tab === 'orders') renderOrders();
  if (tab === 'products') renderAdminProducts();
  if (tab === 'promos') renderPromos();
  if (tab === 'customers') renderUsers();
  if (tab === 'dash') renderDash();
}
document.addEventListener('click', e => {
  const t = e.target.closest('.ai'); if (t) { goTab(t.dataset.tab); }
});

/* ---------- DASHBOARD ---------- */
function renderDash() {
  const s = DB.stats();
  $('#dashDate').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const cards = [
    [ic('wallet'), money(s.revenue), 'Pendapatan Terkonfirmasi'],
    [ic('receipt'), s.orders, 'Total Pesanan'],
    [ic('clock'), s.pending, 'Menunggu Bayar'],
    [ic('users'), s.users, 'Akun Terdaftar'],
    [ic('box'), s.products, 'Produk Aktif']
  ];
  $('#dashStats').innerHTML = cards.map(c => '<div class="stat-card glass"><div style="font-size:20px;margin-bottom:6px">' + c[0] + '</div><b class="tabnum">' + c[1] + '</b><span>' + c[2] + '</span></div>').join('');

  const orders = DB.all('orders').sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
  $('#dashOrders').innerHTML = orders.length ? orders.map(o => {
    const it = (o.items || [])[0] || {};
    return '<div class="prayer-row"><span class="nm small">' + esc(o.code) + ' • ' + esc(it.productName || '') + '</span><span class="tm">' + money(o.total) + '</span></div>';
  }).join('') : '<div class="small muted">Belum ada pesanan masuk.</div>';

  const counter = {};
  DB.all('orders').forEach(o => (o.items || []).forEach(it => { counter[it.productName] = (counter[it.productName] || 0) + 1; }));
  const top = Object.entries(counter).sort((a, b) => b[1] - a[1]);
  $('#dashTop').innerHTML = top.length ? top.map(t => '<div class="prayer-row"><span class="nm small">' + esc(t[0]) + '</span><span class="tm">' + t[1] + ' order</span></div>').join('') : '<div class="small muted">Belum ada data penjualan.</div>';

  const st = DB.settings();
  $('#dashSchedule').innerHTML =
    '<div class="prayer-row"><span class="nm">Jam Buka</span><span class="tm">' + esc(st.openTime) + '</span></div>' +
    '<div class="prayer-row"><span class="nm">Jam Tutup</span><span class="tm">' + esc(st.closeTime) + '</span></div>' +
    '<div class="prayer-row"><span class="nm">Kota Sholat</span><span class="tm">' + esc(st.prayerCity) + '</span></div>' +
    '<div class="prayer-row"><span class="nm">Admin</span><span class="tm" style="font-size:11px">' + esc(st.adminPhone) + '</span></div>';

  const promos = DB.all('promos');
  $('#dashPromo').innerHTML =
    '<div class="prayer-row"><span class="nm">Kode Promo Aktif</span><span class="tm">' + promos.filter(p => p.active).length + '</span></div>' +
    '<div class="prayer-row"><span class="nm">Metode Bayar</span><span class="tm">QRIS</span></div>' +
    '<div class="prayer-row"><span class="nm">Saluran WA</span><span class="tm">Aktif</span></div>' +
    '<div class="prayer-row"><span class="nm">QRIS Atas Nama</span><span class="tm" style="font-size:11px">' + esc(st.qrisName) + '</span></div>';
}

/* ---------- ORDERS ---------- */
const ST_LABEL = { pending: 'Menunggu Bayar', paid: 'Sudah Bayar', proc: 'Diproses', done: 'Selesai', rej: 'Ditolak' };
function renderOrders() {
  const q = ($('#orderSearch') && $('#orderSearch').value || '').toLowerCase();
  const f = ($('#orderFilter') && $('#orderFilter').value) || 'ALL';
  let list = DB.all('orders').sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  if (f !== 'ALL') list = list.filter(o => o.status === f);
  if (q) list = list.filter(o => (o.code + ' ' + o.userName + ' ' + (o.items || []).map(i => i.productName).join(' ') + ' ' + o.userEmail).toLowerCase().includes(q));
  $('#ordersTable').innerHTML =
    '<thead><tr><th>Kode</th><th>Pembeli</th><th>Layanan</th><th>Total</th><th>Pembayaran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
    (list.length ? list.map(o => {
      const it = (o.items || [])[0] || {};
      return '<tr><td><b>' + esc(o.code) + '</b><div class="small muted">' + new Date(o.createdAt).toLocaleString('id-ID') + '</div></td>' +
        '<td>' + esc(o.userName) + '<div class="small muted">' + esc(o.userEmail) + '</div></td>' +
        '<td>' + esc(it.productName || '-') + '<div class="small muted">' + esc(it.optionLabel || '') + '</div></td>' +
        '<td class="tabnum"><b>' + money(o.total) + '</b>' + (o.discount ? '<div class="small" style="color:var(--ok)">-' + money(o.discount) + '</div>' : '') + '</td>' +
        '<td><span class="st pending">QRIS</span></td>' +
        '<td><select class="input" data-status="' + o.id + '" style="padding:7px 10px;font-size:12px">' +
          Object.keys(ST_LABEL).map(k => '<option value="' + k + '"' + (o.status === k ? ' selected' : '') + '>' + ST_LABEL[k] + '</option>').join('') + '</select></td>' +
        '<td><button class="btn btn-sm" data-odetail="' + o.id + '">Detail</button> <button class="btn btn-sm btn-danger" data-odel="' + o.id + '">Hapus</button></td></tr>';
    }).join('') : '<tr><td colspan="7" style="text-align:center;padding:34px;color:var(--muted)">Tidak ada pesanan.</td></tr>') + '</tbody>';
  $('#nOrders').textContent = DB.all('orders').length;
}
document.addEventListener('change', e => {
  const sel = e.target.closest('[data-status]');
  if (!sel) return;
  const o = DB.setOrderStatus(sel.dataset.status, sel.value, 'Status diubah admin menjadi ' + ST_LABEL[sel.value]);
  toast('Status pesanan ' + o.code + ' → ' + ST_LABEL[sel.value], 'ok');
  renderOrders(); renderDash();
});
document.addEventListener('click', e => {
  const d = e.target.closest('[data-odetail]');
  if (d) { showOrder(d.dataset.odetail); return; }
  const del = e.target.closest('[data-odel]');
  if (del) {
    const o = DB.get('orders', del.dataset.odel);
    if (o && confirm('Hapus pesanan ' + o.code + '?')) { DB.remove('orders', o.id); toast('Pesanan dihapus', 'info'); renderOrders(); renderDash(); }
  }
});
function showOrder(id) {
  const o = DB.get('orders', id); if (!o) return;
  const it = (o.items || [])[0] || {};
  const dataRows = Object.keys(o.data || {}).map(k => '<div class="sum-row"><span class="muted">' + esc(k) + '</span><span>' + esc(o.data[k]) + '</span></div>').join('');
  const hist = (o.history || []).map(h => '<div class="prayer-row"><span class="nm small">' + esc(h.note || h.status) + '</span><span class="tm" style="font-size:10.5px">' + new Date(h.at).toLocaleString('id-ID') + '</span></div>').join('');
  openModal('Pesanan ' + o.code, new Date(o.createdAt).toLocaleString('id-ID'),
    '<div class="sum">' +
      '<div class="sum-row"><span class="muted">Status</span><span><span class="st ' + o.status + '">' + ST_LABEL[o.status] + '</span></span></div>' +
      '<div class="sum-row"><span class="muted">Pembeli</span><span>' + esc(o.userName) + '</span></div>' +
      '<div class="sum-row"><span class="muted">Email</span><span>' + esc(o.userEmail) + '</span></div>' +
      '<div class="sum-row"><span class="muted">Layanan</span><span>' + esc(it.productName) + '</span></div>' +
      '<div class="sum-row"><span class="muted">Paket</span><span>' + esc(it.optionLabel) + '</span></div>' +
      (o.discount ? '<div class="sum-row" style="color:var(--ok)"><span>Diskon ' + esc(o.promoCode) + '</span><span>− ' + money(o.discount) + '</span></div>' : '') +
      '<div class="sum-row total"><span>Total</span><span class="price-tag">' + money(o.total) + '</span></div>' +
    '</div>' +
    (dataRows ? '<h4 style="font-size:13px;font-weight:800;margin:16px 0 8px">Data pengorder</h4><div class="sum">' + dataRows + '</div>' : '') +
    '<h4 style="font-size:13px;font-weight:800;margin:16px 0 8px">Riwayat</h4><div class="prayer-list">' + hist + '</div>' +
    '<div class="row" style="gap:10px;margin-top:16px;flex-wrap:wrap">' +
      '<a class="btn btn-wa grow" target="_blank" rel="noopener" href="https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent('Halo Admin ABI STORE, saya konfirmasi pembayaran pesanan ' + o.code + ' (' + (it.productName || '') + ' • ' + money(o.total) + ').') + '">' + ic('chat') + ' Konfirmasi Pembayaran</a>' +
      '<button class="btn btn-primary" id="markPaid" type="button">' + ic('checkCircle') + ' Tandai Sudah Bayar</button>' +
    '</div>');
  $('#markPaid').addEventListener('click', () => {
    DB.setOrderStatus(o.id, 'paid', 'Pembayaran dikonfirmasi admin');
    toast('Pesanan ditandai sudah bayar', 'ok');
    closeModal(); renderOrders(); renderDash();
  });
}
$('#orderSearch').addEventListener('input', renderOrders);
$('#orderFilter').addEventListener('change', renderOrders);
$('#refreshOrders').addEventListener('click', () => { renderOrders(); toast('Data diperbarui', 'info', 1500); });

/* ---------- PRODUCTS ---------- */
function renderAdminProducts() {
  const list = DB.all('products');
  $('#nProducts').textContent = list.length;
  $('#adminProducts').innerHTML = list.map(p => {
    const min = (p.options || []).length ? Math.min.apply(null, p.options.map(o => o.price)) : 0;
    return '<article class="prod glass" style="--c:' + (p.color || 'rgba(56,189,248,.3)') + '">' +
      '<div class="prod-top"><div class="prod-ico">' + p.icon + '</div></div>' +
      '<div class="prod-body"><h3>' + esc(p.name) + (p.active === false ? ' <span class="st rej">NONAKTIF</span>' : '') + '</h3>' +
      '<p>' + esc((p.desc || '').slice(0, 90)) + '</p>' +
      '<div class="prod-off"><span class="off-chip">' + esc(p.category) + '</span>' +
      '<span class="off-chip">' + (p.options || []).length + ' paket</span>' +
      '<span class="off-chip">mulai ' + money(min) + '</span></div>' +
      '<div class="prod-foot"><button class="btn btn-sm" data-pedit="' + p.id + '">' + ic('edit') + ' Ubah</button>' +
      '<button class="btn btn-sm" data-ptoggle="' + p.id + '">' + (p.active === false ? ic('play') + ' Aktifkan' : ic('pause') + ' Nonaktif') + '</button>' +
      '<button class="btn btn-sm btn-danger" style="margin-left:auto" data-pdel="' + p.id + '">' + ic('trash') + '</button></div></div></article>';
  }).join('');
}
document.addEventListener('click', e => {
  const ed = e.target.closest('[data-pedit]'); if (ed) { openProductEditor(DB.get('products', ed.dataset.pedit)); return; }
  const tg = e.target.closest('[data-ptoggle]'); if (tg) { const p = DB.get('products', tg.dataset.ptoggle); DB.update('products', p.id, { active: p.active === false }); toast('Status produk diperbarui', 'info'); renderAdminProducts(); return; }
  const dl = e.target.closest('[data-pdel]'); if (dl) { const p = DB.get('products', dl.dataset.pdel); if (confirm('Hapus produk ' + p.name + '?')) { DB.remove('products', p.id); toast('Produk dihapus', 'info'); renderAdminProducts(); } }
});
$('#addProduct').addEventListener('click', () => openProductEditor(null));

function openProductEditor(p) {
  editProduct = p ? JSON.parse(JSON.stringify(p)) : {
    id: null, name: '', category: 'JASTEB', icon: 'rocket', color: 'rgba(56,189,248,.35)', badge: '', hot: false, vip: false,
    desc: '', price: 0, options: [{ id: 'o1', label: '', price: 0, note: '' }], features: [],
    fields: [{ key: 'email', label: 'Email', type: 'email', required: true, placeholder: '', hint: '' }], active: true
  };
  const d = editProduct;
  if (!ICON_OPTIONS.some(o => o[0] === d.icon)) d.icon = (window.ICONS && ICONS.byCategory[d.category]) || 'rocket';
  openModal(d.id ? 'Ubah Produk' : 'Tambah Produk Baru', d.id ? d.name : 'Isi detail layanan & paket harga',
    '<div class="row wrap" style="gap:12px">' +
      '<div class="field grow"><label>Nama Produk *</label><input class="input" id="pName" value="' + esc(d.name) + '"></div>' +
      '<div class="field" style="width:160px"><label>Kategori</label><select class="input" id="pCat">' +
        ['JASTEB', 'RESELLER', 'PROMOTED', 'BUG'].map(c => '<option' + (d.category === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
      '<div class="field" style="width:180px"><label>Ikon</label><select class="input" id="pIcon">' + ICON_OPTIONS.map(o => '<option value="' + o[0] + '"' + (d.icon === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
    '</div>' +
    '<div class="field"><label>Deskripsi</label><textarea class="input" id="pDesc">' + esc(d.desc || '') + '</textarea></div>' +
    '<div class="row wrap" style="gap:12px">' +
      '<div class="field grow"><label>Badge (opsional)</label><input class="input" id="pBadge" value="' + esc(d.badge || '') + '" placeholder="TERLARIS"></div>' +
      '<div class="field grow"><label>Warna Aksen (CSS)</label><input class="input" id="pColor" value="' + esc(d.color || '') + '" placeholder="rgba(56,189,248,.35)"></div>' +
    '</div>' +
    '<label class="check"><input type="checkbox" id="pHot"' + (d.hot ? ' checked' : '') + '> <span>Tandai "TERLARIS" (badge merah)</span></label>' +
    '<label class="check"><input type="checkbox" id="pVip"' + (d.vip ? ' checked' : '') + '> <span>Tandai "RESELLER" (badge ungu)</span></label>' +
    '<label class="check"><input type="checkbox" id="pActive"' + (d.active !== false ? ' checked' : '') + '> <span>Produk aktif (tampil di menu pelanggan)</span></label>' +
    '<div class="divider"></div>' +
    '<div class="row between"><h4 style="font-size:13.5px;font-weight:800">Paket Harga</h4><button class="btn btn-sm" id="addOpt" type="button">＋ Tambah Paket</button></div>' +
    '<div id="optEditor"></div>' +
    '<div class="divider"></div>' +
    '<div class="row between"><h4 style="font-size:13.5px;font-weight:800">Data yang Diminta dari Pembeli</h4><button class="btn btn-sm" id="addField" type="button">＋ Tambah Field</button></div>' +
    '<div id="fieldEditor"></div>' +
    '<div class="field" style="margin-top:12px"><label>Fitur / Benefit (satu per baris)</label><textarea class="input" id="pFeatures" placeholder="Bisa open jasa order&#10;Mendapatkan panel">' + esc((d.features || []).join('\n')) + '</textarea></div>' +
    '<button class="btn btn-primary btn-block btn-lg" id="saveProduct" type="button" style="margin-top:14px">' + ic('save') + ' Simpan Produk</button>');

  const drawOpts = () => {
    $('#optEditor').innerHTML = editProduct.options.map((o, i) =>
      '<div class="row wrap" style="gap:8px;margin-bottom:8px;padding:10px;border-radius:13px;background:var(--glass);border:1px solid var(--stroke-2)">' +
        '<input class="input" data-oi="' + i + '" data-ok="label" value="' + esc(o.label || '') + '" placeholder="Label paket (mis. 30 RESS)" style="flex:2;min-width:150px">' +
        '<input class="input" data-oi="' + i + '" data-ok="price" type="number" value="' + (o.price || 0) + '" placeholder="Harga" style="flex:1;min-width:100px">' +
        '<input class="input" data-oi="' + i + '" data-ok="note" value="' + esc(o.note || '') + '" placeholder="Keterangan" style="flex:2;min-width:130px">' +
        '<button class="btn btn-sm btn-danger" data-orm="' + i + '" type="button">' + ic('x') + '</button></div>').join('');
  };
  const drawFields = () => {
    $('#fieldEditor').innerHTML = editProduct.fields.map((f, i) =>
      '<div class="row wrap" style="gap:8px;margin-bottom:8px;padding:10px;border-radius:13px;background:var(--glass);border:1px solid var(--stroke-2)">' +
        '<input class="input" data-fi="' + i + '" data-fk="label" value="' + esc(f.label || '') + '" placeholder="Label" style="flex:2;min-width:160px">' +
        '<select class="input" data-fi="' + i + '" data-fk="type" style="flex:1;min-width:120px">' +
          ['text', 'email', 'tel', 'textarea'].map(t => '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
        '<input class="input" data-fi="' + i + '" data-fk="hint" value="' + esc(f.hint || '') + '" placeholder="Petunjuk" style="flex:2;min-width:140px">' +
        '<label class="check" style="margin:0"><input type="checkbox" data-fi="' + i + '" data-fk="required"' + (f.required ? ' checked' : '') + '> <span>Wajib</span></label>' +
        '<button class="btn btn-sm btn-danger" data-frm="' + i + '" type="button">' + ic('x') + '</button></div>').join('');
  };
  drawOpts(); drawFields();

  $('#optEditor').addEventListener('input', e => {
    const el = e.target.closest('[data-oi]'); if (!el) return;
    editProduct.options[Number(el.dataset.oi)][el.dataset.ok] = el.dataset.ok === 'price' ? Number(el.value || 0) : el.value;
  });
  $('#optEditor').addEventListener('click', e => {
    const b = e.target.closest('[data-orm]'); if (!b) return;
    editProduct.options.splice(Number(b.dataset.orm), 1); drawOpts();
  });
  $('#fieldEditor').addEventListener('input', e => {
    const el = e.target.closest('[data-fi]'); if (!el) return;
    const f = editProduct.fields[Number(el.dataset.fi)];
    if (el.type === 'checkbox') f[el.dataset.fk] = el.checked; else f[el.dataset.fk] = el.value;
  });
  $('#fieldEditor').addEventListener('click', e => {
    const b = e.target.closest('[data-frm]'); if (!b) return;
    editProduct.fields.splice(Number(b.dataset.frm), 1); drawFields();
  });
  $('#addOpt').addEventListener('click', () => { editProduct.options.push({ id: 'o' + Date.now().toString(36), label: '', price: 0, note: '' }); drawOpts(); });
  $('#addField').addEventListener('click', () => { editProduct.fields.push({ key: 'f' + Date.now().toString(36), label: '', type: 'text', required: false, placeholder: '', hint: '' }); drawFields(); });

  $('#saveProduct').addEventListener('click', () => {
    const name = $('#pName').value.trim();
    if (!name) { toast('Nama produk wajib diisi', 'err'); return; }
    const opts = editProduct.options.filter(o => o.label.trim() && Number(o.price) > 0);
    if (!opts.length) { toast('Minimal satu paket harga yang valid', 'err'); return; }
    const fields = editProduct.fields.filter(f => f.label.trim()).map(f => ({
      key: f.key || f.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field',
      label: f.label, type: f.type || 'text', required: !!f.required, placeholder: f.placeholder || '', hint: f.hint || ''
    }));
    const payload = {
      name: name, category: $('#pCat').value, icon: $('#pIcon').value || 'rocket', color: $('#pColor').value || 'rgba(56,189,248,.35)',
      badge: $('#pBadge').value.trim(), hot: $('#pHot').checked, vip: $('#pVip').checked, active: $('#pActive').checked,
      desc: $('#pDesc').value.trim(), price: Math.min.apply(null, opts.map(o => Number(o.price))),
      options: opts, fields: fields, features: $('#pFeatures').value.split('\n').map(x => x.trim()).filter(Boolean)
    };
    if (editProduct.id) { DB.update('products', editProduct.id, payload); toast('Produk diperbarui', 'ok'); }
    else { DB.insert('products', Object.assign({ id: 'p_' + Date.now().toString(36) }, payload)); toast('Produk ditambahkan', 'ok'); }
    closeModal(); renderAdminProducts(); renderDash();
  });
}

/* ---------- PROMOS ---------- */
function renderPromos() {
  const list = DB.all('promos');
  $('#nPromos').textContent = list.length;
  $('#promosTable').innerHTML = '<thead><tr><th>Kode</th><th>Jenis</th><th>Nilai</th><th>Min. Belanja</th><th>Potongan Maks</th><th>Berlaku</th><th>Dipakai</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
    (list.length ? list.map(p => '<tr><td><b>' + esc(p.code) + '</b><div class="small muted">' + esc(p.note || '') + '</div></td>' +
      '<td>' + (p.type === 'percent' ? 'Persentase' : 'Potongan') + '</td>' +
      '<td class="tabnum">' + (p.type === 'percent' ? p.value + '%' : money(p.value)) + '</td>' +
      '<td class="tabnum">' + (p.minOrder ? money(p.minOrder) : '-') + '</td>' +
      '<td class="tabnum">' + (p.maxDiscount ? money(p.maxDiscount) : '-') + '</td>' +
      '<td class="small">' + esc(p.expiry || 'Tanpa batas') + '</td>' +
      '<td class="tabnum">' + (p.used || 0) + '</td>' +
      '<td><span class="st ' + (p.active ? 'done' : 'rej') + '">' + (p.active ? 'Aktif' : 'Nonaktif') + '</span></td>' +
      '<td><button class="btn btn-sm" data-prtoggle="' + esc(p.code) + '">' + (p.active ? ic('pause') : ic('play')) + '</button> ' +
      '<button class="btn btn-sm btn-danger" data-prdel="' + esc(p.code) + '">' + ic('trash') + '</button></td></tr>').join('')
      : '<tr><td colspan="9" style="text-align:center;padding:34px;color:var(--muted)">Belum ada kode promo.</td></tr>') + '</tbody>';
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-prtoggle]');
  if (t) { const p = DB.all('promos').find(x => x.code === t.dataset.prtoggle); DB.update('promos', p.id, { active: !p.active }); toast('Promo diperbarui', 'info'); renderPromos(); return; }
  const d = e.target.closest('[data-prdel]');
  if (d) { if (confirm('Hapus promo ' + d.dataset.prdel + '?')) { const p = DB.all('promos').find(x => x.code === d.dataset.prdel); DB.remove('promos', p.id); toast('Promo dihapus', 'info'); renderPromos(); } }
});
$('#addPromo').addEventListener('click', () => {
  openModal('Tambah Kode Promo', 'Diskon untuk pelanggan ABI STORE',
    '<div class="row wrap" style="gap:12px">' +
      '<div class="field grow"><label>Kode *</label><input class="input" id="prCode" placeholder="NEW10" style="text-transform:uppercase"></div>' +
      '<div class="field" style="width:170px"><label>Jenis</label><select class="input" id="prType"><option value="percent">Persentase (%)</option><option value="fixed">Potongan (Rp)</option></select></div>' +
      '<div class="field" style="width:160px"><label>Nilai</label><input class="input" id="prValue" type="number" value="10"></div>' +
    '</div>' +
    '<div class="row wrap" style="gap:12px">' +
      '<div class="field grow"><label>Minimum Belanja (Rp)</label><input class="input" id="prMin" type="number" value="0"></div>' +
      '<div class="field grow"><label>Maks Potongan (Rp, 0 = tanpa batas)</label><input class="input" id="prMax" type="number" value="0"></div>' +
      '<div class="field grow"><label>Berlaku Sampai</label><input class="input" id="prExp" type="date"></div>' +
    '</div>' +
    '<div class="field"><label>Catatan</label><input class="input" id="prNote" placeholder="Diskon 10% untuk semua layanan"></div>' +
    '<button class="btn btn-primary btn-block btn-lg" id="savePromo" type="button" style="margin-top:10px">' + ic('save') + ' Simpan Promo</button>');
  $('#savePromo').addEventListener('click', () => {
    const code = $('#prCode').value.trim().toUpperCase();
    if (!code) { toast('Kode promo wajib diisi', 'err'); return; }
    if (DB.all('promos').some(p => p.code.toUpperCase() === code)) { toast('Kode sudah ada', 'err'); return; }
    DB.insert('promos', {
      code: code, type: $('#prType').value, value: Number($('#prValue').value || 0),
      minOrder: Number($('#prMin').value || 0), maxDiscount: Number($('#prMax').value || 0),
      expiry: $('#prExp').value || '', note: $('#prNote').value.trim(), active: true, used: 0
    });
    toast('Promo ' + code + ' dibuat', 'ok'); closeModal(); renderPromos();
  });
});

/* ---------- USERS ---------- */
function renderUsers() {
  const list = DB.all('users');
  $('#nUsers').textContent = list.length;
  $('#usersTable').innerHTML = '<thead><tr><th>Nama</th><th>Email</th><th>WhatsApp</th><th>Role</th><th>Status</th><th>Daftar</th><th>Aksi</th></tr></thead><tbody>' +
    (list.length ? list.map(u => '<tr><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.email) + '</td><td>' + esc(u.phone || '-') + '</td>' +
      '<td><span class="st ' + (u.role === 'admin' ? 'vip' : 'proc') + '">' + esc(u.role || 'user') + '</span></td>' +
      '<td><span class="st ' + (u.active === false ? 'rej' : 'paid') + '">' + (u.active === false ? 'Nonaktif' : 'Aktif') + '</span></td>' +
      '<td class="small">' + new Date(u.createdAt).toLocaleDateString('id-ID') + '</td>' +
      '<td><button class="btn btn-sm" data-utoggle="' + u.id + '">' + (u.active === false ? ic('play') + ' Aktifkan' : ic('pause') + ' Nonaktif') + '</button> ' +
      '<button class="btn btn-sm btn-danger" data-udel="' + u.id + '">' + ic('trash') + '</button></td></tr>').join('')
      : '<tr><td colspan="7" style="text-align:center;padding:34px;color:var(--muted)">Belum ada akun.</td></tr>') + '</tbody>';
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-utoggle]');
  if (t) { const u = DB.get('users', t.dataset.utoggle); DB.update('users', u.id, { active: u.active === false }); toast('Status akun diperbarui', 'info'); renderUsers(); return; }
  const d = e.target.closest('[data-udel]');
  if (d) { const u = DB.get('users', d.dataset.udel); if (u.role === 'admin') { toast('Akun admin tidak bisa dihapus', 'err'); return; } if (confirm('Hapus akun ' + u.name + '?')) { DB.remove('users', u.id); toast('Akun dihapus', 'info'); renderUsers(); } }
});

/* ---------- DATABASE ---------- */
function renderDB() {
  const s = DB.stats();
  const d = DB.all('orders').reduce((a, o) => a + (o.total || 0), 0);
  $('#dbStats').innerHTML = [
    [ic('box'), DB.all('products').length, 'Produk'], [ic('receipt'), DB.all('orders').length, 'Pesanan'],
    [ic('users'), DB.all('users').length, 'Akun'], [ic('tag'), DB.all('promos').length, 'Promo'],
    [ic('wallet'), money(d), 'Nilai Transaksi']
  ].map(c => '<div class="stat-card glass"><b class="tabnum">' + c[1] + '</b><span>' + c[2] + '</span></div>').join('');
  $('#dbSchema').innerHTML = [
    ['users', 'Akun pembeli: nama, email, telp, hash password, role, status'],
    ['products', 'Katalog layanan: nama, kategori, ikon, paket harga, field yang diminta'],
    ['orders', 'Pesanan: kode, item, data pengorder, diskon, total, status, riwayat'],
    ['promos', 'Kode promo: jenis, nilai, minimum belanja, masa berlaku'],
    ['settings', 'Identitas toko, jadwal buka/tutup, QRIS, kota sholat, kode admin']
  ].map(r => '<div class="prayer-row"><span class="nm small">' + r[0] + '</span><span class="tm" style="font-size:11px;max-width:65%;text-align:right">' + esc(r[1]) + '</span></div>').join('');
}
$('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([DB.exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'abi-store-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click(); URL.revokeObjectURL(a.href);
  toast('Database diunduh', 'ok');
});
$('#importFile').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try { DB.importJSON(r.result); toast('Database berhasil diimpor', 'ok'); renderAllAdmin(); }
    catch (err) { toast('Gagal import: ' + err.message, 'err'); }
  };
  r.readAsText(f);
});
$('#resetBtn').addEventListener('click', () => {
  if (!confirm('Reset SELURUH database ke default? Semua akun, pesanan, dan promo akan hilang.')) return;
  DB.reset(); toast('Database direset ke default', 'info'); renderAllAdmin();
});

/* ---------- SETTINGS ---------- */
function fillSettings() {
  const s = DB.settings();
  $('#sStoreName').value = s.storeName || ''; $('#sTagline').value = s.tagline || '';
  $('#sAdminPhone').value = s.adminPhone || ''; $('#sAdminEmail').value = s.adminEmail || '';
  $('#sWaChannel').value = s.waChannel || ''; $('#sOpenTime').value = s.openTime || '08:00';
  $('#sCloseTime').value = s.closeTime || '24:00'; $('#sPrayerCity').value = s.prayerCity || 'Jakarta';
  $('#sPrayerCountry').value = s.prayerCountry || 'Indonesia'; $('#sPrayerMethod').value = String(s.prayerMethod || 20);
  $('#sAnnouncement').value = s.announcement || ''; $('#sQrisName').value = s.qrisName || '';
  $('#sQrisNumber').value = s.qrisNumber || ''; $('#sQrisUrl').value = s.qris || '';
  $('#sLogoUrl').value = s.logo || ''; $('#sAdminPass').value = s.adminPasscode || '';
  $('#qrisPreview').src = s.qris || 'assets/img/qris.jpg';
  $('#pSub').textContent = s.storeName || 'ABI STORE';
  $('#pBrand').querySelector('.nav-logo').src = s.logo || 'assets/img/logo.jpg';
}
function readImage(input, cb) {
  const f = input.files && input.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => cb(r.result);
  r.readAsDataURL(f);
}
$('#sQrisUpload').addEventListener('change', e => readImage(e.target, url => {
  $('#sQrisUrl').value = url; $('#qrisPreview').src = url; toast('Gambar QRIS siap disimpan', 'info');
}));
$('#sLogoUpload').addEventListener('change', e => readImage(e.target, url => {
  $('#sLogoUrl').value = url; $('#pBrand').querySelector('.nav-logo').src = url; toast('Logo siap disimpan', 'info');
}));
$('#saveSettings').addEventListener('click', () => {
  const patch = {
    storeName: $('#sStoreName').value.trim() || 'ABI STORE',
    tagline: $('#sTagline').value.trim(),
    adminPhone: $('#sAdminPhone').value.trim(),
    adminEmail: $('#sAdminEmail').value.trim(),
    waChannel: $('#sWaChannel').value.trim(),
    openTime: $('#sOpenTime').value || '08:00',
    closeTime: $('#sCloseTime').value || '24:00',
    prayerCity: $('#sPrayerCity').value.trim() || 'Jakarta',
    prayerCountry: $('#sPrayerCountry').value.trim() || 'Indonesia',
    prayerMethod: $('#sPrayerMethod').value,
    announcement: $('#sAnnouncement').value.trim(),
    qrisName: $('#sQrisName').value.trim(),
    qrisNumber: $('#sQrisNumber').value.trim(),
    qris: $('#sQrisUrl').value.trim() || 'assets/img/qris.jpg',
    logo: $('#sLogoUrl').value.trim() || 'assets/img/logo.jpg',
    adminPasscode: $('#sAdminPass').value.trim() || 'ABI2024'
  };
  DB.saveSettings(patch);
  fillSettings(); toast('Pengaturan tersimpan', 'ok');
});

/* ---------- BOOT ---------- */
function renderAllAdmin() {
  renderDash(); renderOrders(); renderAdminProducts(); renderPromos(); renderUsers(); renderDB(); fillSettings();
}
function enterAdmin() {
  const sess = DB.session();
  renderAllAdmin();
  const s = DB.settings();
  if (sess && sess.role === 'admin') { authed = true; }
  document.addEventListener('abi:db', renderAllAdmin);
}
$('#themeToggle').addEventListener('click', () => {
  const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(t);
});
$('#logoutBtn').addEventListener('click', () => { location.href = 'index.html'; });

document.addEventListener('DOMContentLoaded', () => {
  hydrateIcons(document);
  applyTheme(localStorage.getItem('abi_theme') || 'dark');
  const sess = DB.session();
  if (sess && sess.role === 'admin') { authed = true; $('#gate').classList.add('hide'); $('#panel').classList.remove('hide'); enterAdmin(); }
});
})();
