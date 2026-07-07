import { useMemo } from 'react';
import { useStore } from '../store/StoreContext';
import { fmt, currentMonthKey } from '../lib/format';

const PAY_ICON = { cash: { icon: '💵', bg: '#ECFDF5' }, transfer: { icon: '🏦', bg: 'var(--accent-soft)' } };

export default function Dashboard() {
  const { data, setPage } = useStore();

  const stats = useMemo(() => {
    const rooms = data.rooms;
    const vacant = rooms.filter(r => r.status === 'vacant').length;
    const occupied = rooms.filter(r => r.status === 'occupied').length;
    const monthlyIncome = data.payments.filter(p => p.monthKey === currentMonthKey()).reduce((a, p) => a + p.amount, 0);
    const occupancyRate = rooms.length ? Math.round(occupied / rooms.length * 100) : 0;
    return [
      { label: 'ຈຳນວນຕຶກ', value: data.buildings.length, icon: '🏬', iconBg: 'var(--accent-soft)', color: 'var(--ink)', onClick: () => setPage('buildings') },
      { label: 'ຫ້ອງທັງໝົດ', value: rooms.length, icon: '🏠', iconBg: '#EEF2FF', color: 'var(--ink)', onClick: () => setPage('rooms') },
      { label: 'ຫ້ອງວ່າງ', value: vacant, icon: '🟢', iconBg: '#ECFDF5', color: '#16A34A', onClick: () => setPage('rooms') },
      { label: 'ຫ້ອງກຳລັງເຊົ່າ', value: occupied, icon: '🔵', iconBg: '#EFF6FF', color: '#2563EB', onClick: () => setPage('rooms') },
      { label: 'ອັດຕາການເຊົ່າ', value: occupancyRate + '%', icon: '📈', iconBg: 'var(--gold-soft)', color: 'var(--gold)', onClick: () => setPage('rooms') },
      { label: 'ລາຍຮັບເດືອນ (ຮັບແລ້ວ)', value: fmt(monthlyIncome), icon: '💰', iconBg: 'var(--gold-soft)', color: 'var(--gold)', onClick: () => setPage('report') },
    ];
  }, [data.rooms, data.buildings, data.payments, setPage]);

  const recentPayments = data.payments.slice().sort((a, b) => b.id - a.id).slice(0, 5).map(p => ({
    ...p, amountF: fmt(p.amount), methodIcon: PAY_ICON[p.method].icon, methodBg: PAY_ICON[p.method].bg,
    statusLabel: p.status === 'paid' ? 'ຈ່າຍແລ້ວ' : 'ຄ້າງ', statusColor: p.status === 'paid' ? '#16A34A' : '#D97706',
    statusBg: p.status === 'paid' ? '#ECFDF5' : '#FFFBEB',
  }));

  return (
    <div className="page-wrap fade-up">
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>ສະບາຍດີ, {data.settings.adminName} 👋</h1>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>ພາບລວມຫ້ອງແຖວປະຈຳ {'ກໍລະກົດ 2026'}</p>
      </div>

      <div className="grid-stats">
        {stats.map(s => (
          <button key={s.label} className="stat-btn" onClick={s.onClick}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>{s.icon}</div>
              <span style={{ fontSize: 18, color: '#CBD5E1' }}>›</span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>{s.label}</div>
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16, marginTop: 22 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>🧾 ການຊຳລະລ່າສຸດ</h3>
            <button onClick={() => setPage('payment')} style={{ fontSize: 12, color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}>ເບິ່ງທັງໝົດ ›</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recentPayments.map(p => (
              <div key={p.id} className="list-row">
                <div style={{ width: 40, height: 40, borderRadius: 10, background: p.methodBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flex: 'none' }}>{p.methodIcon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{p.tenantName} · {p.roomCode}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.datetime}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{p.amountF}</div>
                  <span className="badge" style={{ background: p.statusBg, color: p.statusColor }}>{p.statusLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
