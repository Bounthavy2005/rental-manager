import { useStore } from '../store/StoreContext';

const MODAL_TITLES = { room: (isEdit) => (isEdit ? 'ແກ້ໄຂຫ້ອງ' : 'ເພີ່ມຫ້ອງ'), building: (isEdit) => (isEdit ? 'ແກ້ໄຂຕຶກ' : 'ເພີ່ມຕຶກ') };

export default function Modal() {
  const { ui, setUi, closeModal, saveModal, deleteRoomModal, printNow, recordPayment, deleteInvoice } = useStore();
  if (!ui.modal) return null;

  const form = ui.form;
  const setField = (name) => (e) => setUi(s => ({ ...s, form: { ...s.form, [name]: e.target.value } }));
  const stop = (e) => e.stopPropagation();

  const isRoom = ui.modal === 'room';
  const isBuilding = ui.modal === 'building';
  const isBill = ui.modal === 'bill';
  const showFooter = !!ui.modal && !isBill;
  const title = isBill ? 'ລາຍລະອຽດບິນ' : (isRoom ? MODAL_TITLES.room(!!form.id) : isBuilding ? MODAL_TITLES.building(!!form.id) : '');
  const bill = ui.billDetail || {};

  return (
    <div className="modal-overlay" onClick={closeModal}>
      <div className="modal-box pop" onClick={stop}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>{title}</h3>
          <button className="modal-close" onClick={closeModal}>✕</button>
        </div>

        {isRoom && (
          <>
            <label className="lbl">ເລກຫ້ອງ</label>
            <input className="field" value={form.code || ''} onChange={setField('code')} />
            <label className="lbl" style={{ marginTop: 12 }}>ສະຖານະ</label>
            <select className="field" value={form.status || 'vacant'} onChange={setField('status')}>
              <option value="vacant">🟢 ວ່າງ</option>
              <option value="occupied">🔵 ກຳລັງເຊົ່າ</option>
            </select>
            <label className="lbl" style={{ marginTop: 12 }}>ຄ່າເຊົ່າ (₭)</label>
            <input className="field" type="number" value={form.rent ?? ''} onChange={setField('rent')} onWheel={e => e.target.blur()} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
              <div>
                <label className="lbl">ປະເພດຫ້ອງ</label>
                <select className="field" value={form.type || 'normal'} onChange={setField('type')}>
                  <option value="normal">ຫ້ອງທຳມະດາ</option>
                  <option value="ac">❄️ ຫ້ອງແອ</option>
                </select>
              </div>
              <div>
                <label className="lbl">ຄ່າໄຟ ຜູ້ຈ່າຍ</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn" onClick={() => setUi(s => ({ ...s, form: { ...s.form, elecOwner: false } }))}
                    style={{ flex: 1, padding: 11, borderRadius: 11, fontWeight: 600, fontSize: 13, cursor: 'pointer', border: !form.elecOwner ? '2px solid var(--accent)' : '1px solid var(--border)', background: !form.elecOwner ? 'var(--accent-soft)' : 'var(--card)', color: !form.elecOwner ? 'var(--accent)' : 'var(--muted)' }}>ຜູ້ເຊົ່າ</button>
                  <button className="btn" onClick={() => setUi(s => ({ ...s, form: { ...s.form, elecOwner: true } }))}
                    style={{ flex: 1, padding: 11, borderRadius: 11, fontWeight: 600, fontSize: 13, cursor: 'pointer', border: form.elecOwner ? '2px solid var(--gold)' : '1px solid var(--border)', background: form.elecOwner ? 'var(--gold-soft)' : 'var(--card)', color: form.elecOwner ? 'var(--gold)' : 'var(--muted)' }}>ເຈົ້າຂອງ</button>
                </div>
              </div>
            </div>
            {!form.elecOwner && (
              <>
                <label className="lbl" style={{ marginTop: 12 }}>ເລກໄຟເລີ່ມຕົ້ນ (ໜ່ວຍ)</label>
                <input className="field" type="number" value={form.meterOld ?? 0}
                  onChange={e => setUi(s => ({ ...s, form: { ...s.form, meterOld: e.target.value, meterNew: e.target.value } }))}
                  onWheel={e => e.target.blur()} />
              </>
            )}
            <div style={{ borderTop: '1px dashed var(--border)', marginTop: 16, paddingTop: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-text)', marginBottom: 12 }}>👤 ຂໍ້ມູນຜູ້ເຊົ່າ (ຖ້າມີ)</div>
              <label className="lbl">ຊື່ຜູ້ເຊົ່າ</label>
              <input className="field" value={form.tenant || ''} onChange={setField('tenant')} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                <div>
                  <label className="lbl">ເບີໂທ</label>
                  <input className="field" value={form.phone || ''} onChange={setField('phone')} />
                </div>
                <div>
                  <label className="lbl">ວັນທີເຂົ້າພັກ</label>
                  <input className="field" type="date" value={form.moveIn || ''} onChange={setField('moveIn')} />
                </div>
              </div>
            </div>
            {!!form.id && (
              <button className="btn-danger-outline" onClick={deleteRoomModal}>🗑️ ລົບຫ້ອງນີ້</button>
            )}
          </>
        )}

        {isBuilding && (
          <>
            <label className="lbl">ຊື່ຕຶກ</label>
            <input className="field" value={form.name || ''} onChange={setField('name')} />
            <label className="lbl" style={{ marginTop: 12 }}>ທີ່ຢູ່</label>
            <input className="field" value={form.address || ''} onChange={setField('address')} />
          </>
        )}

        {isBill && (
          <>
            <div className="bill-print" style={{ border: '1px solid var(--border)', borderRadius: 14, padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{bill.propertyName}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>ໃບບິນ · {bill.no}</div>
                </div>
                <span className="badge" style={{ background: bill.statusBg, color: bill.statusColor, height: 'fit-content' }}>{bill.statusLabel}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}><span style={{ color: 'var(--muted)' }}>ຫ້ອງ</span><span style={{ fontWeight: 700 }}>{bill.roomCode}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}><span style={{ color: 'var(--muted)' }}>ຜູ້ເຊົ່າ</span><span style={{ fontWeight: 600 }}>{bill.tenantName}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}><span style={{ color: 'var(--muted)' }}>ເບີໂທ</span><span style={{ fontWeight: 600 }}>{bill.phone}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 12 }}><span style={{ color: 'var(--muted)' }}>ວັນທີອອກບິນ</span><span style={{ fontWeight: 600 }}>📅 {bill.issueDate}</span></div>
              <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}><span style={{ color: 'var(--muted)' }}>ຄ່າເຊົ່າຫ້ອງ</span><span style={{ fontWeight: 600 }}>{bill.rentF}</span></div>
                {!bill.elecOwner && (
                  <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10, padding: '10px 12px', marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}><span style={{ color: '#92400E' }}>⚡ ເລກໄຟເດືອນກ່ອນ</span><span style={{ fontWeight: 600 }}>{bill.meterOldText}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}><span style={{ color: '#92400E' }}>⚡ ເລກໄຟເດືອນນີ້</span><span style={{ fontWeight: 600 }}>{bill.meterNewText}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, borderTop: '1px dashed #FDE68A', paddingTop: 5 }}><span style={{ color: '#92400E' }}>ໃຊ້ໄປ ({bill.unitPriceText})</span><span style={{ fontWeight: 700, color: '#B45309' }}>{bill.unitsText}</span></div>
                  </div>
                )}
                {bill.elecOwner && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--gold-soft)', border: '1px solid #E9D6B3', borderRadius: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: 18 }}>💡</span>
                    <div style={{ fontSize: 13, color: '#A97B3C', fontWeight: 600 }}>ເຈົ້າຂອງຈ່າຍຄ່າໄຟ — ບໍ່ຄິດຄ່າໄຟໃສ່ຜູ້ເຊົ່າ</div>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 12 }}><span style={{ color: 'var(--muted)' }}>ຄ່າໄຟລວມ</span><span style={{ fontWeight: 600 }}>{bill.elecF}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent-soft)', padding: '12px 14px', borderRadius: 12 }}><span style={{ fontWeight: 700, color: 'var(--accent)' }}>ລວມທັງໝົດ</span><span style={{ fontWeight: 800, fontSize: 20, color: 'var(--accent)' }}>{bill.totalF}</span></div>
              </div>
              {bill.paid && (
                <div style={{ borderTop: '1px dashed var(--border)', marginTop: 12, paddingTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}><span style={{ color: 'var(--muted)' }}>🕒 ຈ່າຍວັນທີ</span><span style={{ fontWeight: 600 }}>{bill.payDatetime}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><span style={{ color: 'var(--muted)' }}>👤 ຜູ້ຮັບເງິນ</span><span style={{ fontWeight: 600 }}>{bill.payReceiver}</span></div>
                </div>
              )}
            </div>
            {!bill.paid && ui.page === 'payment' && (
              <div className="no-print" style={{ marginTop: 18 }}>
                <button className="btn-primary" style={{ width: '100%' }} onClick={() => { closeModal(); recordPayment(bill.roomCode); }}>✓ ຢືນຢັນການຈ່າຍ</button>
              </div>
            )}
            <div className="no-print" style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              <a href={bill.waLink} target="_blank" rel="noreferrer" className="btn-whatsapp" style={{ flex: 1 }}>💬 ສົ່ງ WhatsApp</a>
              <button className="btn-secondary" onClick={() => printNow('ກຳລັງພິມບິນ...')}>🖨️ ພິມ</button>
            </div>
            {!bill.paid && ui.page === 'invoice' && (
              <button className="btn-danger-outline no-print" onClick={() => deleteInvoice(bill.no)}>🗑️ ລົບບິນນີ້</button>
            )}
          </>
        )}

        {showFooter && (
          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={closeModal}>ຍົກເລີກ</button>
            <button className="btn-primary" style={{ flex: 1 }} onClick={saveModal}>ບັນທຶກ</button>
          </div>
        )}
      </div>
    </div>
  );
}
