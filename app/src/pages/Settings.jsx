import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/StoreContext';
import { supabase } from '../lib/supabaseClient';

export default function Settings() {
  const { data, updateSettings, setDark, backup, restore, showToast } = useStore();
  const fileRef = useRef(null);
  const [authEmail, setAuthEmail] = useState('');
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [form, setForm] = useState(() => ({
    elecPrice: data.settings.elecPrice, defaultRent: data.settings.defaultRent,
    adminName: data.settings.adminName, adminPhone: data.settings.adminPhone,
  }));
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthEmail(data.user ? data.user.email : ''));
  }, []);

  const setField = (key) => (e) => setForm(s => ({ ...s, [key]: e.target.value }));

  const onSaveSettings = async () => {
    setSavingSettings(true);
    await updateSettings({
      elecPrice: Number(form.elecPrice) || 0, defaultRent: Number(form.defaultRent) || 0,
      adminName: form.adminName, adminPhone: form.adminPhone,
    });
    setSavingSettings(false);
  };

  const onRestoreClick = () => fileRef.current && fileRef.current.click();
  const onRestoreFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) restore(file);
    e.target.value = '';
  };

  const onChangePassword = async () => {
    if (pw1.length < 6) { showToast('ລະຫັດຜ່ານຕ້ອງ 6 ໂຕຂຶ້ນໄປ'); return; }
    if (pw1 !== pw2) { showToast('ລະຫັດຜ່ານທັງສອງບໍ່ກົງກັນ'); return; }
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw1 });
    setPwBusy(false);
    if (error) showToast('ປ່ຽນລະຫັດຜ່ານລົ້ມເຫຼວ ✕');
    else { showToast('ປ່ຽນລະຫັດຜ່ານສຳເລັດ ✓'); setPw1(''); setPw2(''); }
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
            <input className="field" type="number" value={form.elecPrice} onChange={setField('elecPrice')} onWheel={e => e.target.blur()} />
          </div>
          <div>
            <label className="lbl">ຄ່າເຊົ່າຕັ້ງຕົ້ນ</label>
            <input className="field" type="number" value={form.defaultRent} onChange={setField('defaultRent')} onWheel={e => e.target.blur()} />
          </div>
        </div>
      </div>

      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>👤 ຂໍ້ມູນ Admin</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label className="lbl">ຊື່</label>
            <input className="field" value={form.adminName} onChange={setField('adminName')} />
          </div>
          <div>
            <label className="lbl">ເບີໂທ</label>
            <input className="field" value={form.adminPhone} onChange={setField('adminPhone')} />
          </div>
        </div>
        <button className="btn-primary" style={{ marginTop: 16 }} onClick={onSaveSettings} disabled={savingSettings}>
          {savingSettings ? 'ກຳລັງບັນທຶກ...' : '💾 ບັນທຶກ'}
        </button>
      </div>

      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>🔑 ບັນຊີເຂົ້າສູ່ລະບົບ</h3>
        <label className="lbl">ອີເມວ Login ປັດຈຸບັນ</label>
        <input className="field-disabled" value={authEmail} disabled />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
          <div>
            <label className="lbl">ລະຫັດຜ່ານໃໝ່</label>
            <input className="field" type="password" value={pw1} onChange={e => setPw1(e.target.value)} placeholder="ຢ່າງໜ້ອຍ 6 ໂຕ" />
          </div>
          <div>
            <label className="lbl">ຢືນຢັນລະຫັດຜ່ານໃໝ່</label>
            <input className="field" type="password" value={pw2} onChange={e => setPw2(e.target.value)} />
          </div>
        </div>
        <button className="btn-secondary" style={{ marginTop: 14 }} onClick={onChangePassword} disabled={pwBusy}>
          {pwBusy ? 'ກຳລັງບັນທຶກ...' : '🔒 ປ່ຽນລະຫັດຜ່ານ'}
        </button>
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
