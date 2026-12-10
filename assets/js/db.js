/* =========================================================
   ABI STORE — DATABASE LAYER (localStorage, tersinkron antar tab)
   ========================================================= */
const DB = (() => {
  const KEY = 'abi_store_db_v1';
  const SKEY = 'abi_session_v1';

  const nowISO = () => new Date().toISOString();
  const rid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- hashing ---------- */
  async function hash(text) {
    const salt = 'abi::' + text.length + '::v1';
    try {
      if (window.crypto && crypto.subtle && crypto.subtle.digest) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + text));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fallback */ }
    let h1 = 5381, h2 = 52711;
    const s = salt + text;
    for (let i = 0; i < s.length; i++) {
      h1 = ((h1 << 5) + h1 + s.charCodeAt(i)) >>> 0;
      h2 = ((h2 << 5) + h2 + s.charCodeAt(i) * 31) >>> 0;
    }
    return 'fb' + h1.toString(16) + h2.toString(16);
  }

  /* ---------- seed ---------- */
  const DEFAULTS = {
    users: [],
    products: [
      {
        id: 'p_jasteeb', name: 'JASA ORDER JASTEB', slug: 'jasa-order-jasteeb',
        category: 'JASTEB', icon: 'rocket', color: 'rgba(47,107,255,.38)', badge: 'TERLARIS', hot: true,
        desc: 'Order disiarkan ke 30–170 akun sesuai paket. Proses cepat, garansi re-spread bila ada kendala.',
        price: 1000,
        options: [
          { id: 'o1', label: '30 RESS', price: 1000, note: '30 res order' },
          { id: 'o2', label: '50 RESS', price: 2000, note: '50 res order' },
          { id: 'o3', label: '60 RESS', price: 3000, note: '60 res order' },
          { id: 'o4', label: '80 RESS', price: 4000, note: '80 res order' },
          { id: 'o5', label: '100 RESS', price: 5000, note: '100 res order' },
          { id: 'o6', label: '120 RESS', price: 7000, note: '120 res order' },
          { id: 'o7', label: '150 RESS', price: 9000, note: '150 res order' },
          { id: 'o8', label: '170 RESS', price: 10000, note: '170 res order' }
        ],
        features: ['Proses real-time oleh admin', 'Email order memakai email Anda sendiri', 'Diproses admin segera setelah pembayaran', 'Support via WhatsApp'],
        fields: [
          { key: 'email', label: 'Email untuk Order (email Anda sendiri)', type: 'email', required: true, placeholder: 'nama@email.com', hint: 'WAJIB memakai email Anda sendiri agar order langsung diproses admin.' },
          { key: 'catatan', label: 'Catatan Tambahan (opsional)', type: 'textarea', required: false, placeholder: 'Contoh: order jam 19.00, target Bandung' }
        ],
        active: true, createdAt: nowISO()
      },
      {
        id: 'p_reseller', name: 'RESELLER JASTEB', slug: 'reseller-jasteeb',
        category: 'RESELLER', icon: 'crown', color: 'rgba(124,92,255,.38)', badge: 'RESELLER', vip: true,
        desc: 'Buka jasa order sendiri, dapat panel JASTEB, dan bisa dijual ke Gmail maupun Uncheck.',
        price: 5000,
        options: [
          { id: 'r1', label: 'RESELLER JASTEB', price: 5000, note: 'Paket reseller hemat' },
          { id: 'r2', label: 'RESELLER JASTEB (PREMIUM)', price: 10000, note: 'Paket reseller premium' }
        ],
        features: ['Bisa open jasa order JASTEB', 'Mendapatkan panel JASTEB', 'Buka sendiri juga bisa', 'Pasti balmond jika konsisten', 'Bisa jual ke Gmail', 'Bisa jual ke Uncheck'],
        fields: [
          { key: 'email', label: 'Email Reseller (email Anda sendiri)', type: 'email', required: true, placeholder: 'nama@email.com', hint: 'WAJIB memakai email Anda sendiri untuk aktivasi reseller.' },
          { key: 'wa', label: 'Nomor WhatsApp Aktif', type: 'tel', required: true, placeholder: '08xxxxxxxxxx', hint: 'Dipakai admin saat konfirmasi & pemberian panel.' }
        ],
        active: true, createdAt: nowISO()
      },
      {
        id: 'p_ppgrup', name: 'JASA PP GRUP (PAID PROMOTED)', slug: 'jasa-pp-grup',
        category: 'PROMOTED', icon: 'megaphone', color: 'rgba(34,211,238,.36)', badge: 'PROMOTED',
        desc: 'Promosi ke grup WhatsApp: 15–35 member ditambahkan sesuai paket. Target grup ditentukan pembeli.',
        price: 5000,
        options: [
          { id: 'g1', label: '15 MEMBER', price: 5000, note: 'Tambah 15 member' },
          { id: 'g2', label: '25 MEMBER', price: 10000, note: 'Tambah 25 member' },
          { id: 'g3', label: '30 MEMBER', price: 15000, note: 'Tambah 30 member' },
          { id: 'g4', label: '35 MEMBER', price: 20000, note: 'Tambah 35 member' }
        ],
        features: ['Penambahan member sesuai paket', 'Target grup bisa ditentukan', 'Proses cepat setelah pembayaran', 'Konfirmasi langsung ke admin'],
        fields: [
          { key: 'link', label: 'Link Grup WhatsApp', type: 'text', required: true, placeholder: 'https://chat.whatsapp.com/...', hint: 'Kirim link grup yang akan dipromosikan.' },
          { key: 'hp', label: 'Nomor HP Admin Grup', type: 'tel', required: true, placeholder: '08xxxxxxxxxx', hint: 'Nomor HP yangReceiveVE & mengInvite member.' }
        ],
        active: true, createdAt: nowISO()
      },
      {
        id: 'p_bugwa', name: 'BUG WHATSAPP (NOMOR)', slug: 'bug-wa-nomor',
        category: 'BUG', icon: 'bug', color: 'rgba(239,68,68,.34)', badge: 'BUG WA',
        desc: 'Bug WhatsApp untuk 1–5 nomor target. Proses 5–15 menit, garansi 24 jam.',
        price: 2000,
        options: [
          { id: 'b1', label: '1 NOMOR', price: 2000, note: '1 nomor' },
          { id: 'b2', label: '2 NOMOR', price: 3000, note: '2 nomor' },
          { id: 'b3', label: '3 NOMOR', price: 4000, note: '3 nomor' },
          { id: 'b4', label: '4 NOMOR', price: 5000, note: '4 nomor' },
          { id: 'b5', label: '5 NOMOR', price: 6000, note: '5 nomor' }
        ],
        features: ['Target sesuai permintaan', 'Proses 5–15 menit', 'Garansi 24 jam', 'Admin buka jam operasional'],
        fields: [
          { key: 'nomor_anda', label: 'Nomor Anda (Pengorder)', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'nomor_target', label: 'Nomor Target', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'link', label: 'Link yang Ditanyakan', type: 'text', required: true, placeholder: 'https://chat.whatsapp.com/... atau link terkait', hint: 'Sertakan link yang ditanyakan agar proses tepat sasaran.' }
        ],
        active: true, createdAt: nowISO()
      },
      {
        id: 'p_buggrup', name: 'BUG GRUP WHATSAPP', slug: 'bug-grup',
        category: 'BUG', icon: 'grid', color: 'rgba(245,158,11,.34)', badge: 'BUG GRUP',
        desc: 'Bug untuk 1–5 grup WhatsApp. Kirim link grup, admin eksekusi sesuai jadwal.',
        price: 2000,
        options: [
          { id: 'bg1', label: '1 GRUP', price: 2000, note: '1 grup' },
          { id: 'bg2', label: '2 GRUP', price: 3000, note: '2 grup' },
          { id: 'bg3', label: '3 GRUP', price: 4000, note: '3 grup' },
          { id: 'bg4', label: '4 GRUP', price: 5000, note: '4 grup' },
          { id: 'bg5', label: '5 GRUP', price: 6000, note: '5 grup' }
        ],
        features: ['Link grup dikirim terpisah', 'Eksekusi sesuai jadwal', 'Support via WhatsApp', 'Pantau progres ke admin'],
        fields: [
          { key: 'nomor_anda', label: 'Nomor Anda (Pengorder)', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'nomor_target', label: 'Nomor Target / Admin Grup', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'link', label: 'Link Grup yang Ditanyakan', type: 'text', required: false, placeholder: 'https://chat.whatsapp.com/...' }
        ],
        active: true, createdAt: nowISO()
      }
    ],
    orders: [],
    promos: [
      { code: 'ABI10', type: 'percent', value: 10, minOrder: 0, maxDiscount: 10000, active: true, expiry: '', used: 0, note: 'Diskon 10% untuk semua layanan' },
      { code: 'HEMAT5K', type: 'fixed', value: 5000, minOrder: 15000, maxDiscount: 0, active: true, expiry: '', used: 0, note: 'Potongan Rp5.000 min. belanja Rp15.000' }
    ],
    settings: {
      storeName: 'ABI STORE',
      tagline: 'Solusi Digital Order & Otomatisi WhatsApp',
      adminPhone: '089603532926',
      adminEmail: 'abdilahabi4567@gmail.com',
      waChannel: 'https://whatsapp.com/channel/0029VbDqw7tADTOEE2wbAK1i',
      logo: 'assets/img/logo.jpg',
      qris: 'assets/img/qris.jpg',
      openTime: '08:00',
      closeTime: '24:00',
      prayerCity: 'Jakarta',
      prayerCountry: 'Indonesia',
      prayerMethod: '20',
      adminPasscode: 'ABI2024',
      announcement: 'Selamat datang di ABI STORE — order online, pembayaran QRIS, proses cepat oleh admin.',
      qrisName: 'ABI STORE',
      qrisNumber: '089603532926'
    },
    meta: { seeded: true, version: 1 }
  };

  /* ---------- storage ---------- */
  let cache = null;
  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        cache = Object.assign({}, structuredClone(DEFAULTS), parsed);
        cache.settings = Object.assign({}, DEFAULTS.settings, parsed.settings || {});
        if (!Array.isArray(cache.products) || !cache.products.length) cache.products = structuredClone(DEFAULTS.products);
        if (!Array.isArray(cache.promos)) cache.promos = structuredClone(DEFAULTS.promos);
        if (!Array.isArray(cache.users)) cache.users = [];
        if (!Array.isArray(cache.orders)) cache.orders = [];
        /* normalisasi ikon ke kunci SVG yang valid (bukan lagi ikon lama) */
        const validIcons = (window.ICONS && window.ICONS.keys) || [];
        const byCat = (window.ICONS && window.ICONS.byCategory) || {};
        cache.products.forEach(p => { if (validIcons.indexOf(p.icon) < 0) p.icon = byCat[p.category] || 'rocket'; });
        cache.orders.forEach(o => (o.items || []).forEach(it => { if (validIcons.indexOf(it.icon) < 0) it.icon = 'receipt'; }));
        return cache;
      }
    } catch (e) { console.warn('DB load gagal, memakai default', e); }
    cache = structuredClone(DEFAULTS);
    save();
    return cache;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(cache)); }
    catch (e) { console.error('DB save gagal', e); }
    try {
      window.dispatchEvent(new CustomEvent('abi:db', { detail: { t: Date.now() } }));
    } catch (e) {}
  }
  function table(name) { const d = load(); return d[name] || (d[name] = []); }
  function put(name, rows) { const d = load(); d[name] = rows; save(); return rows; }

  /* ---------- api ---------- */
  const api = {
    rid, nowISO, hash,
    all: (t) => table(t).slice(),
    get: (t, id) => table(t).find(r => r.id === id) || null,
    insert(t, row) {
      const r = Object.assign({ id: rid(t.slice(0, 3)), createdAt: nowISO() }, row);
      table(t).push(r); save(); return r;
    },
    update(t, id, patch) {
      const rows = table(t); const i = rows.findIndex(r => r.id === id);
      if (i < 0) return null;
      rows[i] = Object.assign({}, rows[i], patch, { updatedAt: nowISO() });
      save(); return rows[i];
    },
    remove(t, id) { put(t, table(t).filter(r => r.id !== id)); },
    settings: () => Object.assign({}, load().settings),
    saveSettings(patch) {
      const d = load();
      d.settings = Object.assign({}, d.settings, patch);
      save(); return d.settings;
    },
    reset() { localStorage.removeItem(KEY); cache = null; load(); save(); },

    /* users */
    async register(name, email, phone, password) {
      const e = String(email || '').trim().toLowerCase();
      if (table('users').some(u => u.email === e)) throw new Error('Email sudah terdaftar. Silakan masuk.');
      const u = {
        id: rid('usr'), name: String(name).trim(), email: e, phone: String(phone || '').trim(),
        password: await hash(password), role: 'user', active: true, createdAt: nowISO()
      };
      table('users').push(u); save();
      return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role };
    },
    async login(email, password) {
      const e = String(email || '').trim().toLowerCase();
      const u = table('users').find(x => x.email === e);
      if (!u) throw new Error('Akun tidak ditemukan.');
      if (u.active === false) throw new Error('Akun dinonaktifkan admin.');
      const h = await hash(password);
      if (h !== u.password) throw new Error('Password salah.');
      return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role || 'user' };
    },
    async changePassword(userId, oldP, newP) {
      const u = table('users').find(x => x.id === userId);
      if (!u) throw new Error('User tidak ditemukan');
      if (await hash(oldP) !== u.password) throw new Error('Password lama salah');
      u.password = await hash(newP); save(); return true;
    },

    /* session */
    session() { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } },
    setSession(s) { localStorage.setItem(SKEY, JSON.stringify(s)); },
    clearSession() { localStorage.removeItem(SKEY); },

    /* admin */
    async checkPasscode(code) {
      const s = api.settings();
      return (await hash(String(code || '').trim())) === (await hash(s.adminPasscode));
    },

    /* promo */
    validatePromo(code, total) {
      const c = String(code || '').trim().toUpperCase();
      if (!c) return { ok: false, msg: 'Masukkan kode promo' };
      const p = table('promos').find(x => x.code.toUpperCase() === c);
      if (!p) return { ok: false, msg: 'Kode promo tidak ditemukan' };
      if (!p.active) return { ok: false, msg: 'Kode promo sedang nonaktif' };
      if (p.expiry && new Date(p.expiry) < new Date()) return { ok: false, msg: 'Kode promo kedaluwarsa' };
      if (p.minOrder && total < p.minOrder) return { ok: false, msg: 'Minimum belanja Rp' + p.minOrder.toLocaleString('id-ID') };
      let disc = p.type === 'percent' ? Math.round(total * p.value / 100) : p.value;
      if (p.maxDiscount && disc > p.maxDiscount) disc = p.maxDiscount;
      disc = Math.min(disc, total);
      return { ok: true, code: p.code, discount: disc, promo: p };
    },

    /* orders */
    orderCode() {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      const prefix = 'ABI' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate());
      const n = table('orders').filter(o => (o.code || '').startsWith(prefix)).length + 1;
      return prefix + '-' + String(n).padStart(3, '0');
    },
    createOrder(order) {
      const o = Object.assign({
        id: rid('ord'), code: api.orderCode(), status: 'pending', createdAt: nowISO(),
        history: [{ status: 'pending', note: 'Pesanan dibuat, menunggu pembayaran', at: nowISO() }]
      }, order);
      table('orders').push(o); save(); return o;
    },
    setOrderStatus(id, status, note) {
      const o = table('orders').find(x => x.id === id);
      if (!o) return null;
      o.status = status;
      o.history = o.history || [];
      o.history.push({ status, note: note || '', at: nowISO() });
      o.updatedAt = nowISO();
      save(); return o;
    },
    ordersOf(userId) { return table('orders').filter(o => o.userId === userId).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')); },

    /* analytics */
    stats() {
      const o = table('orders');
      const paid = o.filter(x => ['paid', 'proc', 'done'].includes(x.status));
      return {
        orders: o.length,
        pending: o.filter(x => x.status === 'pending').length,
        paidCount: paid.length,
        revenue: paid.reduce((a, b) => a + (b.total || 0), 0),
        users: table('users').length,
        products: table('products').filter(p => p.active !== false).length
      };
    },

    /* backup */
    exportJSON() { return JSON.stringify(load(), null, 2); },
    importJSON(json) {
      const data = JSON.parse(json);
      if (!data || typeof data !== 'object') throw new Error('File tidak valid');
      cache = Object.assign({}, structuredClone(DEFAULTS), data);
      cache.settings = Object.assign({}, DEFAULTS.settings, data.settings || {});
      save(); return true;
    }
  };

  // seed akun admin default
  (async () => {
    const d = load();
    if (!d.users.some(u => u.role === 'admin')) {
      const s = d.settings;
      d.users.push({
        id: 'usr_admin', name: 'Admin ABI STORE', email: s.adminEmail, phone: s.adminPhone,
        password: await hash(s.adminPasscode), role: 'admin', active: true, createdAt: nowISO()
      });
      save();
    }
  })();

  return api;
})();
