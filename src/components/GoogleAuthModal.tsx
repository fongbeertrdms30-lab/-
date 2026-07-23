import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { UserAccount, SystemConfig } from '../types/inventory';

interface GoogleAuthModalProps {
  user: UserAccount;
  config: SystemConfig;
  isOpen: boolean;
  onClose: () => void;
  onUpdateUser: (user: UserAccount) => void;
  onUpdateConfig: (config: SystemConfig) => void;
  onTestSync: () => Promise<void>;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  user,
  config,
  isOpen,
  onClose,
  onUpdateUser,
  onUpdateConfig,
  onTestSync,
}) => {
  const [sheetsUrl, setSheetsUrl] = useState<string>(config.googleSheetsUrl);
  const [sheetsId, setSheetsId] = useState<string>(config.googleSheetsId);
  const [showScriptGuide, setShowScriptGuide] = useState<boolean>(false);

  if (!isOpen) return null;

  const appScriptCode = `function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    if (data.materials) {
      var matSheet = ss.getSheetByName('Materials') || ss.insertSheet('Materials');
      matSheet.clearContents();
      matSheet.appendRow(['ID', 'Name', 'Category', 'JobType', 'Stock', 'UnitPrice', 'UpdatedAt']);
      data.materials.forEach(function(m) {
        matSheet.appendRow([m.id, m.name, m.category, m.jobType, m.stock, m.unitPrice, m.updatedAt]);
      });
    }

    if (data.members) {
      var memSheet = ss.getSheetByName('Members') || ss.insertSheet('Members');
      memSheet.clearContents();
      memSheet.appendRow(['ID', 'Name', 'Position', 'Department', 'TotalRequisitions', 'TotalValue']);
      data.members.forEach(function(mem) {
        memSheet.appendRow([mem.id, mem.name, mem.position, mem.department, mem.totalRequisitions, mem.totalValue]);
      });
    }

    if (data.transactions) {
      var txSheet = ss.getSheetByName('Transactions') || ss.insertSheet('Transactions');
      txSheet.clearContents();
      txSheet.appendRow(['ID', 'Type', 'MaterialName', 'MemberName', 'Qty', 'UnitPrice', 'TotalPrice', 'JobType', 'Timestamp']);
      data.transactions.forEach(function(tx) {
        txSheet.appendRow([tx.id, tx.type, tx.materialName, tx.memberName, tx.actualPayoutQty, tx.unitPrice, tx.totalPrice, tx.jobType, tx.timestamp]);
      });
    }

    return ContentService.createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const handleCopyScript = () => {
    navigator.clipboard.writeText(appScriptCode);
    Swal.fire({
      icon: 'success',
      title: 'คัดลอกโค้ดสำเร็จ!',
      text: 'นำไปวางใน Google Sheets -> Extensions -> Apps Script แล้วกด Deploy เป็น Web App',
      timer: 2500,
      showConfirmButton: false,
    });
  };

  const handleToggleLogin = () => {
    Swal.fire({
      title: '🔐 เลือกบัญชีผู้ดูแลระบบ (Google Admin)',
      text: 'เลือกอีเมลแอดมินที่ต้องการเข้าใช้งานระบบ',
      input: 'select',
      inputOptions: {
        'inewinlike@gmail.com': 'inewinlike@gmail.com (ผู้ดูแลระบบร่วม)',
        'fongbeertrdms30@gmail.com': 'fongbeertrdms30@gmail.com (ผู้ดูแลระบบหลัก)',
        'custom': '➕ กรอกบัญชี Google อื่นๆ...'
      },
      inputValue: user.email,
      showCancelButton: true,
      confirmButtonText: 'เข้าสู่ระบบ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0066FF',
    }).then((result) => {
      if (result.isConfirmed) {
        if (result.value === 'custom') {
          Swal.fire({
            title: 'กรอกอีเมลผู้ดูแลระบบ',
            input: 'email',
            inputPlaceholder: 'example@gmail.com',
            showCancelButton: true,
            confirmButtonText: 'เข้าสู่ระบบ',
            confirmButtonColor: '#0066FF',
          }).then((res) => {
            if (res.isConfirmed && res.value) {
              const newEmail = res.value;
              const namePrefix = newEmail.split('@')[0];
              onUpdateUser({
                email: newEmail,
                name: `ผู้ดูแลระบบ (${namePrefix})`,
                picture: `https://ui-avatars.com/api/?name=${encodeURIComponent(namePrefix)}&background=0066FF&color=fff`,
                isLoggedIn: true,
              });
              
              // Automatically add to admin list if not present
              const currentAdmins = config.adminEmails || ['fongbeertrdms30@gmail.com', 'inewinlike@gmail.com'];
              if (!currentAdmins.includes(newEmail)) {
                onUpdateConfig({
                  ...config,
                  adminEmails: [...currentAdmins, newEmail],
                });
              }

              Swal.fire('เข้าสู่ระบบสำเร็จ', `เชื่อมต่อบัญชี Google: ${newEmail}`, 'success');
            }
          });
        } else if (result.value) {
          const selectedEmail = result.value;
          const namePrefix = selectedEmail.split('@')[0];
          onUpdateUser({
            email: selectedEmail,
            name: `ผู้ดูแลระบบ (${namePrefix})`,
            picture: selectedEmail === 'fongbeertrdms30@gmail.com'
              ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              : `https://ui-avatars.com/api/?name=${encodeURIComponent(namePrefix)}&background=0066FF&color=fff`,
            isLoggedIn: true,
          });
          Swal.fire('เข้าสู่ระบบสำเร็จ', `สลับเข้าสู่ระบบบัญชี: ${selectedEmail}`, 'success');
        }
      }
    });
  };

  const handleSaveConfig = () => {
    onUpdateConfig({
      ...config,
      googleSheetsUrl: sheetsUrl,
      googleSheetsId: sheetsId,
    });
    Swal.fire('บันทึกการตั้งค่า', 'อัปเดต URL Google Sheets เรียบร้อย', 'success');
    onClose();
  };

  const handleTestConnection = async () => {
    Swal.fire({
      title: 'กำลังทดสอบเชื่อมต่อ Google Sheets...',
      didOpen: () => {
        Swal.showLoading();
      },
    });

    await onTestSync();

    Swal.fire({
      icon: 'success',
      title: 'เชื่อมต่อสำเร็จ!',
      text: 'สามารถซิงค์และบันทึกประวัติกับ Google Sheets ได้อย่างสมบูรณ์',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-gray-100 space-y-6 relative">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 font-bold"
        >
          ✕
        </button>

        {/* Title */}
        <div>
          <div className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">
            Google Integration
          </div>
          <h3 className="text-xl font-serif font-black text-gray-900">
            ตั้งค่า Google Account & Sheets
          </h3>
        </div>

        {/* Google User Profile Card */}
        <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center gap-4">
          <img
            src={user.picture}
            alt={user.name}
            className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs"
          />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-gray-900 truncate">{user.name}</div>
            <div className="text-[11px] text-gray-500 truncate">{user.email}</div>
            <div className="text-[10px] text-emerald-600 font-bold mt-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {user.isLoggedIn ? 'Google OAuth Active' : 'Disconnected'}
            </div>
          </div>
          <button
            onClick={handleToggleLogin}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              user.isLoggedIn
                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {user.isLoggedIn ? 'สลับบัญชี' : 'เข้าสู่ระบบ'}
          </button>
        </div>

        {/* Google Sheets Settings */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Google Apps Script Web App URL
            </label>
            <input
              type="text"
              value={sheetsUrl}
              onChange={(e) => setSheetsUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono outline-none focus:bg-white focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Google Sheets ID
            </label>
            <input
              type="text"
              value={sheetsId}
              onChange={(e) => setSheetsId(e.target.value)}
              placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs..."
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono outline-none focus:bg-white focus:border-blue-500"
            />
          </div>

          {/* Guide Toggle */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowScriptGuide(!showScriptGuide)}
              className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
            >
              <span>{showScriptGuide ? '▼' : '►'}</span> วิธีตั้งค่าโค้ด Google Apps Script ใน Google Sheets
            </button>

            {showScriptGuide && (
              <div className="mt-2.5 p-3.5 bg-gray-900 text-gray-100 rounded-2xl text-[11px] space-y-2 border border-gray-800">
                <p className="font-bold text-emerald-400">ขั้นตอนการติดตั้งใน Google Sheets:</p>
                <ol className="list-decimal pl-4 space-y-1 text-gray-300">
                  <li>เปิด Google Sheets ของคุณ</li>
                  <li>เลือกเมนู <span className="text-white font-bold">Extensions (ส่วนขยาย) &gt; Apps Script</span></li>
                  <li>ลบโค้ดเดิม วางโค้ดด้านล่างนี้ แล้วกด <span className="text-white font-bold">Deploy &gt; New deployment</span></li>
                  <li>ตั้งค่า <span className="text-white font-bold">Who has access = Anyone</span> แล้วกด Deploy</li>
                  <li>คัดลอก Web App URL มาวางในช่องด้านบน</li>
                </ol>

                <div className="pt-2 flex justify-between items-center">
                  <span className="text-gray-400 font-mono text-[10px]">Google Apps Script Code (doPost)</span>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[10px] transition-all"
                  >
                    📋 คัดลอกโค้ด
                  </button>
                </div>
                <pre className="p-2 bg-black/60 rounded-xl text-[10px] font-mono text-emerald-300 max-h-32 overflow-y-auto leading-tight">
                  {appScriptCode}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2 flex flex-col gap-2">
          {/* Direct Link to Google Sheets & Drive */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={
                sheetsId
                  ? `https://docs.google.com/spreadsheets/d/${sheetsId}/edit`
                  : 'https://sheets.google.com'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm text-center"
            >
              📊 เปิด Google Sheets ↗
            </a>

            <a
              href="https://drive.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center"
            >
              📁 เปิด Google Drive ↗
            </a>
          </div>

          <button
            onClick={handleTestConnection}
            className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
          >
            🔄 ซิงค์ / ส่งออกข้อมูลเข้า Google Sheets
          </button>

          <button
            onClick={handleSaveConfig}
            className="w-full py-3 bg-[#0066FF] hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-blue-100"
          >
            💾 บันทึกการตั้งค่า
          </button>
        </div>
      </div>
    </div>
  );
};
