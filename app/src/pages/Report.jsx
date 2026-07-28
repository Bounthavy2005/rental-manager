import { useMemo, useState } from 'react';
import { useStore } from '../store/StoreContext';
import { fmt, pad2, todayISO, isoToDMY, currentMonthKey, parseDMYDateTime } from '../lib/format';

const HDR_COLORS = { A: 'var(--accent)', B: 'var(--gold)', C: '#2E4468', D: '#A97B3C' };
const CHART_LABELS = ['ກ.ພ', 'ມ.ນ', 'ມ.ສ', 'ພ.ພ', 'ມິ.ຖ', 'ກ.ລ'];
const CHART_FACTORS = [0.82, 0.88, 0.9, 0.94, 0.97, 1];

const firstOfMonthISO = () => {
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-01';
};

export default function Report() {
  const { data, propertyName, printNow, tenantName } = useStore();
  const [fromDate, setFromDate] = useState(firstOfMonthISO);
  const [toDate, setToDate] = useState(todayISO);
  const [reportBuilding, setReportBuilding] = useState('all');

  const rooms = data.rooms;
  const monthlyIncome = data.payments.filter(p => p.monthKey === currentMonthKey()).reduce((a, p) => a + p.amount, 0);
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

  const repMonthLabel = isoToDMY(fromDate) + ' — ' + isoToDMY(toDate);
  const bldgOf = (code) => (code || '?').charAt(0);
  const monthPaysAll = useMemo(() => {
    const fromDT = fromDate ? new Date(fromDate + 'T00:00:00') : null;
    const toDT = toDate ? new Date(toDate + 'T23:59:59') : null;
    return data.payments.filter(p => {
      const dt = parseDMYDateTime(p.datetime);
      if (!dt) return false;
      if (fromDT && dt < fromDT) return false;
      if (toDT && dt > toDT) return false;
      return true;
    });
  }, [data.payments, fromDate, toDate]);
  const monthPays = useMemo(() => monthPaysAll.filter(p => reportBuilding === 'all' || bldgOf(p.roomCode) === reportBuilding), [monthPaysAll, reportBuilding]);
  const monthReceived = monthPays.reduce((a, p) => a + p.amount, 0);
  const monthCash = monthPays.filter(p => p.method === 'cash').reduce((a, p) => a + p.amount, 0);
  const monthTransfer = monthPays.filter(p => p.method === 'transfer').reduce((a, p) => a + p.amount, 0);

  const monthByBuilding = data.buildings.map(b => {
    const items = monthPaysAll.filter(p => bldgOf(p.roomCode) === b.id);
    return { id: b.id, name: b.name, sumF: fmt(items.reduce((a, p) => a + p.amount, 0)), cnt: items.length };
  });

  const reportBuildingTabs = [{ id: 'all', label: 'ທັງໝົດ' }, ...data.buildings.map(b => ({ id: b.id, label: 'ຕຶກ ' + b.id }))];

  const invoicesInRangeAll = useMemo(() => {
    const fromDT = fromDate ? new Date(fromDate + 'T00:00:00') : null;
    const toDT = toDate ? new Date(toDate + 'T23:59:59') : null;
    return data.invoices.filter(iv => {
      const dt = parseDMYDateTime(iv.issueDate);
      if (!dt) return false;
      if (fromDT && dt < fromDT) return false;
      if (toDT && dt > toDT) return false;
      return true;
    });
  }, [data.invoices, fromDate, toDate]);
  const invoicesInRange = useMemo(() => invoicesInRangeAll.filter(iv => reportBuilding === 'all' || bldgOf(iv.roomCode) === reportBuilding), [invoicesInRangeAll, reportBuilding]);

  const elecByBuilding = data.buildings.map(b => {
    const items = invoicesInRangeAll.filter(iv => bldgOf(iv.roomCode) === b.id);
    return { id: b.id, name: b.name, sumF: fmt(items.reduce((a, iv) => a + iv.elec, 0)), cnt: items.length };
  });

  const roomsElecReport = useMemo(() => {
    const groups = data.buildings
      .filter(b => reportBuilding === 'all' || b.id === reportBuilding)
      .map(b => {
        const buildingRooms = rooms.filter(r => r.building === b.id).slice().sort((x, y) => x.code.localeCompare(y.code));
        const items = buildingRooms.map(r => {
          const roomInvoices = invoicesInRangeAll.filter(iv => iv.roomCode === r.code);
          const units = roomInvoices.reduce((a, iv) => a + Math.max(0, (iv.meterNew || 0) - (iv.meterOld || 0)), 0);
          const amount = roomInvoices.reduce((a, iv) => a + iv.elec, 0);
          return { code: r.code, tenant: tenantName(r), owner: r.elecOwner, units, amount };
        });
        const subtotal = items.reduce((a, it) => a + it.amount, 0);
        const subUnits = items.reduce((a, it) => a + it.units, 0);
        return { id: b.id, name: b.name, items, subtotal, subUnits };
      });
    const grandTotal = groups.reduce((a, g) => a + g.subtotal, 0);
    const grandUnits = groups.reduce((a, g) => a + g.subUnits, 0);
    return { groups, grandTotal, grandUnits };
  }, [data.buildings, rooms, invoicesInRangeAll, reportBuilding, tenantName]);

  const exportElecExcel = () => {
    const header = ['ຕຶກ', 'ຫ້ອງ', 'ຜູ້ເຊົ່າ', 'ໜ່ວຍໄຟ', 'ຄ່າໄຟ (KIP)'];
    const rows = [];
    roomsElecReport.groups.forEach(g => {
      g.items.forEach(it => rows.push([g.id, it.code, it.tenant, it.units, it.owner ? 0 : it.amount]));
      rows.push(['', 'ລວມຕຶກ ' + g.id, '', g.subUnits, g.subtotal]);
    });
    rows.push(['', 'ລວມທັງໝົດ', '', roomsElecReport.grandUnits, roomsElecReport.grandTotal]);
    const csv = [header, ...rows].map(row => row.map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ລາຍງານຄ່າໄຟ-' + fromDate + '_' + toDate + '.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const roomsByBuildingReport = useMemo(() => {
    const groups = data.buildings
      .filter(b => reportBuilding === 'all' || b.id === reportBuilding)
      .map(b => {
        const buildingRooms = rooms.filter(r => r.building === b.id).slice().sort((x, y) => x.code.localeCompare(y.code));
        const items = buildingRooms.map(r => ({
          code: r.code, tenant: tenantName(r),
          amount: monthPaysAll.filter(p => p.roomCode === r.code).reduce((a, p) => a + p.amount, 0),
        }));
        const subtotal = items.reduce((a, it) => a + it.amount, 0);
        return { id: b.id, name: b.name, items, subtotal };
      });
    const grandTotal = groups.reduce((a, g) => a + g.subtotal, 0);
    return { groups, grandTotal };
  }, [data.buildings, rooms, monthPaysAll, reportBuilding, tenantName]);

  const exportExcel = () => {
    const header = ['ຕຶກ', 'ຫ້ອງ', 'ຜູ້ເຊົ່າ', 'ຈຳນວນ (KIP)'];
    const rows = [];
    roomsByBuildingReport.groups.forEach(g => {
      g.items.forEach(it => rows.push([g.id, it.code, it.tenant, it.amount]));
      rows.push(['', 'ລວມຕຶກ ' + g.id, '', g.subtotal]);
    });
    rows.push(['', 'ລວມທັງໝົດ', '', roomsByBuildingReport.grandTotal]);
    const csv = [header, ...rows].map(row => row.map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ລາຍງານ-' + fromDate + '_' + toDate + '.csv'; a.click();
    URL.revokeObjectURL(url);
  };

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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>🧾 ໃບລາຍງານ</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn-secondary" onClick={exportExcel}>📊 Excel</button>
            <button className="btn-secondary" onClick={() => printNow('ກຳລັງພິມລາຍງານ...')}>🖨️ PDF / ພິມ</button>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <div>
            <label className="lbl" style={{ marginBottom: 4 }}>ຈາກວັນທີ</label>
            <input className="field" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ width: 'auto' }} />
          </div>
          <div>
            <label className="lbl" style={{ marginBottom: 4 }}>ຫາວັນທີ</label>
            <input className="field" type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ width: 'auto' }} />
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
        <div className="bill-print" style={{ border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1.6fr 1fr', gap: 10, padding: '10px 12px', background: 'var(--panel)', borderRadius: 10, fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
            <div>ຫ້ອງ</div><div>ຜູ້ເຊົ່າ</div><div style={{ textAlign: 'right' }}>ຈຳນວນ</div>
          </div>
          {roomsByBuildingReport.groups.map(g => (
            <div key={g.id}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--accent-text)', padding: '10px 12px 4px' }}>ຕຶກ {g.id}</div>
              {g.items.map(it => (
                <div key={it.code} style={{ display: 'grid', gridTemplateColumns: '80px 1.6fr 1fr', gap: 10, padding: '9px 12px', borderBottom: '1px solid var(--line)', alignItems: 'center', fontSize: 14 }}>
                  <div style={{ fontWeight: 700 }}>{it.code}</div>
                  <div style={{ color: 'var(--ink2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.tenant}</div>
                  <div style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(it.amount)}</div>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent-soft)', padding: '10px 12px', borderRadius: 8, marginTop: 6, marginBottom: 12 }}>
                <span style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 13 }}>ລວມຕຶກ {g.id}</span>
                <span style={{ fontWeight: 800, color: 'var(--accent)' }}>{fmt(g.subtotal)}</span>
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent)', color: '#fff', padding: '14px 16px', borderRadius: 10, marginTop: 4 }}>
            <span style={{ fontWeight: 800, fontSize: 15 }}>ລວມທັງໝົດ (ທຸກຕຶກ)</span>
            <span style={{ fontWeight: 800, fontSize: 20 }}>{fmt(roomsByBuildingReport.grandTotal)}</span>
          </div>
        </div>
      </div>

      <div className="card-loose" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>⚡ ລາຍງານຄ່າໄຟ</h3>
          <button className="btn-secondary" onClick={exportElecExcel}>📊 Excel</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
          {elecByBuilding.map(b => (
            <div key={b.id} style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{b.name} · {b.cnt} ບິນ</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>{b.sumF}</div>
            </div>
          ))}
        </div>
        <div className="bill-print" style={{ border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: 14, marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{propertyName}</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>ສະຫຼຸບຄ່າໄຟ · {repMonthLabel}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>ຄ່າໄຟລວມ</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-text)' }}>{fmt(roomsElecReport.grandTotal)}</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 16 }}>
            <div style={{ background: 'var(--panel)', borderRadius: 10, padding: 12 }}><div style={{ fontSize: 12, color: 'var(--muted)' }}>ຈຳນວນບິນ</div><div style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>{invoicesInRange.length}</div></div>
            <div style={{ background: 'var(--accent-soft)', borderRadius: 10, padding: 12 }}><div style={{ fontSize: 12, color: 'var(--muted)' }}>ໜ່ວຍໄຟລວມ</div><div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: 'var(--accent)' }}>{roomsElecReport.grandUnits.toLocaleString('en-US')} ໜ່ວຍ</div></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1.4fr 0.8fr 1fr', gap: 10, padding: '10px 12px', background: 'var(--panel)', borderRadius: 10, fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
            <div>ຫ້ອງ</div><div>ຜູ້ເຊົ່າ</div><div style={{ textAlign: 'right' }}>ໜ່ວຍ</div><div style={{ textAlign: 'right' }}>ຄ່າໄຟ</div>
          </div>
          {roomsElecReport.groups.map(g => (
            <div key={g.id}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--accent-text)', padding: '10px 12px 4px' }}>ຕຶກ {g.id}</div>
              {g.items.map(it => (
                <div key={it.code} style={{ display: 'grid', gridTemplateColumns: '80px 1.4fr 0.8fr 1fr', gap: 10, padding: '9px 12px', borderBottom: '1px solid var(--line)', alignItems: 'center', fontSize: 14 }}>
                  <div style={{ fontWeight: 700 }}>{it.code}</div>
                  <div style={{ color: 'var(--ink2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.tenant}</div>
                  <div style={{ textAlign: 'right' }}>{it.units.toLocaleString('en-US')}</div>
                  <div style={{ textAlign: 'right', fontWeight: 600 }}>{it.owner ? 'ເຈົ້າຂອງຈ່າຍ' : fmt(it.amount)}</div>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent-soft)', padding: '10px 12px', borderRadius: 8, marginTop: 6, marginBottom: 12 }}>
                <span style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 13 }}>ລວມຕຶກ {g.id}</span>
                <span style={{ fontWeight: 800, color: 'var(--accent)' }}>{fmt(g.subtotal)}</span>
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--accent)', color: '#fff', padding: '14px 16px', borderRadius: 10, marginTop: 4 }}>
            <span style={{ fontWeight: 800, fontSize: 15 }}>ລວມທັງໝົດ (ທຸກຕຶກ)</span>
            <span style={{ fontWeight: 800, fontSize: 20 }}>{fmt(roomsElecReport.grandTotal)}</span>
          </div>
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
