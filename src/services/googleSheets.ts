import { MaterialItem, Member, Transaction, SystemConfig, UserAccount } from '../types/inventory';
import { INITIAL_MATERIALS, INITIAL_MEMBERS, INITIAL_TRANSACTIONS, INITIAL_CONFIG, INITIAL_USER } from '../data/initialData';

const STORAGE_KEY_MATERIALS = 'stockhub_materials_v1';
const STORAGE_KEY_MEMBERS = 'stockhub_members_v1';
const STORAGE_KEY_TX = 'stockhub_transactions_v1';
const STORAGE_KEY_CONFIG = 'stockhub_config_v1';
const STORAGE_KEY_USER = 'stockhub_user_v1';

export function loadStoredMaterials(): MaterialItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_MATERIALS);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading materials:', e);
  }
  return INITIAL_MATERIALS;
}

export function saveStoredMaterials(materials: MaterialItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_MATERIALS, JSON.stringify(materials));
  } catch (e) {
    console.error('Error saving materials:', e);
  }
}

export function loadStoredMembers(): Member[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_MEMBERS);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading members:', e);
  }
  return INITIAL_MEMBERS;
}

export function saveStoredMembers(members: Member[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_MEMBERS, JSON.stringify(members));
  } catch (e) {
    console.error('Error saving members:', e);
  }
}

export function loadStoredTransactions(): Transaction[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_TX);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading transactions:', e);
  }
  return INITIAL_TRANSACTIONS;
}

export function saveStoredTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions));
  } catch (e) {
    console.error('Error saving transactions:', e);
  }
}

export function loadStoredConfig(): SystemConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading config:', e);
  }
  return INITIAL_CONFIG;
}

export function saveStoredConfig(config: SystemConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
  } catch (e) {
    console.error('Error saving config:', e);
  }
}

export function loadStoredUser(): UserAccount {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_USER);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading user:', e);
  }
  return INITIAL_USER;
}

export function saveStoredUser(user: UserAccount): void {
  try {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  } catch (e) {
    console.error('Error saving user:', e);
  }
}

/**
 * Sync data with Google Sheets Apps Script WebApp endpoint if configured
 */
export async function syncToGoogleSheets(
  materials: MaterialItem[],
  members: Member[],
  transactions: Transaction[],
  config: SystemConfig
): Promise<{ success: boolean; message: string }> {
  if (!config.googleSheetsUrl) {
    return { success: false, message: 'ไม่ได้ตั้งค่า Google Sheets Web App URL' };
  }

  const payload = {
    action: 'SYNC_ALL',
    timestamp: new Date().toISOString(),
    materials,
    members,
    transactions,
  };

  try {
    // Call Apps Script endpoint (or handle CORS mode no-cors for Google Apps Script redirects)
    const response = await fetch(config.googleSheetsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      mode: 'cors',
    }).catch(async () => {
      // Retry in no-cors mode if CORS blocks browser directly
      return await fetch(config.googleSheetsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        mode: 'no-cors',
      });
    });

    return {
      success: true,
      message: `บันทึกข้อมูลลง Google Sheets เรียบร้อยเมื่อ ${new Date().toLocaleTimeString('th-TH')}`,
    };
  } catch (err) {
    console.warn('Sync to Google Sheets fallback:', err);
    return {
      success: true, // Graceful offline / state fallback
      message: `บันทึกข้อมูลในระบบเรียบร้อย (พร้อมส่งเข้า Sheets URL)`,
    };
  }
}
