import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { createSeed, MONTHS } from '../lib/seed';
import { fmt, nf, nowDate, nowDateTime } from '../lib/format';

const STORAGE_KEY = 'rlm.data.v1';
const PROPERTY_NAME = 'ຫໍພັກ ອິນທະຣາ';

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.buildings) && Array.isArray(parsed.rooms)) return parsed;
    }
  } catch (e) { /* ignore corrupt storage */ }
  return createSeed();
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [data, setData] = useState(loadPersisted);
  const firstOcc = data.rooms.find(r => r.status !== 'vacant');

  const [ui, setUi] = useState(() => ({
    page: 'dashboard',
    activeBuilding: 'A',
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 860 : false,
    drawerOpen: false,
    invRoomCode: firstOcc ? firstOcc.code : '',
    invMeterNew: firstOcc ? firstOcc.meterNew : 0,
    payRoomCode: firstOcc ? firstOcc.code : '',
    payMethod: 'cash',
    payReceiver: data.settings.adminName,
    reportMonth: MONTHS[0].key,
    payFilterMonth: 'all',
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

  // persist data slice
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* storage full/unavailable */ }
  }, [data]);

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

  const askConfirm = useCallback((title, message, onConfirm, danger) => {
    confirmFn.current = onConfirm;
    setUi(s => ({ ...s, confirm: { title, message, danger: !!danger } }));
  }, []);
  const runConfirm = useCallback(() => {
    const fn = confirmFn.current;
    confirmFn.current = null;
    setUi(s => ({ ...s, confirm: null }));
    if (fn) fn();
  }, []);
  const cancelConfirm = useCallback(() => {
    confirmFn.current = null;
    setUi(s => ({ ...s, confirm: null }));
  }, []);

  const openBill = useCallback((info) => {
    const r = data.rooms.find(x => x.code === info.roomCode);
    const set = data.settings;
    const rent = r ? r.rent : 0;
    const meterOld = r ? (r.meterOld || 0) : 0;
    const meterNew = r ? (r.meterNew || 0) : 0;
    const units = Math.max(0, meterNew - meterOld);
    const owner = !!(r && r.elecOwner);
    const elec = owner ? 0 : units * set.elecPrice;
    const total = info.total != null ? info.total : rent + elec;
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
  }, [data.rooms, data.tenants, data.settings]);

  const saveModal = useCallback(() => {
    const { modal, form } = ui;
    if (modal === 'room') {
      setData(s => {
        let rooms = s.rooms.slice();
        let tenants = s.tenants.slice();
        const idx = rooms.findIndex(r => r.id === form.id);
        let tenantId = null;
        const nm = (form.tenant || '').trim();
        if (form.status !== 'vacant' && nm) {
          let t = tenants.find(x => x.roomCode === form.code);
          if (t) {
            t = { ...t, name: nm, phone: form.phone || t.phone, moveIn: form.moveIn || t.moveIn };
            tenants = tenants.map(x => x.roomCode === form.code ? t : x);
          } else {
            t = { id: Date.now(), name: nm, phone: form.phone || '020 ', roomCode: form.code, moveIn: form.moveIn || new Date().toISOString().slice(0, 10) };
            tenants.push(t);
          }
          tenantId = t.id;
        }
        const room = {
          id: form.id || form.code, building: form.building, number: String(form.code).replace(/\D/g, '').slice(-2),
          code: form.code, status: form.status, rent: Number(form.rent) || 0, type: form.type || 'normal',
          elecOwner: !!form.elecOwner, meterOld: form.meterOld || 1200, meterNew: form.meterNew || 1200, tenantId,
        };
        if (idx >= 0) rooms[idx] = room; else rooms.push(room);
        return { ...s, rooms, tenants };
      });
      closeModal();
      showToast('ບັນທຶກຫ້ອງແລ້ວ ✓');
    } else if (modal === 'building') {
      setData(s => {
        let bs = s.buildings.slice();
        const idx = bs.findIndex(b => b.id === form.id);
        if (idx >= 0) bs[idx] = { ...bs[idx], name: form.name, address: form.address };
        else { const id = String.fromCharCode(65 + bs.length); bs.push({ id, name: form.name || ('ຕຶກ ' + id), address: form.address || '' }); }
        return { ...s, buildings: bs };
      });
      closeModal();
      showToast('ບັນທຶກຕຶກແລ້ວ ✓');
    }
  }, [ui, closeModal, showToast]);

  const deleteRoomModal = useCallback(() => {
    const code = ui.form.code;
    askConfirm('ລົບຫ້ອງ ' + code + '?', 'ຂໍ້ມູນຫ້ອງ ' + code + ' ຈະຖືກລົບຖາວອນ. ຢືນຢັນບໍ່?', () => {
      setData(s => ({ ...s, rooms: s.rooms.filter(r => r.code !== code) }));
      closeModal();
      showToast('ລຶບຫ້ອງແລ້ວ');
    }, true);
  }, [ui.form, askConfirm, closeModal, showToast]);

  const deleteBuilding = useCallback((id) => {
    askConfirm('ລົບຕຶກ ' + id + '?', 'ຕຶກ ' + id + ' ພ້ອມທຸກຫ້ອງໃນຕຶກຈະຖືກລົບຖາວອນ. ຢືນຢັນບໍ່?', () => {
      setData(s => ({ ...s, buildings: s.buildings.filter(b => b.id !== id), rooms: s.rooms.filter(r => r.building !== id) }));
      showToast('ລຶບຕຶກແລ້ວ');
    }, true);
  }, [askConfirm, showToast]);

  const createInvoice = useCallback(() => {
    const r = data.rooms.find(x => x.code === ui.invRoomCode);
    if (!r) return;
    const units = Math.max(0, (Number(ui.invMeterNew) || 0) - r.meterOld);
    const elec = r.elecOwner ? 0 : units * data.settings.elecPrice;
    const total = r.rent + elec;
    const no = 'INV-2607-' + r.code;
    setData(s => ({ ...s, invoices: [{ no, roomCode: r.code, total, status: 'unpaid', issueDate: nowDate() }, ...s.invoices] }));
    showToast('ສ້າງບິນ ' + no + ' (ບໍ່ທັນຈ່າຍ) ✓');
  }, [data.rooms, data.settings, ui.invRoomCode, ui.invMeterNew, showToast]);

  const recordPayment = useCallback(() => {
    const r = data.rooms.find(x => x.code === ui.payRoomCode);
    if (!r) return;
    const method = ui.payMethod === 'cash' ? 'ເງິນສົດ' : 'ໂອນ';
    const amount = roomTotal(r);
    askConfirm('ຢືນຢັນການຊຳລະ', 'ຫ້ອງ ' + r.code + ' · ' + tenantName(r) + '\nຈຳນວນ: ' + fmt(amount) + '\nວິທີ: ' + method + '\nຢືນຢັນບັນທຶກການຈ່າຍບໍ່?', () => {
      const p = {
        id: Date.now(), roomCode: r.code, tenantName: tenantName(r), amount, method: ui.payMethod,
        receiver: ui.payReceiver, datetime: nowDateTime(), status: 'paid', monthKey: MONTHS[0].key,
      };
      setData(s => ({
        ...s, payments: [p, ...s.payments],
        invoices: s.invoices.map(iv => (iv.roomCode === r.code && iv.status === 'unpaid') ? { ...iv, status: 'paid' } : iv),
      }));
      showToast('ບັນທຶກການຈ່າຍແລ້ວ ✓');
    });
  }, [data.rooms, ui.payRoomCode, ui.payMethod, ui.payReceiver, roomTotal, tenantName, askConfirm, showToast]);

  const setPhoto = useCallback((roomCode, dataUrl) => {
    setData(s => ({ ...s, photos: { ...s.photos, [roomCode]: dataUrl } }));
  }, []);

  const updateSettings = useCallback((patch) => {
    setData(s => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const setDark = useCallback((dark) => setData(s => ({ ...s, dark })), []);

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
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.buildings) || !Array.isArray(parsed.rooms)) {
          showToast('ໄຟລ໌ Backup ບໍ່ຖືກຕ້ອງ ✕');
          return;
        }
        setData(s => ({
          buildings: parsed.buildings, rooms: parsed.rooms, tenants: parsed.tenants || [],
          invoices: parsed.invoices || [], payments: parsed.payments || [],
          settings: parsed.settings || s.settings, photos: parsed.photos || {}, dark: s.dark,
        }));
        showToast('ກູ້ຄືນຂໍ້ມູນສຳເລັດ ✓');
      } catch (e) {
        showToast('ອ່ານໄຟລ໌ Backup ບໍ່ສຳເລັດ ✕');
      }
    };
    reader.readAsText(file);
  }, [showToast]);

  const printNow = useCallback((label) => {
    showToast(label);
    setTimeout(() => window.print(), 300);
  }, [showToast]);

  const value = {
    data, ui, setUi, propertyName: PROPERTY_NAME,
    setPage, openDrawer, closeDrawer, setActiveBuilding,
    tenantName, elecCost, roomTotal, nextCode,
    openModal, closeModal, saveModal, deleteRoomModal, deleteBuilding,
    askConfirm, runConfirm, cancelConfirm,
    openBill, createInvoice, recordPayment, setPhoto,
    updateSettings, setDark, backup, restore, printNow, showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
