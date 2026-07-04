import { useMemo, useState } from 'react';
import { useStore } from '../store/StoreContext';

export default function Tenants() {
  const { data, openModal } = useStore();
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const tq = search.trim().toUpperCase();
    return data.tenants.filter(t => !tq || (t.roomCode || '').toUpperCase().includes(tq) || (t.name || '').toUpperCase().includes(tq));
  }, [data.tenants, search]);

  const onView = (t) => {
    const r = data.rooms.find(x => x.code === t.roomCode);
    if (!r) return;
    openModal('room', {
      id: r.id, building: r.building, code: r.code, status: r.status, rent: r.rent,
      type: r.type || 'normal', elecOwner: !!r.elecOwner, meterOld: r.meterOld, meterNew: r.meterNew,
      tenant: t.name, phone: t.phone, moveIn: t.moveIn,
    });
  };

  return (
    <div className="page-wrap fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>ຜູ້ເຊົ່າທັງໝົດ {data.tenants.length} ຄົນ · ພົບ {rows.length}</p>
      </div>
      <div className="search-wrap">
        <span className="ic">🔍</span>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ຄົ້ນຫາເບີຫ້ອງ (A01) ຫຼື ຊື່ຜູ້ເຊົ່າ (ທ້າວ, ນາງ...)" />
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.3fr 1fr 1.2fr', gap: 12, padding: '14px 18px', background: 'var(--panel)', borderBottom: '1px solid var(--border)', fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
          <div>ຊື່ຜູ້ເຊົ່າ</div><div>ເບີໂທ</div><div>ຫ້ອງ</div><div>ວັນເຂົ້າເຊົ່າ</div>
        </div>
        {rows.map(t => (
          <div key={t.id} onClick={() => onView(t)} style={{ display: 'grid', gridTemplateColumns: '2fr 1.3fr 1fr 1.2fr', gap: 12, padding: '14px 18px', borderBottom: '1px solid var(--line)', alignItems: 'center', fontSize: 14, cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, flex: 'none' }}>👤</span>
              <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</span>
            </div>
            <div style={{ color: 'var(--muted2)' }}>{t.phone}</div>
            <div><span style={{ padding: '3px 9px', background: 'var(--accent-soft)', color: 'var(--accent)', borderRadius: 7, fontSize: 12, fontWeight: 600 }}>{t.roomCode}</span></div>
            <div style={{ color: 'var(--muted2)' }}>{t.moveIn}</div>
          </div>
        ))}
        {rows.length === 0 && (
          <div style={{ textAlign: 'center', padding: 28, color: 'var(--muted3)', fontSize: 14 }}>ບໍ່ພົບຜູ້ເຊົ່າທີ່ຄົ້ນຫາ</div>
        )}
      </div>
      <p style={{ margin: '14px 4px 0', color: 'var(--muted3)', fontSize: 12 }}>💡 ເພີ່ມ/ແກ້ໄຂຜູ້ເຊົ່າໄດ້ທີ່ໜ້າ "ຫ້ອງ" → ກົດຫ້ອງ → ແກ້ໄຂ</p>
    </div>
  );
}
