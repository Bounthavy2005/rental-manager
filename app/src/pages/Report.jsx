import { useMemo, useState } from 'react';
import { useStore } from '../store/StoreContext';
import { fmt } from '../lib/format';
import { MONTHS } from '../lib/seed';

const HDR_COLORS = { A: 'var(--accent)', B: 'var(--gold)', C: '#2E4468', D: '#A97B3C' };
const CHART_LABELS = ['ກ.ພ', 'ມ.ນ', 'ມ.ສ', 'ພ.ພ', 'ມິ.ຖ', 'ກ.ລ'];
const CHART_FACTORS = [0.82, 0.88, 0.9, 0.94, 0.97, 1];

export default function Report() {
  const { data, propertyName, printNow } = useStore();
  const [reportMonth, setReportMonth] = useState(MONTHS[0].key);
  const [reportBuilding, setReportBuilding] = useState('all');

  const rooms = data.rooms;
  const monthlyIncome = data.payments.filter(p => p.monthKey === MONTHS[0].key).reduce((a, p) => a + p.amount, 0);
  const unpaidTotal = data.invoices.filter(iv => iv.status === 'unpaid').reduce((a, iv) => a + iv.total, 0);
  const totalUnits = rooms.reduce((a, r) => a + Math.max(0, (r.meterNew || 0) - (r.meterOld || 0)), 0);

  const maxInc = monthlyIncome || 1;
  const chartMonths = CHART_LABELS.map((l, idx) => {
    const v = Math.round(monthlyIncome * CHART_FACTORS[idx]);
    return { label: l, amountF: (v / 1000000).toFixed(1) + 'M', h: Math.round(v / maxInc * 100) + '%', bar: idx === CHART_LABELS.length - 1 ? 'var(--accent)' : '#BFDBFE' };
  });

  const bMax = Math.max(1, ...data.buildings.map(b => rooms.filter(r => r.building === b.id && r.status !== 'vacant').reduce((a, r) => a + r.rent, 0)));
  const buildingBreakdown = data.buildings.map(b => {
    const inc = rooms.filter(r => r.building === b.id && r.status !== 'vacant').reduce((a, r) => a + r.rent, 0);
    return { name: b.name, incomeF: fmt(inc), w: Math.round(inc / bMax * 100) + '%', bar: HDR_COLORS[b.id] || 'var(--accent)' };
  });

  const repMonthLabel = (MONTHS.find(m => m.key === reportMonth) || MONTHS[0]).label;
  const bldgOf = (code) => (code || '?').charAt(0);
  const monthPaysAll = data.payments.filter(p => p.monthKey === reportMonth);
  const monthPays = useMemo(() => monthPaysAll.filter(p => reportBuilding === 'all' || bldgOf(p.roomCode) === reportBuilding), [monthPaysAll, reportBuilding]);
  const monthReceived = monthPays.reduce((a, p) => a + p.amount, 0);
  const monthCash = monthPays.filter(p => p.method === 'cash').reduce((a, p) => a + p.amount, 0);
  const monthTransfer = monthPays.filter(p => p.method === 'transfer').reduce((a, p) => a + p.amount, 0);

  const monthByBuilding = data.buildings.map(b => {
    const items = monthPaysAll.filter(p => bldgOf(p.roomCode) === b.id);
    return { id: b.id, name: b.name, sumF: fmt(items.reduce((a, p) => a + p.amount, 0)), cnt: items.length };
  });

  const reportBuildingTabs = [{ id: 'all', label: 'ທັງໝົດ' }, ...data.buildings.map(b => ({ id: b.id, label: 'ຕຶກ ' + b.id }))];

  return (
    <div className="page-wrap fade-up">
      <div className="grid-report-stats" style={{ marginBottom: 20 }}>
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>ລາຍຮັບເດືອນນີ້ (ຮັບແລ້ວ)</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#16A34A', marginTop: 8 }}>{fmt(monthlyIncome)}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>ຄ່າຄ້າງຈ່າຍ</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#D97706', marginTop: 8 }}>{fmt(unpaidTotal)}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>ໜ່ວຍໄຟລວມ</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent-text)', marginTop: 8 }}>{totalUnits.toLocaleString('en-US')} ໜ່ວຍ</div>
        </div>
      </div>

      <div className="card-loose" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>🧾 ໃບລາຍງານປະຈຳເດືອນ</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <select className="field" style={{ width: 'auto', padding: '9px 12px', borderRadius: 11, fontSize: 14, fontWeight: 600 }} value={reportMonth} onChange={e => setReportMonth(e.target.value)}>
              {MONTHS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
            <button className="btn-secondary" onClick={() => printNow('ກຳລັງພິມລາຍງານ...')}>🖨️ ພິມ</button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {reportBuildingTabs.map(t => {
            const active = t.id === reportBuilding;
            return (
              <button key={t.id} className="tab-btn small" onClick={() => setReportBuilding(t.id)}
                style={{ borderColor: active ? 'var(--accent)' : 'var(--border)', background: active ? 'var(--accent)' : undefined, color: active ? '#fff' : 'var(--muted2)' }}>
                {t.label}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
          {monthByBuilding.map(b => (
            <div key={b.id} style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{b.name} · {b.cnt} ລາຍການ</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>{b.sumF}</div>
            </div>
          ))}
        </div>
        <div style={{ border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: 14, marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{propertyName}</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>ສະຫຼຸບການເງິນ · {repMonthLabel}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>ຮັບເງິນລວມ</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#16A34A' }}>{fmt(monthReceived)}</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
            <div style={{ background: 'var(--panel)', borderRadius: 10, padding: 12 }}><div style={{ fontSize: 12, color: 'var(--muted)' }}>ຈຳນວນລາຍການ</div><div style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>{monthPays.length}</div></div>
            <div style={{ background: '#ECFDF5', borderRadius: 10, padding: 12 }}><div style={{ fontSize: 12, color: 'var(--muted)' }}>💵 ເງິນສົດ</div><div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: '#16A34A' }}>{fmt(monthCash)}</div></div>
            <div style={{ background: 'var(--accent-soft)', borderRadius: 10, padding: 12 }}><div style={{ fontSize: 12, color: 'var(--muted)' }}>🏦 ໂອນ</div><div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: 'var(--accent)' }}>{fmt(monthTransfer)}</div></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1.6fr 1fr 1fr', gap: 10, padding: '10px 12px', background: 'var(--panel)', borderRadius: 10, fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
            <div>ຫ້ອງ</div><div>ຜູ້ເຊົ່າ</div><div>ວັນທີ</div><div style={{ textAlign: 'right' }}>ຈຳນວນ</div>
          </div>
          {monthPays.map(p => (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '80px 1.6fr 1fr 1fr', gap: 10, padding: '11px 12px', borderBottom: '1px solid var(--line)', alignItems: 'center', fontSize: 14 }}>
              <div style={{ fontWeight: 700 }}>{p.roomCode}</div>
              <div style={{ color: 'var(--ink2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.tenantName}</div>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>{p.datetime}</div>
              <div style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(p.amount)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card-loose" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700 }}>📊 ລາຍຮັບ 6 ເດືອນຫຼ້າສຸດ</h3>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 200, paddingTop: 10 }}>
          {chartMonths.map(m => (
            <div key={m.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted2)' }}>{m.amountF}</div>
              <div style={{ width: '100%', maxWidth: 56, background: m.bar, borderRadius: '8px 8px 0 0', height: m.h, transition: 'height .4s ease' }}></div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{m.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card-loose">
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>ລາຍຮັບຕາມຕຶກ</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {buildingBreakdown.map(b => (
            <div key={b.name}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}><span style={{ fontWeight: 600 }}>{b.name}</span><span style={{ color: 'var(--muted2)' }}>{b.incomeF}</span></div>
              <div style={{ height: 10, background: 'var(--line)', borderRadius: 6, overflow: 'hidden' }}><div style={{ height: '100%', width: b.w, background: b.bar, borderRadius: 6 }}></div></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
