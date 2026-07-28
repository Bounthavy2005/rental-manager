import { useMemo, useRef } from 'react';
import { useStore } from '../store/StoreContext';
import { fmt } from '../lib/format';

export default function Invoice() {
  const { data, ui, setUi, propertyName, createInvoice, printNow, openBill, setPhoto } = useStore();
  const fileInputRef = useRef(null);

  const occ = data.rooms.filter(r => r.status !== 'vacant');
  const tenantName = (room) => {
    if (!room || room.status === 'vacant') return '— ວ່າງ —';
    const t = data.tenants.find(x => x.id === room.tenantId);
    return t ? t.name : 'ຜູ້ເຊົ່າ';
  };
  const occupiedOptions = occ.map(r => ({ value: r.code, label: r.code + ' · ' + tenantName(r) }));

  const invRoom = data.rooms.find(r => r.code === ui.invRoomCode) || occ[0] || data.rooms[0];

  const invCalc = useMemo(() => {
    if (!invRoom) return null;
    const units = Math.max(0, (Number(ui.invMeterNew) || 0) - invRoom.meterOld);
    const owner = !!invRoom.elecOwner;
    const elec = owner ? 0 : units * data.settings.elecPrice;
    const total = invRoom.rent + elec;
    return {
      no: 'INV-' + invRoom.code + '-PREVIEW', tenantName: tenantName(invRoom), rentF: fmt(invRoom.rent),
      elecF: owner ? 'ເຈົ້າຂອງຈ່າຍ' : fmt(elec),
      elecLineLabel: owner ? 'ຄ່າໄຟ (ເຈົ້າຂອງຈ່າຍ)' : ('ໜ່ວຍໄຟ (' + units + ' ໜ່ວຍ × ' + fmt(data.settings.elecPrice) + ')'),
      totalF: fmt(total), meterOld: invRoom.meterOld, elecOwner: owner, elecTenant: !owner,
      typeLabel: invRoom.type === 'ac' ? '❄️ ຫ້ອງແອ' : 'ຫ້ອງທຳມະດາ',
    };
  }, [invRoom, ui.invMeterNew, data.settings.elecPrice]);

  const unpaidInvoices = data.invoices.filter(iv => iv.status === 'unpaid');

  const onPrintPreview = () => {
    if (!invRoom || !invCalc) return;
    openBill({ no: invCalc.no, roomCode: invRoom.code, meterNew: ui.invMeterNew });
    printNow('ກຳລັງພິມບິນ...');
  };

  const onInvRoom = (e) => {
    const code = e.target.value;
    const r = data.rooms.find(x => x.code === code);
    setUi(s => ({ ...s, invRoomCode: code, invMeterNew: r ? r.meterNew : 0 }));
  };
  const onInvMeter = (e) => setUi(s => ({ ...s, invMeterNew: e.target.value }));

  const photoSrc = invRoom ? data.photos[invRoom.code] : null;
  const onPickPhoto = () => fileInputRef.current && fileInputRef.current.click();
  const onFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !invRoom) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(invRoom.code, reader.result);
    reader.readAsDataURL(file);
  };
  const onDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file || !invRoom) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(invRoom.code, reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="page-wrap fade-up" style={{ display: 'grid', gridTemplateColumns: ui.isMobile ? '1fr' : '1fr 1fr', gap: 20 }}>
      <div className="card-loose">
        <h3 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700 }}>🧾 ສ້າງບິນຄ່າເຊົ່າ</h3>
        <label className="lbl">ເລືອກ ຫຼື ພິມເລກຫ້ອງ</label>
        <input className="field" value={ui.invRoomCode} onChange={onInvRoom} list="room-list" placeholder="ພິມ ຫຼື ເລືອກ (ເຊັ່ນ A01)" />
        <datalist id="room-list">
          {occupiedOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </datalist>

        <label className="lbl" style={{ marginTop: 14 }}>ວັນທີອອກບິນ</label>
        <input className="field" type="date" value={ui.invIssueDate} onChange={e => setUi(s => ({ ...s, invIssueDate: e.target.value }))} />

        {invCalc && invCalc.elecTenant && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 14 }}>
              <div>
                <label className="lbl">ເລກໄຟເກົ່າ</label>
                <input className="field-disabled" type="number" value={invCalc.meterOld} disabled />
              </div>
              <div>
                <label className="lbl">ເລກໄຟໃໝ່</label>
                <input className="field" type="number" value={ui.invMeterNew} onChange={onInvMeter} onWheel={e => e.target.blur()} />
              </div>
            </div>
            <label className="lbl" style={{ marginTop: 14 }}>📷 ຮູບມິດເຕີ (ຫຼັກຖານເລກໄຟ)</label>
            <div
              onClick={onPickPhoto}
              onDrop={onDrop}
              onDragOver={e => e.preventDefault()}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: 180, border: '1px dashed #CBD5E1', borderRadius: 12, overflow: 'hidden', background: 'var(--panel)', cursor: 'pointer', textAlign: 'center', color: 'var(--muted3)', fontSize: 13 }}
            >
              {photoSrc ? (
                <img src={photoSrc} alt="ຮູບມິດເຕີ" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : 'ລາກຮູບມິດເຕີ ຫຼື ກົດເພື່ອເລືອກ'}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileChange} />
          </>
        )}

        {invCalc && invCalc.elecOwner && (
          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: '#FBF3E6', border: '1px solid #E9D6B3', borderRadius: 12 }}>
            <span style={{ fontSize: 20 }}>💡</span>
            <div style={{ fontSize: 13, color: '#A97B3C', fontWeight: 600 }}>ຫ້ອງນີ້ເຈົ້າຂອງຈ່າຍຄ່າໄຟ — ບໍ່ຄິດຄ່າໄຟໃສ່ຜູ້ເຊົ່າ</div>
          </div>
        )}

        {invCalc && (
          <div style={{ marginTop: 20, borderTop: '1px dashed var(--border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><span style={{ color: 'var(--muted)' }}>ຄ່າເຊົ່າຫ້ອງ {invCalc.typeLabel}</span><span style={{ fontWeight: 600 }}>{invCalc.rentF}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><span style={{ color: 'var(--muted)' }}>{invCalc.elecLineLabel}</span><span style={{ fontWeight: 600 }}>{invCalc.elecF}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent-soft)', padding: '12px 14px', borderRadius: 12, marginTop: 4 }}>
              <span style={{ fontWeight: 700, color: 'var(--accent)' }}>ລວມທັງໝົດ</span><span style={{ fontWeight: 800, fontSize: 20, color: 'var(--accent)' }}>{invCalc.totalF}</span>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button className="btn-primary" style={{ flex: 1 }} onClick={createInvoice}>✓ ສ້າງບິນ</button>
          <button className="btn-secondary" onClick={onPrintPreview}>🖨️ ພິມ</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card-loose">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: 14, marginBottom: 14 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{propertyName}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>ໃບບິນຄ່າເຊົ່າ · ກໍລະກົດ 2026</div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--muted)' }}>
              <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{invCalc ? invCalc.no : ''}</div>
              <div>ຫ້ອງ {ui.invRoomCode}</div>
            </div>
          </div>
          <div style={{ fontSize: 14, marginBottom: 4 }}><span style={{ color: 'var(--muted)' }}>ຜູ້ເຊົ່າ:</span> <b>{invCalc ? invCalc.tenantName : ''}</b></div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-text)', marginTop: 10 }}>{invCalc ? invCalc.totalF : fmt(0)}</div>
        </div>
        <div className="card-tight">
          <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700 }}>🔴 ບິນທີ່ຍັງບໍ່ທັນຈ່າຍ ({unpaidInvoices.length})</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {unpaidInvoices.map(iv => (
              <div key={iv.no} onClick={() => openBill({ no: iv.no, roomCode: iv.roomCode, total: iv.total, status: iv.status, issueDate: iv.issueDate })}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, border: '1px solid var(--danger-border)', background: 'var(--danger-soft)', borderRadius: 10, cursor: 'pointer' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--danger-ink)', flex: 'none' }}>{iv.roomCode}</span>
                <span style={{ fontSize: 12, color: 'var(--muted)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{iv.no}</span>
                <span style={{ fontSize: 13, fontWeight: 700, flex: 'none' }}>{fmt(iv.total)}</span>
                <span style={{ fontSize: 14, color: '#DC2626', flex: 'none' }}>›</span>
              </div>
            ))}
          </div>
          {unpaidInvoices.length === 0 && (
            <div style={{ textAlign: 'center', padding: '20px 10px', color: 'var(--muted3)', fontSize: 13 }}>✓ ບໍ່ມີບິນຄ້າງຈ່າຍ</div>
          )}
        </div>
      </div>
    </div>
  );
}
