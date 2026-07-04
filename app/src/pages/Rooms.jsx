import { useMemo } from 'react';
import { useStore } from '../store/StoreContext';
import { fmt } from '../lib/format';

const STATUS_MAP = {
  vacant: { label: 'ວ່າງ', dot: '#16A34A', bg: '#ECFDF5', bd: '#A7F3D0' },
  occupied: { label: 'ກຳລັງເຊົ່າ', dot: '#2563EB', bg: 'var(--card)', bd: 'var(--border)' },
};

export default function Rooms() {
  const { data, ui, setActiveBuilding, openModal, nextCode } = useStore();

  const buildingTabs = data.buildings.map(b => ({ id: b.id, label: 'ຕຶກ ' + b.id, active: b.id === ui.activeBuilding }));

  const roomCards = useMemo(() => {
    return data.rooms
      .filter(r => r.building === ui.activeBuilding)
      .sort((a, b) => (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0))
      .map(r => {
        const tenant = data.tenants.find(t => t.id === r.tenantId);
        return { ...r, tenant };
      });
  }, [data.rooms, data.tenants, ui.activeBuilding]);

  const openRoomModal = (r) => {
    const t = data.tenants.find(x => x.id === r.tenantId);
    openModal('room', {
      id: r.id, building: r.building, code: r.code, status: r.status, rent: r.rent,
      type: r.type || 'normal', elecOwner: !!r.elecOwner, meterOld: r.meterOld, meterNew: r.meterNew,
      tenant: t ? t.name : '', phone: t ? t.phone : '020 ', moveIn: t ? t.moveIn : new Date().toISOString().slice(0, 10),
    });
  };

  const onAddRoom = () => {
    openModal('room', {
      building: ui.activeBuilding, code: nextCode(ui.activeBuilding), status: 'vacant',
      rent: data.settings.defaultRent, type: 'normal', elecOwner: false, tenant: '', phone: '020 ',
      moveIn: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="page-wrap fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {buildingTabs.map(t => (
            <button key={t.id} className="tab-btn" onClick={() => setActiveBuilding(t.id)}
              style={{ borderColor: t.active ? 'var(--accent)' : 'var(--border)', background: t.active ? 'var(--accent)' : undefined, color: t.active ? '#fff' : 'var(--muted2)' }}>
              {t.label}
            </button>
          ))}
        </div>
        <button className="btn-primary" onClick={onAddRoom}>＋ ເພີ່ມຫ້ອງ</button>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted2)' }}>
          <span style={{ width: 11, height: 11, borderRadius: 3, background: '#16A34A' }}></span>ວ່າງ
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted2)' }}>
          <span style={{ width: 11, height: 11, borderRadius: 3, background: '#2563EB' }}></span>ກຳລັງເຊົ່າ
        </div>
      </div>

      <div className="grid-rooms">
        {roomCards.map(r => {
          const m = STATUS_MAP[r.status];
          return (
            <button key={r.code} className="room-card" style={{ background: m.bg, borderColor: m.bd }} onClick={() => openRoomModal(r)}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontSize: 18, fontWeight: 800 }}>{r.code}</span>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: m.dot }}></span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: m.dot, marginBottom: 8 }}>{m.label}</div>
              <div style={{ fontSize: 13, color: 'var(--ink2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {r.status === 'vacant' ? '— ວ່າງ —' : (r.tenant ? r.tenant.name : 'ຜູ້ເຊົ່າ')}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{fmt(r.rent)}</div>
              <div style={{ display: 'flex', gap: 5, marginTop: 8, flexWrap: 'wrap' }}>
                {r.type === 'ac' && <span className="badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>❄️ ແອ</span>}
                {r.elecOwner && <span className="badge" style={{ background: 'var(--gold-soft)', color: '#A97B3C' }}>💡 ໄຟຟຣີ</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
