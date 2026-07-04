import { useStore } from '../store/StoreContext';

export default function ConfirmDialog() {
  const { ui, runConfirm, cancelConfirm } = useStore();
  if (!ui.confirm) return null;
  const { title, message, danger } = ui.confirm;

  return (
    <div className="modal-overlay" style={{ zIndex: 90 }} onClick={cancelConfirm}>
      <div className="confirm-box pop" onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>⚠️</div>
        <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 800 }}>{title}</h3>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--muted)', lineHeight: 1.5, whiteSpace: 'pre-line' }}>{message}</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-secondary" style={{ flex: 1 }} onClick={cancelConfirm}>ຍົກເລີກ</button>
          <button className={danger ? 'btn-danger-solid' : 'btn-primary'} style={{ flex: 1 }} onClick={runConfirm}>{danger ? 'ລົບ' : 'ຢືນຢັນ'}</button>
        </div>
      </div>
    </div>
  );
}
