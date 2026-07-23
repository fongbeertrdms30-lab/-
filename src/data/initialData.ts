import { MaterialItem, Member, Transaction, SystemConfig, UserAccount } from '../types/inventory';
import { PRESET_MATERIAL_NAMES } from './presetMaterials';

export const INITIAL_MATERIALS: MaterialItem[] = PRESET_MATERIAL_NAMES.slice(0, 18).map((p, index) => {
  const receive = (index + 1) * 20 + 10;
  const payout = index * 5 + 5;
  const stock = receive - payout;
  return {
    id: `MAT-${String(index + 1).padStart(3, '0')}`,
    name: p.name,
    description: `วัสดุหมวด${p.category} สำหรับงานบริการ`,
    category: p.category,
    jobType: p.category === 'วัสดุสวนและภูมิทัศน์' ? 'งานอาคารสถานที่' : 'งานสาธารณูปโภค',
    receiveQty: receive,
    requestQty: payout,
    actualPayoutQty: payout,
    stock: stock,
    minAlertQty: 10,
    requesterName: 'สมชาย สายซ่อม',
    updatedAt: new Date(Date.now() - 86400000 * (index % 5 + 1)).toISOString(),
  };
});

export const INITIAL_MEMBERS: Member[] = [
  {
    id: 'MEM-001',
    name: 'สมชาย สายซ่อม',
    position: 'หัวหน้าทีมช่างบริการ',
    department: 'ประจำงานอาคารสถานที่',
    totalRequisitions: 12,
    totalValue: 0,
    avatar: '👨‍🔧',
    createdAt: '2026-01-15',
  },
  {
    id: 'MEM-002',
    name: 'วิภาวี สุขเจริญ',
    position: 'เจ้าหน้าที่ระบบสาธารณูปโภค',
    department: 'สาธารณูปโภค',
    totalRequisitions: 8,
    totalValue: 0,
    avatar: '👩‍💻',
    createdAt: '2026-02-01',
  },
  {
    id: 'MEM-003',
    name: 'อนุชา ช่างทอง',
    position: 'เจ้าหน้าที่สนับสนุนทั่วไป',
    department: 'ประจำอาคารอเนกประสงค์',
    totalRequisitions: 15,
    totalValue: 0,
    avatar: '👨‍💼',
    createdAt: '2026-02-10',
  },
  {
    id: 'MEM-004',
    name: 'กานดา ใจดี',
    position: 'เจ้าหน้าที่ฟาร์มพืช',
    department: 'ฟาร์มพืช-ไร่นา',
    totalRequisitions: 9,
    totalValue: 0,
    avatar: '👩‍🌾',
    createdAt: '2026-03-05',
  },
  {
    id: 'MEM-005',
    name: 'ธนากร รักการดี',
    position: 'เจ้าหน้าที่งานยานพาหนะ',
    department: 'ประจำยานพาหนะ',
    totalRequisitions: 6,
    totalValue: 0,
    avatar: '👷‍♂️',
    createdAt: '2026-03-20',
  },
];

export const INITIAL_CONFIG: SystemConfig = {
  systemTitle: 'ระบบรับเข้าเบิกและแจ้งเตือนยอดคงเหลือวัสดุ งานบริการ',
  adminPassword: '1234',
  adminEmails: ['fongbeertrdms30@gmail.com', 'inewinlike@gmail.com'],
  googleSheetsUrl: 'https://script.google.com/macros/s/AKfycbx_EXAMPLE_SCRIPT_ID/exec',
  googleSheetsId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
  autoSync: true,
  lastSyncedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
};

export const INITIAL_USER: UserAccount = {
  email: 'fongbeertrdms30@gmail.com',
  name: 'ผู้ดูแลระบบ (fongbeer)',
  picture: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  isLoggedIn: true,
};

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'TX-20260721-001',
    type: 'RECEIVE',
    materialId: 'MAT-001',
    materialName: 'เอ็นตัดหญ้า',
    memberName: 'ผู้ดูแลระบบ',
    requestQty: 30,
    actualPayoutQty: 30,
    jobType: 'งานอาคารสถานที่',
    note: 'สั่งซื้อประจำเดือน ก.ค.',
    timestamp: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 'REQ-20260721-002',
    type: 'ISSUE',
    materialId: 'MAT-001',
    materialName: 'เอ็นตัดหญ้า',
    memberId: 'MEM-001',
    memberName: 'สมชาย สายซ่อม',
    memberPosition: 'หัวหน้าทีมช่างบริการ',
    requestQty: 5,
    actualPayoutQty: 5,
    receivedMaterialQty: 5,
    remainingQty: 0,
    jobType: 'งานอาคารสถานที่',
    note: 'ขอเบิกสำหรับตัดหญ้ารอบอาคารบริการ',
    timestamp: new Date(Date.now() - 86400000 * 1.5).toISOString(),
  },
  {
    id: 'REQ-20260720-003',
    type: 'ISSUE',
    materialId: 'MAT-002',
    materialName: 'น้ำมันออโต้ลูป',
    memberId: 'MEM-002',
    memberName: 'วิภาวี สุขเจริญ',
    memberPosition: 'เจ้าหน้าที่ระบบสาธารณูปโภค',
    requestQty: 2,
    actualPayoutQty: 2,
    receivedMaterialQty: 2,
    remainingQty: 0,
    jobType: 'งานอาคารสถานที่',
    note: 'เติมเครื่องตัดหญ้าเเละอุปกรณ์ช่าง',
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];
