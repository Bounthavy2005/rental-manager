import { useRef } from 'react';
import { useStore } from '../store/StoreContext';

export default function Settings() {
  const { data, updateSettings, setDark, backup, restore } = useStore();
  const fileRef = useRef(null);

  const onRestoreClick = () => fileRef.current && fileRef.current.click();
  const onRestoreFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) restore(file);
    e.target.value = '';
  };

  return (
    <div className="page-wrap narrow fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>🎨 ຮູບແບບໜ້າຈໍ</h3>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn" onClick={() => setDark(false)}
            style={{ flex: 1, padding: 16, borderRadius: 14, cursor: 'pointer', textAlign: 'center', border: !data.dark ? '2px solid var(--accent)' : '1px solid var(--border)', background: !data.dark ? 'var(--accent-soft)' : 'var(--panel)', color: !data.dark ? 'var(--accent)' : 'var(--muted)' }}>
            <div style={{ fontSize: 26, marginBottom: 6 }}>☀️</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>ໂໝດສະຫວ່າງ</div>
          </button>
          <button className="btn" onClick={() => setDark(true)}
            style={{ flex: 1, padding: 16, borderRadius: 14, cursor: 'pointer', textAlign: 'center', border: data.dark ? '2px solid var(--gold)' : '1px solid var(--border)', background: data.dark ? 'rgba(196,146,75,.15)' : 'var(--panel)', color: data.dark ? 'var(--gold)' : 'var(--muted)' }}>
            <div style={{ fontSize: 26, marginBottom: 6 }}>🌙</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>ໂໝດມືດ</div>
          </button>
        </div>
      </div>

      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>💰 ຕັ້ງລາຄາ</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label className="lbl">ລາຄາໄຟ (ຕໍ່ໜ່ວຍ)</label>
            <input className="field" type="number" value={data.settings.elecPrice} onChange={e => updateSettings({ elecPrice: Number(e.target.value) || 0 })} />
          </div>
          <div>
            <label className="lbl">ຄ່າເຊົ່າຕັ້ງຕົ້ນ</label>
            <input className="field" type="number" value={data.settings.defaultRent} onChange={e => updateSettings({ defaultRent: Number(e.target.value) || 0 })} />
          </div>
        </div>
      </div>

      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>👤 ຂໍ້ມູນ Admin</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label className="lbl">ຊື່</label>
            <input className="field" value={data.settings.adminName} onChange={e => updateSettings({ adminName: e.target.value })} />
          </div>
          <div>
            <label className="lbl">ເບີໂທ</label>
            <input className="field" value={data.settings.adminPhone} onChange={e => updateSettings({ adminPhone: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>💾 ຂໍ້ມູນລະບົບ</h3>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={backup}>⬇️ Backup ຂໍ້ມູນ</button>
          <button className="btn-secondary" onClick={onRestoreClick}>⬆️ Restore</button>
          <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={onRestoreFile} />
        </div>
      </div>
    </div>
  );
}
