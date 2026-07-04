import { useMemo } from 'react';
import { useStore } from '../store/StoreContext';

const HDR_COLORS = { A: 'var(--accent)', B: 'var(--gold)', C: '#2E4468', D: '#A97B3C' };

export default function Buildings() {
  const { data, openModal, deleteBuilding, setActiveBuilding, setPage } = useStore();

  const cards = useMemo(() => data.buildings.map(b => {
    const rs = data.rooms.filter(r => r.building === b.id);
    return {
      ...b, total: rs.length,
      occupied: rs.filter(r => r.status !== 'vacant').length,
      vacant: rs.filter(r => r.status === 'vacant').length,
      headerBg: HDR_COLORS[b.id] || 'var(--accent)',
    };
  }), [data.buildings, data.rooms]);

  return (
    <div className="page-wrap fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>ເລືອກຕຶກເພື່ອເບິ່ງຫ້ອງ ຫຼື ຈັດການ</p>
        <button className="btn-primary" onClick={() => openModal('building', { name: '', address: '' })}>＋ ເພີ່ມຕຶກ</button>
      </div>
      <div className="grid-buildings">
        {cards.map(b => (
          <div key={b.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ height: 96, background: b.headerBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 40, fontWeight: 800, color: '#fff' }}>{b.id}</span>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{b.name}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', margin: '3px 0 12px' }}>📍 {b.address}</div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <div style={{ flex: 1, textAlign: 'center', background: '#ECFDF5', borderRadius: 10, padding: '8px 4px' }}>
                  <div style={{ fontWeight: 800, color: '#16A34A', fontSize: 16 }}>{b.vacant}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>ວ່າງ</div>
                </div>
                <div style={{ flex: 1, textAlign: 'center', background: '#FEF2F2', borderRadius: 10, padding: '8px 4px' }}>
                  <div style={{ fontWeight: 800, color: '#DC2626', fontSize: 16 }}>{b.occupied}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>ເຊົ່າ</div>
                </div>
                <div style={{ flex: 1, textAlign: 'center', background: 'var(--line)', borderRadius: 10, padding: '8px 4px' }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{b.total}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>ທັງໝົດ</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-primary-sm" style={{ flex: 1 }} onClick={() => { setActiveBuilding(b.id); setPage('rooms'); }}>ເບິ່ງຫ້ອງ →</button>
                <button className="btn-icon" onClick={() => openModal('building', { id: b.id, name: b.name, address: b.address })}>✏️</button>
                <button className="btn-icon" onClick={() => deleteBuilding(b.id)}>🗑️</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
