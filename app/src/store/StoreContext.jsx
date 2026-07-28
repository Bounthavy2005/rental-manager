import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { createSeed } from '../lib/seed';
import { fmt, nf, nowDate, nowDateTime, currentMonthKey, isoToDMY, todayISO } from '../lib/format';
import { supabase } from '../lib/supabaseClient';

const THEME_KEY = 'rlm.theme';
const PROPERTY_NAME = 'ລະບົບຈັດການຫ້ອງແຖວ';

const roomToRow = (r) => ({
  id: r.id, building: r.building, number: r.number, code: r.code, status: r.status,
  rent: r.rent, type: r.type, elec_owner: r.elecOwner, meter_old: r.meterOld,
  meter_new: r.meterNew, tenant_id: r.tenantId,
});
const roomFromRow = (r) => ({
  id: r.id, building: r.building, number: r.number, code: r.code, status: r.status,
  rent: Number(r.rent) || 0, type: r.type, elecOwner: !!r.elec_owner, meterOld: Number(r.meter_old) || 0,
  meterNew: Number(r.meter_new) || 0, tenantId: r.tenant_id,
});
const tenantToRow = (t) => ({ id: t.id, name: t.name, phone: t.phone, room_code: t.roomCode, move_in: t.moveIn });
const tenantFromRow = (t) => ({ id: t.id, name: t.name, phone: t.phone, roomCode: t.room_code, moveIn: t.move_in });
const invoiceToRow = (iv) => ({
  no: iv.no, room_code: iv.roomCode, total: iv.total, status: iv.status, issue_date: iv.issueDate,
  rent: iv.rent, elec: iv.elec, meter_old: iv.meterOld, meter_new: iv.meterNew,
});
const invoiceFromRow = (iv) => ({
  no: iv.no, roomCode: iv.room_code, total: Number(iv.total) || 0, status: iv.status, issueDate: iv.issue_date,
  rent: Number(iv.rent) || 0, elec: Number(iv.elec) || 0, meterOld: Number(iv.meter_old) || 0, meterNew: Number(iv.meter_new) || 0,
});
const paymentToRow = (p) => ({ id: p.id, room_code: p.roomCode, tenant_name: p.tenantName, amount: p.amount, method: p.method, receiver: p.receiver, datetime: p.datetime, status: p.status, month_key: p.monthKey, invoice_no: p.invoiceNo });
const paymentFromRow = (p) => ({ id: p.id, roomCode: p.room_code, tenantName: p.tenant_name, amount: Number(p.amount) || 0, method: p.method, receiver: p.receiver, datetime: p.datetime, status: p.status, monthKey: p.month_key, invoiceNo: p.invoice_no || null });
const settingsToRow = (patch) => {
  const row = {};
  if (patch.elecPrice != null) row.elec_price = patch.elecPrice;
  if (patch.defaultRent != null) row.default_rent = patch.defaultRent;
  if (patch.adminName != null) row.admin_name = patch.adminName;
  if (patch.adminPhone != null) row.admin_phone = patch.adminPhone;
  return row;
};
const settingsFromRow = (s) => ({
  elecPrice: Number(s.elec_price) || 0, defaultRent: Number(s.default_rent) || 0,
  adminName: s.admin_name || '', adminPhone: s.admin_phone || '',
});

async function fetchAll() {
  const [b, r, t, iv, p, st, ph] = await Promise.all([
    supabase.from('buildings').select('*').order('id'),
    supabase.from('rooms').select('*'),
    supabase.from('tenants').select('*'),
    supabase.from('invoices').select('*'),
    supabase.from('payments').select('*').order('id', { ascending: false }),
    supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('photos').select('*'),
  ]);
  const photos = {};
  (ph.data || []).forEach(row => { photos[row.room_code] = row.data_url; });
  return {
    buildings: b.data || [],
    rooms: (r.data || []).map(roomFromRow),
    tenants: (t.data || []).map(tenantFromRow),
    invoices: (iv.data || []).map(invoiceFromRow),
    payments: (p.data || []).map(paymentFromRow),
    settings: st.data ? settingsFromRow(st.data) : createSeed().settings,
    photos,
  };
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [data, setData] = useState(() => ({
    buildings: [], rooms: [], tenants: [], invoices: [], payments: [], photos: {},
    settings: { elecPrice: 1500, defaultRent: 1000000, adminName: '', adminPhone: '' },
    dark: (() => { try { return localStorage.getItem(THEME_KEY) === '1'; } catch (e) { return false; } })(),
  }));
  const [authed, setAuthed] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [loading, setLoading] = useState(true);

  const [ui, setUi] = useState(() => ({
    page: 'dashboard',
    activeBuilding: 'A',
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 860 : false,
    drawerOpen: false,
    adminMenuOpen: false,
    invRoomCode: '',
    invMeterNew: 0,
    invIssueDate: todayISO(),
    payRoomCode: '',
    payMethod: 'cash',
    payReceiver: '',
    reportBuilding: 'all',
    paySearch: '',
    tenantSearch: '',
    modal: null,
    form: {},
    toast: '',
    confirm: null,
    billDetail: null,
  }));

  const toastTimer = useRef(null);
  const confirmFn = useRef(null);
  const extraFn = useRef(null);

  // auth session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthed(!!session);
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthed(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // load data from Supabase once authenticated
  useEffect(() => {
    if (!authed) { setLoading(false); return; }
    let cancelled = false;
    (async () => {
      setLoading(true);
      const fresh = await fetchAll();
      if (cancelled) return;
      setData(s => ({ ...fresh, dark: s.dark }));
      const firstOcc = fresh.rooms.find(r => r.status !== 'vacant');
      setUi(s => ({
        ...s,
        invRoomCode: s.invRoomCode || (firstOcc ? firstOcc.code : ''),
        invMeterNew: s.invMeterNew || (firstOcc ? firstOcc.meterNew : 0),
        payRoomCode: s.payRoomCode || (firstOcc ? firstOcc.code : ''),
      }));
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [authed]);

  // realtime sync: reflect changes made elsewhere (e.g. Supabase Table Editor) live
  useEffect(() => {
    if (!authed) return;
    let debounceTimer = null;
    const scheduleRefetch = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        const fresh = await fetchAll();
        setData(s => ({ ...fresh, dark: s.dark }));
      }, 400);
    };
    const channel = supabase.channel('rlm-realtime-sync');
    ['buildings', 'rooms', 'tenants', 'invoices', 'payments', 'settings', 'photos'].forEach(table => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, scheduleRefetch);
    });
    channel.subscribe();
    return () => { clearTimeout(debounceTimer); supabase.removeChannel(channel); };
  }, [authed]);

  // responsive
  useEffect(() => {
    const onResize = () => setUi(s => ({ ...s, isMobile: window.innerWidth < 860 }));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // theme sync
  useEffect(() => {
    document.documentElement.dataset.theme = data.dark ? 'dark' : 'light';
  }, [data.dark]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = useCallback((msg) => {
    setUi(s => ({ ...s, toast: msg }));
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setUi(s => ({ ...s, toast: '' })), 2400);
  }, []);

  const setPage = useCallback((page) => setUi(s => ({ ...s, page, drawerOpen: false })), []);
  const openDrawer = useCallback(() => setUi(s => ({ ...s, drawerOpen: true })), []);
  const closeDrawer = useCallback(() => setUi(s => ({ ...s, drawerOpen: false })), []);
  const setActiveBuilding = useCallback((id) => setUi(s => ({ ...s, activeBuilding: id })), []);

  const toggleAdminMenu = useCallback(() => setUi(s => ({ ...s, adminMenuOpen: !s.adminMenuOpen })), []);
  const closeAdminMenu = useCallback(() => setUi(s => ({ ...s, adminMenuOpen: false })), []);

  const login = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email: (email || '').trim(), password: password || '' });
    return !error;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUi(s => ({ ...s, adminMenuOpen: false, page: 'dashboard' }));
  }, []);

  const tenantName = useCallback((room) => {
    if (!room || room.status === 'vacant') return '— ວ່າງ —';
    const t = data.tenants.find(x => x.id === room.tenantId);
    return t ? t.name : 'ຜູ້ເຊົ່າ';
  }, [data.tenants]);

  const elecCost = useCallback((r) => {
    if (r && r.elecOwner) return 0;
    const u = Math.max(0, (r.meterNew || 0) - (r.meterOld || 0));
    return u * data.settings.elecPrice;
  }, [data.settings.elecPrice]);

  const roomTotal = useCallback((r) => r.rent + elecCost(r), [elecCost]);

  const nextCode = useCallback((building) => {
    const nums = data.rooms.filter(r => r.building === building).map(r => parseInt(r.number, 10));
    const mx = nums.length ? Math.max(...nums) : 0;
    return building + String(mx + 1).padStart(2, '0');
  }, [data.rooms]);

  const openModal = useCallback((type, form) => setUi(s => ({ ...s, modal: type, form })), []);
  const closeModal = useCallback(() => setUi(s => ({ ...s, modal: null, form: {} })), []);

  const askConfirm = useCallback((title, message, onConfirm, danger, opts) => {
    confirmFn.current = onConfirm;
    extraFn.current = opts && opts.extra ? opts.extra.onClick : null;
    setUi(s => ({
      ...s, confirm: {
        title, message, danger: !!danger,
        confirmLabel: opts && opts.confirmLabel,
        extraLabel: opts && opts.extra ? opts.extra.label : null,
      }
    }));
  }, []);
  const runConfirm = useCallback(() => {
    const fn = confirmFn.current;
    confirmFn.current = null;
    extraFn.current = null;
    setUi(s => ({ ...s, confirm: null }));
    if (fn) fn();
  }, []);
  const runExtra = useCallback(() => {
    const fn = extraFn.current;
    confirmFn.current = null;
    extraFn.current = null;
    setUi(s => ({ ...s, confirm: null }));
    if (fn) fn();
  }, []);
  const cancelConfirm = useCallback(() => {
    confirmFn.current = null;
    extraFn.current = null;
    setUi(s => ({ ...s, confirm: null }));
  }, []);

  const openBill = useCallback((info) => {
    const r = data.rooms.find(x => x.code === info.roomCode);
    const set = data.settings;
    const invoice = data.invoices.find(iv => iv.no === info.no);
    const useSnapshot = !!(invoice && invoice.rent > 0);
    const rent = useSnapshot ? invoice.rent : (r ? r.rent : 0);
    const meterOld = useSnapshot ? invoice.meterOld : (r ? (r.meterOld || 0) : 0);
    const meterNew = useSnapshot ? invoice.meterNew : (info.meterNew != null ? (Number(info.meterNew) || 0) : (r ? (r.meterNew || 0) : 0));
    const units = Math.max(0, meterNew - meterOld);
    const owner = !!(r && r.elecOwner);
    const elec = useSnapshot ? invoice.elec : (owner ? 0 : units * set.elecPrice);
    const total = info.total != null ? info.total : (useSnapshot ? invoice.total : rent + elec);
    const tenant = r ? data.tenants.find(t => t.id === r.tenantId) : null;
    const name = info.tenantName || (tenant ? tenant.name : 'ຜູ້ເຊົ່າ');
    const phone = (tenant && tenant.phone) ? tenant.phone : '';
    const digits = (phone || '').replace(/\D/g, '').replace(/^0/, '');
    const wphone = digits ? ('856' + digits) : '';
    const paid = info.status === 'paid';
    const issueDate = info.issueDate || nowDate();
    const msg = 'ໃບບິນຄ່າເຊົ່າ ' + info.no + '\n' + PROPERTY_NAME +
      '\nຫ້ອງ: ' + info.roomCode + (r ? (r.type === 'ac' ? ' (ຫ້ອງແອ)' : '') : '') +
      '\nຜູ້ເຊົ່າ: ' + name + '\nວັນທີອອກບິນ: ' + issueDate + '\nຄ່າເຊົ່າ: ' + fmt(rent) +
      '\nໄຟເກົ່າ: ' + nf(meterOld) + ' → ໄຟໃໝ່: ' + nf(meterNew) + ' = ' + units + ' ໜ່ວຍ' +
      '\nຄ່າໄຟ: ' + (owner ? 'ເຈົ້າຂອງຈ່າຍ' : fmt(elec)) + '\nລວມທັງໝົດ: ' + fmt(total) + '\n' +
      (paid ? ('ສະຖານະ: ຈ່າຍແລ້ວ ✓\nຈ່າຍວັນທີ: ' + (info.datetime || '') + '\nຜູ້ຮັບເງິນ: ' + (info.receiver || '')) : 'ກະລຸນາຊຳລະ. ຂອບໃຈ.');
    const waLink = (wphone ? ('https://wa.me/' + wphone) : 'https://wa.me/') + '?text=' + encodeURIComponent(msg);
    setUi(s => ({
      ...s, modal: 'bill', billDetail: {
        no: info.no, roomCode: info.roomCode, tenantName: name, phone: phone || '—',
        rentF: fmt(rent), elecF: owner ? 'ເຈົ້າຂອງຈ່າຍ' : fmt(elec), elecOwner: owner,
        typeLabel: r ? (r.type === 'ac' ? '❄️ ຫ້ອງແອ' : 'ຫ້ອງທຳມະດາ') : '',
        meterOldText: nf(meterOld), meterNewText: nf(meterNew), unitsText: units + ' ໜ່ວຍ',
        unitPriceText: fmt(set.elecPrice) + '/ໜ່ວຍ', totalF: fmt(total), issueDate, paid,
        statusLabel: paid ? 'ຈ່າຍແລ້ວ' : 'ບໍ່ທັນຈ່າຍ', statusColor: paid ? '#16A34A' : '#DC2626',
        statusBg: paid ? '#ECFDF5' : '#FEF2F2', payDatetime: info.datetime || '—',
        payReceiver: info.receiver || '—', waLink, propertyName: PROPERTY_NAME,
      }
    }));
  }, [data.rooms, data.tenants, data.settings, data.invoices]);

  const saveModal = useCallback(async () => {
    const { modal, form } = ui;
    if (modal === 'room') {
      let tenants = data.tenants.slice();
      let tenantId = null;
      let tenantToUpsert = null;
      const nm = (form.tenant || '').trim();
      if (form.status !== 'vacant' && nm) {
        const existingRoom = data.rooms.find(r => r.id === form.id);
        let t = existingRoom && existingRoom.tenantId ? tenants.find(x => x.id === existingRoom.tenantId) : null;
        if (!t) t = tenants.find(x => x.roomCode === form.code);
        t = t
          ? { ...t, name: nm, phone: form.phone || t.phone, roomCode: form.code, moveIn: form.moveIn || t.moveIn }
          : { id: Date.now(), name: nm, phone: form.phone || '020 ', roomCode: form.code, moveIn: form.moveIn || new Date().toISOString().slice(0, 10) };
        tenantId = t.id;
        tenantToUpsert = t;
      }
      const room = {
        id: form.id || form.code, building: form.building, number: String(form.code).replace(/\D/g, '').slice(-2),
        code: form.code, status: form.status, rent: Number(form.rent) || 0, type: form.type || 'normal',
        elecOwner: !!form.elecOwner, meterOld: Number(form.meterOld) || 0, meterNew: Number(form.meterNew) || 0, tenantId,
      };
      const { error: roomErr } = await supabase.from('rooms').upsert(roomToRow(room));
      if (roomErr) { showToast('ບັນທຶກຫ້ອງລົ້ມເຫຼວ ✕'); return; }
      if (tenantToUpsert) {
        const { error: tErr } = await supabase.from('tenants').upsert(tenantToRow(tenantToUpsert));
        if (tErr) { showToast('ບັນທຶກຜູ້ເຊົ່າລົ້ມເຫຼວ ✕'); return; }
        tenants = tenants.some(x => x.id === tenantToUpsert.id) ? tenants.map(x => x.id === tenantToUpsert.id ? tenantToUpsert : x) : [...tenants, tenantToUpsert];
      }
      setData(s => {
        const rooms = s.rooms.slice();
        const idx = rooms.findIndex(r => r.id === room.id);
        if (idx >= 0) rooms[idx] = room; else rooms.push(room);
        return { ...s, rooms, tenants };
      });
      closeModal();
      showToast('ບັນທຶກຫ້ອງແລ້ວ ✓');
    } else if (modal === 'building') {
      const bs = data.buildings.slice();
      const idx = bs.findIndex(b => b.id === form.id);
      const building = idx >= 0
        ? { ...bs[idx], name: form.name, address: form.address }
        : { id: String.fromCharCode(65 + bs.length), name: form.name || ('ຕຶກ ' + String.fromCharCode(65 + bs.length)), address: form.address || '' };
      const { error } = await supabase.from('buildings').upsert(building);
      if (error) { showToast('ບັນທຶກຕຶກລົ້ມເຫຼວ ✕'); return; }
      setData(s => {
        const list = s.buildings.slice();
        const i = list.findIndex(b => b.id === building.id);
        if (i >= 0) list[i] = building; else list.push(building);
        return { ...s, buildings: list };
      });
      closeModal();
      showToast('ບັນທຶກຕຶກແລ້ວ ✓');
    }
  }, [ui, data.rooms, data.tenants, data.buildings, closeModal, showToast]);

  const deleteRoomModal = useCallback(() => {
    const code = ui.form.code;
    askConfirm('ລົບຫ້ອງ ' + code + '?', 'ຂໍ້ມູນຫ້ອງ ' + code + ' ຈະຖືກລົບຖາວອນ. ຢືນຢັນບໍ່?', async () => {
      const { error } = await supabase.from('rooms').delete().eq('code', code);
      if (error) { showToast('ລຶບຫ້ອງລົ້ມເຫຼວ ✕'); return; }
      setData(s => ({ ...s, rooms: s.rooms.filter(r => r.code !== code) }));
      closeModal();
      showToast('ລຶບຫ້ອງແລ້ວ');
    }, true);
  }, [ui.form, askConfirm, closeModal, showToast]);

  const deleteBuilding = useCallback((id) => {
    askConfirm('ລົບຕຶກ ' + id + '?', 'ຕຶກ ' + id + ' ພ້ອມທຸກຫ້ອງໃນຕຶກຈະຖືກລົບຖາວອນ. ຢືນຢັນບໍ່?', async () => {
      const { error } = await supabase.from('buildings').delete().eq('id', id);
      if (error) { showToast('ລຶບຕຶກລົ້ມເຫຼວ ✕'); return; }
      setData(s => ({ ...s, buildings: s.buildings.filter(b => b.id !== id), rooms: s.rooms.filter(r => r.building !== id) }));
      showToast('ລຶບຕຶກແລ້ວ');
    }, true);
  }, [askConfirm, showToast]);

  const setPhoto = useCallback(async (roomCode, dataUrl) => {
    const { error } = await supabase.from('photos').upsert({ room_code: roomCode, data_url: dataUrl });
    if (error) { showToast('ບັນທຶກຮູບລົ້ມເຫຼວ ✕'); return; }
    setData(s => ({ ...s, photos: { ...s.photos, [roomCode]: dataUrl } }));
  }, [showToast]);

  const clearPhoto = useCallback(async (roomCode) => {
    await supabase.from('photos').delete().eq('room_code', roomCode);
    setData(s => {
      const photos = { ...s.photos };
      delete photos[roomCode];
      return { ...s, photos };
    });
  }, []);

  const doCreateInvoice = useCallback(async () => {
    const r = data.rooms.find(x => x.code === ui.invRoomCode);
    if (!r) return;
    const meterNew = Number(ui.invMeterNew) || 0;
    const units = Math.max(0, meterNew - r.meterOld);
    const elec = r.elecOwner ? 0 : units * data.settings.elecPrice;
    const total = r.rent + elec;
    const no = 'INV-' + r.code + '-' + Date.now();
    const issueDate = isoToDMY(ui.invIssueDate) || nowDate();
    const invoice = { no, roomCode: r.code, total, status: 'unpaid', issueDate, rent: r.rent, elec, meterOld: r.meterOld, meterNew };
    const { error } = await supabase.from('invoices').insert(invoiceToRow(invoice));
    if (error) { showToast('ສ້າງບິນລົ້ມເຫຼວ ✕'); return; }
    if (!r.elecOwner) {
      const { error: roomErr } = await supabase.from('rooms').update({ meter_old: meterNew, meter_new: meterNew }).eq('code', r.code);
      if (roomErr) showToast('ອັບເດດເລກໄຟຫ້ອງລົ້ມເຫຼວ ✕');
    }
    setData(s => ({
      ...s, invoices: [invoice, ...s.invoices],
      rooms: r.elecOwner ? s.rooms : s.rooms.map(x => x.code === r.code ? { ...x, meterOld: meterNew, meterNew } : x),
    }));
    if (data.photos[r.code]) clearPhoto(r.code);
    showToast('ສ້າງບິນ ' + no + ' (ບໍ່ທັນຈ່າຍ) ✓');
  }, [data.rooms, data.settings, data.photos, ui.invRoomCode, ui.invMeterNew, ui.invIssueDate, showToast, clearPhoto]);

  const deleteInvoiceAndCreate = useCallback(async (existingNo) => {
    await supabase.from('invoices').delete().eq('no', existingNo);
    setData(s => ({ ...s, invoices: s.invoices.filter(iv => iv.no !== existingNo) }));
    await doCreateInvoice();
  }, [doCreateInvoice]);

  const createInvoice = useCallback(() => {
    const r = data.rooms.find(x => x.code === ui.invRoomCode);
    if (!r) return;
    const existing = data.invoices.find(iv => iv.roomCode === r.code && iv.status === 'unpaid');
    if (existing) {
      askConfirm(
        'ຫ້ອງ ' + r.code + ' ມີບິນຄ້າງຢູ່ແລ້ວ',
        'ຫ້ອງນີ້ມີບິນ ' + existing.no + ' (' + fmt(existing.total) + ') ທີ່ຍັງບໍ່ທັນຈ່າຍ ຢູ່ແລ້ວ.\nຖ້າຫຼົງກົດສ້າງບິນຊ້ຳ ໃຫ້ເລືອກ "ລົບບິນເກົ່າ ແລ້ວສ້າງໃໝ່". ຖ້າຕັ້ງໃຈຈະອອກບິນຊ້ອນແທ້ ໃຫ້ເລືອກ "ສ້າງບິນຊ້ອນ".',
        () => deleteInvoiceAndCreate(existing.no),
        true,
        { confirmLabel: '🗑️ ລົບບິນເກົ່າ ແລ້ວສ້າງໃໝ່', extra: { label: 'ສ້າງບິນຊ້ອນ', onClick: doCreateInvoice } }
      );
    } else {
      doCreateInvoice();
    }
  }, [data.rooms, data.invoices, ui.invRoomCode, askConfirm, doCreateInvoice, deleteInvoiceAndCreate]);

  const deleteInvoice = useCallback((no) => {
    const invoice = data.invoices.find(iv => iv.no === no);
    if (!invoice) return;
    askConfirm('ລົບບິນ ' + no + '?', 'ບິນຫ້ອງ ' + invoice.roomCode + ' (' + fmt(invoice.total) + ') ຈະຖືກລົບຖາວອນ. ຢືນຢັນບໍ່?', async () => {
      const { error } = await supabase.from('invoices').delete().eq('no', no);
      if (error) { showToast('ລົບບິນລົ້ມເຫຼວ ✕'); return; }
      const r = data.rooms.find(x => x.code === invoice.roomCode);
      const revertMeter = r && !r.elecOwner && invoice.meterOld != null;
      if (revertMeter) {
        await supabase.from('rooms').update({ meter_old: invoice.meterOld, meter_new: invoice.meterOld }).eq('code', invoice.roomCode);
      }
      setData(s => ({
        ...s,
        invoices: s.invoices.filter(iv => iv.no !== no),
        rooms: revertMeter ? s.rooms.map(x => x.code === invoice.roomCode ? { ...x, meterOld: invoice.meterOld, meterNew: invoice.meterOld } : x) : s.rooms,
      }));
      closeModal();
      showToast('ລົບບິນແລ້ວ ✓');
    }, true);
  }, [data.invoices, data.rooms, askConfirm, showToast, closeModal]);

  const recordPayment = useCallback((roomCodeOverride) => {
    const code = roomCodeOverride || ui.payRoomCode;
    const r = data.rooms.find(x => x.code === code);
    if (!r) return;
    const unpaidInvoice = data.invoices.find(iv => iv.roomCode === r.code && iv.status === 'unpaid');
    if (!unpaidInvoice) { showToast('ຫ້ອງນີ້ບໍ່ມີບິນຄ້າງຈ່າຍ — ກະລຸນາສ້າງບິນກ່ອນ ✕'); return; }
    const method = ui.payMethod === 'cash' ? 'ເງິນສົດ' : 'ໂອນ';
    const amount = unpaidInvoice.total;
    const receiver = ui.payReceiver || data.settings.adminName;
    askConfirm('ຢືນຢັນການຊຳລະ', 'ຫ້ອງ ' + r.code + ' · ' + tenantName(r) + '\nຈຳນວນ: ' + fmt(amount) + '\nວິທີ: ' + method + '\nຢືນຢັນບັນທຶກການຈ່າຍບໍ່?', async () => {
      const p = {
        id: Date.now(), roomCode: r.code, tenantName: tenantName(r), amount, method: ui.payMethod,
        receiver, datetime: nowDateTime(), status: 'paid', monthKey: currentMonthKey(),
        invoiceNo: unpaidInvoice.no,
      };
      const { error: payErr } = await supabase.from('payments').insert(paymentToRow(p));
      if (payErr) { showToast('ບັນທຶກການຈ່າຍລົ້ມເຫຼວ ✕'); return; }
      await supabase.from('invoices').update({ status: 'paid' }).eq('room_code', r.code).eq('status', 'unpaid');
      setData(s => ({
        ...s, payments: [p, ...s.payments],
        invoices: s.invoices.map(iv => (iv.roomCode === r.code && iv.status === 'unpaid') ? { ...iv, status: 'paid' } : iv),
      }));
      showToast('ບັນທຶກການຈ່າຍແລ້ວ ✓');
    });
  }, [data.rooms, data.invoices, data.settings.adminName, ui.payRoomCode, ui.payMethod, ui.payReceiver, tenantName, askConfirm, showToast]);

  const updateSettings = useCallback(async (patch) => {
    const { error } = await supabase.from('settings').upsert({ id: 1, ...settingsToRow({ ...data.settings, ...patch }) });
    if (error) { showToast('ບັນທຶກຕັ້ງຄ່າລົ້ມເຫຼວ ✕'); return; }
    setData(s => ({ ...s, settings: { ...s.settings, ...patch } }));
    showToast('ບັນທຶກຕັ້ງຄ່າແລ້ວ ✓');
  }, [data.settings, showToast]);

  const setDark = useCallback((dark) => {
    setData(s => ({ ...s, dark }));
    try { localStorage.setItem(THEME_KEY, dark ? '1' : '0'); } catch (e) { /* storage unavailable */ }
  }, []);

  const backup = useCallback(() => {
    const payload = JSON.stringify(data, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'backup-' + Date.now() + '.json'; a.click();
    URL.revokeObjectURL(url);
    showToast('ດາວໂຫຼດ Backup ແລ້ວ ✓');
  }, [data, showToast]);

  const restore = useCallback((file) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.buildings) || !Array.isArray(parsed.rooms)) {
          showToast('ໄຟລ໌ Backup ບໍ່ຖືກຕ້ອງ ✕');
          return;
        }
        if (parsed.buildings.length) await supabase.from('buildings').upsert(parsed.buildings);
        if (parsed.rooms.length) await supabase.from('rooms').upsert(parsed.rooms.map(roomToRow));
        if ((parsed.tenants || []).length) await supabase.from('tenants').upsert(parsed.tenants.map(tenantToRow));
        if ((parsed.invoices || []).length) await supabase.from('invoices').upsert(parsed.invoices.map(invoiceToRow));
        if ((parsed.payments || []).length) await supabase.from('payments').upsert(parsed.payments.map(paymentToRow));
        if (parsed.settings) await supabase.from('settings').update(settingsToRow(parsed.settings)).eq('id', 1);
        const photoRows = Object.entries(parsed.photos || {}).map(([room_code, data_url]) => ({ room_code, data_url }));
        if (photoRows.length) await supabase.from('photos').upsert(photoRows);
        const fresh = await fetchAll();
        setData(s => ({ ...fresh, dark: s.dark }));
        showToast('ກູ້ຄືນຂໍ້ມູນສຳເລັດ ✓');
      } catch (e) {
        showToast('ອ່ານໄຟລ໌ Backup ບໍ່ສຳເລັດ ✕');
      }
    };
    reader.readAsText(file);
  }, [showToast]);

  const printNow = useCallback((label) => {
    showToast(label);
    const prevTitle = document.title;
    setTimeout(() => {
      document.title = '';
      window.print();
      document.title = prevTitle;
    }, 300);
  }, [showToast]);

  const value = {
    data, ui, setUi, propertyName: PROPERTY_NAME,
    authed, authChecked, loading, login, logout,
    setPage, openDrawer, closeDrawer, setActiveBuilding, toggleAdminMenu, closeAdminMenu,
    tenantName, elecCost, roomTotal, nextCode,
    openModal, closeModal, saveModal, deleteRoomModal, deleteBuilding,
    askConfirm, runConfirm, runExtra, cancelConfirm,
    openBill, createInvoice, deleteInvoice, recordPayment, setPhoto, clearPhoto,
    updateSettings, setDark, backup, restore, printNow, showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
