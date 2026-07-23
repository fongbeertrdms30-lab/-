export interface MaterialItem {
  id: string; // e.g. "MAT-001"
  name: string; // ชื่อวัสดุ
  description: string; // คำอธิบาย
  icon?: string; // ไอคอนสินค้า (ถ้ามี)
  category: string; // ประเภทวัสดุ
  jobType: string; // ประเภทงาน
  receiveQty: number; // จำนวนรับเข้าสะสม
  requestQty: number; // จำนวนขอเบิก
  actualPayoutQty: number; // จำนวนจ่ายจริง
  stock: number; // จำนวนคงเหลือ
  minAlertQty: number; // เกณฑ์เตือนสั่งซื้อ
  unitPrice?: number; // ราคาต่อหน่วย
  requesterName: string; // ผู้ขอเบิก / ผู้รับผิดชอบล่าสุด
  updatedAt: string;
}

export interface Member {
  id: string; // e.g. "MEM-001"
  name: string; // ชื่อ-นามสกุล
  position: string; // ตำแหน่ง
  department?: string; // ฝ่าย/แผนก
  totalRequisitions: number; // จำนวนรายการขอเบิกสะสม
  totalValue?: number; // มูลค่ารวม
  avatar?: string;
  createdAt: string;
}

export interface Transaction {
  id: string; // e.g. "TX-20260722-001"
  type: 'RECEIVE' | 'ISSUE'; // รับเข้า หรือ เบิกจ่าย
  materialId: string;
  materialName: string;
  memberId?: string;
  memberName: string;
  memberPosition?: string;
  requestQty: number; // จำนวนขอเบิก
  actualPayoutQty: number; // จำนวนจ่ายจริง
  receivedMaterialQty?: number; // จำนวนวัสดุที่รับมา
  remainingQty?: number; // วัสดุที่เหลือ
  unitPrice?: number;
  totalPrice?: number;
  jobType: string;
  note?: string;
  timestamp: string; // ISO string
}

export interface SystemConfig {
  systemTitle: string;
  adminPassword: string;
  adminEmails?: string[];
  googleSheetsUrl: string;
  googleSheetsId: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface UserAccount {
  email: string;
  name: string;
  picture: string;
  isLoggedIn: boolean;
}
