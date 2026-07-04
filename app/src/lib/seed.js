import { pad2 } from './format';

const NAMES = [
  'ທ້າວ ບຸນມີ', 'ນາງ ຄຳໃສ', 'ທ້າວ ສີສະຫວາດ', 'ນາງ ວັນນະສອນ', 'ທ້າວ ໄຊຍະສິດ',
  'ນາງ ມະນີວັນ', 'ທ້າວ ພອນສະຫວັນ', 'ນາງ ແສງເດືອນ', 'ທ້າວ ສົມສະໜຸກ', 'ນາງ ດາລາວັນ',
  'ທ້າວ ຄຳຕັນ', 'ນາງ ນ້ອຍ', 'ທ້າວ ວິໄລ', 'ນາງ ຈັນທະລາ', 'ທ້າວ ອຸ່ນແກ້ວ',
];

export const BUILDINGS_SEED = [
  { id: 'A', name: 'ຕຶກ A', address: 'ບ້ານ ໂພນສີນວນ, ນະຄອນຫຼວງ' },
  { id: 'B', name: 'ຕຶກ B', address: 'ບ້ານ ໂພນສີນວນ, ນະຄອນຫຼວງ' },
  { id: 'C', name: 'ຕຶກ C', address: 'ບ້ານ ໜອງບອນ, ໄຊເສດຖາ' },
  { id: 'D', name: 'ຕຶກ D', address: 'ບ້ານ ໜອງບອນ, ໄຊເສດຖາ' },
];

const RENT_BY = { A: 1200000, B: 1000000, C: 900000, D: 1500000 };

export const MONTHS = [
  { key: '2026-07', label: 'ກໍລະກົດ 2026' },
  { key: '2026-06', label: 'ມິຖຸນາ 2026' },
  { key: '2026-05', label: 'ພຶດສະພາ 2026' },
  { key: '2026-04', label: 'ເມສາ 2026' },
];

export function createSeed() {
  const buildings = BUILDINGS_SEED.map(b => ({ ...b }));
  const rooms = [];
  const tenants = [];
  let i = 0;
  let tid = 1;

  buildings.forEach(b => {
    for (let n = 1; n <= 11; n++) {
      const code = b.id + pad2(n);
      const status = i % 5 === 0 ? 'vacant' : 'occupied';
      const meterOld = 1200 + i * 13;
      const meterNew = meterOld + (status === 'vacant' ? 0 : 38 + (i % 9) * 9);
      let tenantId = null;
      if (status !== 'vacant') {
        const t = {
          id: tid++,
          name: NAMES[i % NAMES.length],
          phone: '020 5' + String(500 + i).slice(-3) + ' ' + String(1000 + i * 7).slice(-4),
          roomCode: code,
          moveIn: '2024-' + pad2(1 + (i % 12)) + '-' + pad2(1 + (i % 27)),
        };
        tenants.push(t);
        tenantId = t.id;
      }
      const type = n % 3 === 0 ? 'ac' : 'normal';
      const rent = RENT_BY[b.id] + (type === 'ac' ? 300000 : 0);
      const elecOwner = n % 7 === 0;
      rooms.push({ id: code, building: b.id, number: pad2(n), code, status, rent, type, elecOwner, meterOld, meterNew, tenantId });
      i++;
    }
  });

  const invoices = [
    { no: 'INV-2607-A05', roomCode: 'A05', total: 1257000, status: 'unpaid', issueDate: '01/07/2026' },
    { no: 'INV-2606-A02', roomCode: 'A02', total: 1436000, status: 'paid' },
    { no: 'INV-2606-B03', roomCode: 'B03', total: 1187000, status: 'paid' },
    { no: 'INV-2606-D01', roomCode: 'D01', total: 1712000, status: 'paid' },
  ];

  const payments = [
    { id: 1, roomCode: 'A03', tenantName: 'ທ້າວ ສີສະຫວາດ', amount: 1257000, method: 'cash', receiver: 'ທ້າວ ສົມພອນ', datetime: '02/07/2026 09:20', status: 'paid', monthKey: '2026-07' },
    { id: 2, roomCode: 'C04', tenantName: 'ນາງ ມະນີວັນ', amount: 957000, method: 'transfer', receiver: 'ທ້າວ ສົມພອນ', datetime: '01/07/2026 14:05', status: 'paid', monthKey: '2026-07' },
    { id: 3, roomCode: 'A02', tenantName: 'ນາງ ຄຳໃສ', amount: 1436000, method: 'transfer', receiver: 'ທ້າວ ສົມພອນ', datetime: '03/06/2026 09:14', status: 'paid', monthKey: '2026-06' },
    { id: 4, roomCode: 'B03', tenantName: 'ນາງ ວັນນະສອນ', amount: 1187000, method: 'cash', receiver: 'ທ້າວ ສົມພອນ', datetime: '01/06/2026 16:40', status: 'paid', monthKey: '2026-06' },
    { id: 5, roomCode: 'D01', tenantName: 'ນາງ ແສງເດືອນ', amount: 1712000, method: 'transfer', receiver: 'ທ້າວ ສົມພອນ', datetime: '02/06/2026 10:30', status: 'paid', monthKey: '2026-06' },
    { id: 6, roomCode: 'A02', tenantName: 'ນາງ ຄຳໃສ', amount: 1420000, method: 'cash', receiver: 'ທ້າວ ສົມພອນ', datetime: '04/05/2026 11:00', status: 'paid', monthKey: '2026-05' },
    { id: 7, roomCode: 'B03', tenantName: 'ນາງ ວັນນະສອນ', amount: 1170000, method: 'transfer', receiver: 'ທ້າວ ສົມພອນ', datetime: '02/05/2026 15:20', status: 'paid', monthKey: '2026-05' },
  ];

  const settings = { elecPrice: 1500, defaultRent: 1000000, adminName: 'ທ້າວ ສົມພອນ', adminPhone: '020 5555 1234' };

  return { buildings, rooms, tenants, invoices, payments, settings, photos: {}, dark: false };
}
