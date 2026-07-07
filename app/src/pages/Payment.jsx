import { useMemo, useState } from 'react';
import { useStore } from '../store/StoreContext';
import { fmt, nowDateTime } from '../lib/format';

const PAY_ICON = { cash: { icon: '💵', bg: '#ECFDF5' }, transfer: { icon: '🏦', bg: 'var(--accent-soft)' } };

export default function Payment() {
  const { data, ui, setUi, tenantName, recordPayment, openBill } = useStore();
  const [filterMonth, setFilterMonth] = useState('all');
  const [search, setSearch] = useState('');

  const occ = data.rooms.filter(r => r.status !== 'vacant');
  const occupiedOptions = occ.map(r => ({ value: r.code, label: r.code + ' · ' + tenantName(r) }));
  const payRoom = data.rooms.find(r => r.code === ui.payRoomCode) || occ[0];
  const payRoomUnpaidInvoice = payRoom ? data.invoices.find(iv => iv.roomCode === payRoom.code && iv.status === 'unpaid') : null;
  const unpaidInvoices = data.invoices.filter(iv => iv.status === 'unpaid');

  const decoratePay = (p) => ({
    ...p, amountF: fmt(p.amount), methodIcon: PAY_ICON[p.method].icon, methodBg: PAY_ICON[p.method].bg,
    statusLabel: p.status === 'paid' ? 'ຈ່າຍແລ້ວ' : 'ຄ້າງ', statusColor: p.status === 'paid' ? '#16A34A' : '#D97706',
    statusBg: p.status === 'paid' ? '#ECFDF5' : '#FFFBEB',
  });

  const q = search.trim().toUpperCase();
  const paymentRows = useMemo(() => data.payments
    .filter(p => filterMonth === 'all' || p.monthKey === filterMonth)
    .filter(p => !q || p.roomCode.toUpperCase().includes(q))
    .slice()
    .sort((a, b) => b.id - a.id)
    .map(decoratePay), [data.payments, filterMonth, q]);

  const payMonthOptions = [{ value: 'all', label: 'ທຸກເດືອນ' }, ...Array.from(new Set(data.payments.map(p => p.monthKey))).sort().reverse().map(k => ({ value: k, label: k }))];

  return (
    <div className="page-wrap fade-up" style={{ display: 'grid', gridTemplateColumns: ui.isMobile ? '1fr' : '1fr 1fr', gap: 20 }}>
      <div className="card-loose" style={{ height: 'fit-content' }}>
        <h3 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700 }}>💳 ບັນທຶກການຊຳລະ</h3>
        <label className="lbl">ຄົ້ນຫາ / ພິມເລກຫ້ອງ</label>
        <input className="field" value={ui.payRoomCode} onChange={e => setUi(s => ({ ...s, payRoomCode: e.target.value }))} list="pay-room-list" placeholder="ພິມ ຫຼື ເລືອກ (ເຊັ່ນ A01)" />
        <datalist id="pay-room-list">
          {occupiedOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </datalist>

        {unpaidInvoices.length > 0 && (
          <>
            <label className="lbl" style={{ marginTop: 14 }}>🔴 ບິນຄ້າງຈ່າຍ ({unpaidInvoices.length}) — ກົດເພື່ອເບິ່ງ ແລະ ເລືອກຫ້ອງ</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 180, overflowY: 'auto' }}>
              {unpaidInvoices.map(iv => (
                <div key={iv.no} onClick={() => { setUi(s => ({ ...s, payRoomCode: iv.roomCode })); openBill({ no: iv.no, roomCode: iv.roomCode, total: iv.total, status: iv.status, issueDate: iv.issueDate }); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, border: '1px solid var(--danger-border)', background: 'var(--danger-soft)', borderRadius: 10, cursor: 'pointer' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--danger-ink)', flex: 'none' }}>{iv.roomCode}</span>
                  <span style={{ fontSize: 12, color: 'var(--muted)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{iv.no}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, flex: 'none' }}>{fmt(iv.total)}</span>
                  <span style={{ fontSize: 14, color: '#DC2626', flex: 'none' }}>›</span>
                </div>
              ))}
            </div>
          </>
        )}

        <label className="lbl" style={{ marginTop: 14 }}>ຈຳນວນເງິນ</label>
        {payRoomUnpaidInvoice ? (
          <div style={{ padding: '12px 14px', background: 'var(--accent-soft)', borderRadius: 12, fontWeight: 800, fontSize: 20, color: 'var(--accent)' }}>{fmt(payRoomUnpaidInvoice.total)}</div>
        ) : (
          <div style={{ padding: '12px 14px', background: 'var(--panel)', borderRadius: 12, fontWeight: 600, fontSize: 14, color: 'var(--muted3)' }}>ຫ້ອງນີ້ບໍ່ມີບິນຄ້າງຈ່າຍ — ກະລຸນາສ້າງບິນກ່ອນ</div>
        )}

        <label className="lbl" style={{ marginTop: 14 }}>ວິທີຊຳລະ</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => setUi(s => ({ ...s, payMethod: 'cash' }))}
            style={{ flex: 1, padding: 11, borderRadius: 11, fontWeight: 600, fontSize: 14, cursor: 'pointer', border: ui.payMethod === 'cash' ? '1px solid var(--accent)' : '1px solid var(--border)', background: ui.payMethod === 'cash' ? 'var(--accent-soft)' : 'var(--card)', color: ui.payMethod === 'cash' ? 'var(--accent)' : 'var(--muted)' }}>💵 ເງິນສົດ</button>
          <button className="btn" onClick={() => setUi(s => ({ ...s, payMethod: 'transfer' }))}
            style={{ flex: 1, padding: 11, borderRadius: 11, fontWeight: 600, fontSize: 14, cursor: 'pointer', border: ui.payMethod === 'transfer' ? '1px solid var(--accent)' : '1px solid var(--border)', background: ui.payMethod === 'transfer' ? 'var(--accent-soft)' : 'var(--card)', color: ui.payMethod === 'transfer' ? 'var(--accent)' : 'var(--muted)' }}>🏦 ໂອນ</button>
        </div>

        <label className="lbl" style={{ marginTop: 14 }}>ຜູ້ຮັບເງິນ</label>
        <input className="field" value={ui.payReceiver || data.settings.adminName} onChange={e => setUi(s => ({ ...s, payReceiver: e.target.value }))} />

        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>🕒 {nowDateTime()}</div>
        <button className="btn-primary" disabled={!payRoomUnpaidInvoice} style={{ width: '100%', marginTop: 16, opacity: payRoomUnpaidInvoice ? 1 : .5, cursor: payRoomUnpaidInvoice ? 'pointer' : 'not-allowed' }} onClick={() => recordPayment()}>✓ ບັນທຶກການຈ່າຍ</button>
      </div>

      <div className="card-tight">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
          <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>ປະຫວັດການຊຳລະ ({paymentRows.length})</h4>
          <select className="field" style={{ width: 'auto', padding: '8px 10px', borderRadius: 10, fontSize: 13 }} value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
            {payMonthOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="search-wrap sm">
          <span className="ic">🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ຄົ້ນຫາດ້ວຍເບີຫ້ອງ (ເຊັ່ນ A03)" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {paymentRows.map(p => (
            <div key={p.id} className="list-row clickable" onClick={() => openBill({ no: p.invoiceNo || ('INV-' + p.roomCode), roomCode: p.roomCode, total: p.amount, status: p.status, datetime: p.datetime, receiver: p.receiver, tenantName: p.tenantName })}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: p.methodBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flex: 'none' }}>{p.methodIcon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{p.tenantName} · {p.roomCode}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.datetime} · {p.receiver}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{p.amountF}</div>
                <span className="badge" style={{ background: p.statusBg, color: p.statusColor }}>{p.statusLabel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
