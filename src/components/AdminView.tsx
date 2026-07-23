import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { MaterialItem, Member, SystemConfig } from '../types/inventory';
import { PRESET_MATERIAL_NAMES } from '../data/presetMaterials';
import { PRESET_DEPARTMENTS } from '../data/presetDepartments';

interface AdminViewProps {
  materials: MaterialItem[];
  members: Member[];
  config: SystemConfig;
  onSaveMaterial: (material: MaterialItem) => void;
  onUpdateMaterial: (material: MaterialItem) => void;
  onDeleteMaterial: (id: string) => void;
  onSaveMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
  onSaveConfig: (newConfig: SystemConfig) => void;
  onRefreshDataFromSheets: () => Promise<void>;
}

export const AdminView: React.FC<AdminViewProps> = ({
  materials,
  members,
  config,
  onSaveMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onSaveMember,
  onDeleteMember,
  onSaveConfig,
  onRefreshDataFromSheets,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('isAdminAuthenticated') === 'true';
  });
  const [activeAdminTab, setActiveAdminTab] = useState<'materials' | 'members' | 'settings'>('materials');

  // Custom name mode state
  const [isCustomMaterialName, setIsCustomMaterialName] = useState<boolean>(false);

  // Material Form State
  const [materialForm, setMaterialForm] = useState<Partial<MaterialItem>>({
    id: `MAT-${String(materials.length + 1).padStart(3, '0')}`,
    name: PRESET_MATERIAL_NAMES[0]?.name || 'เอ็นตัดหญ้า',
    description: '',
    category: PRESET_MATERIAL_NAMES[0]?.category || 'วัสดุสวนและภูมิทัศน์',
    jobType: 'งานอาคารสถานที่',
    receiveQty: 10,
    requestQty: 0,
    actualPayoutQty: 0,
    stock: 10,
    minAlertQty: 5,
    unitPrice: 0,
    requesterName: '',
  });
  const [isEditingMaterial, setIsEditingMaterial] = useState<boolean>(false);
  const [selectedMaterialSearch, setSelectedMaterialSearch] = useState<string>('');

  // Member Form State
  const [isCustomDepartment, setIsCustomDepartment] = useState<boolean>(false);
  const [memberForm, setMemberForm] = useState<Partial<Member>>({
    name: '',
    position: '',
    department: PRESET_DEPARTMENTS[0] || 'ประจำงานอาคารสถานที่',
    avatar: '👨‍💼',
  });
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  // System Settings State
  const [settingsForm, setSettingsForm] = useState<SystemConfig>(config);
  const [newAdminEmailInput, setNewAdminEmailInput] = useState<string>('');

  // Trigger SweetAlert2 Password Prompt if not already authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      promptAdminPassword();
    }
  }, []);

  const promptAdminPassword = () => {
    Swal.fire({
      title: '🛡️ ยืนยันรหัสผ่านแอดมิน',
      text: 'กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบแอดมิน (ใส่ครั้งเดียวต่อการใช้งาน)',
      input: 'password',
      inputPlaceholder: 'กรอกรหัสผ่าน...',
      inputAttributes: {
        autocapitalize: 'off',
        autocorrect: 'off',
      },
      showCancelButton: true,
      confirmButtonText: 'เข้าสู่ระบบ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0066FF',
      cancelButtonColor: '#6B7280',
      allowOutsideClick: false,
      preConfirm: (inputPassword) => {
        if (inputPassword === config.adminPassword) {
          return true;
        } else {
          Swal.showValidationMessage('❌ รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
          return false;
        }
      },
    }).then((result) => {
      if (result.isConfirmed) {
        setIsAuthenticated(true);
        sessionStorage.setItem('isAdminAuthenticated', 'true');
        Swal.fire({
          icon: 'success',
          title: 'ปลดล็อกเรียบร้อย!',
          text: 'ยินดีต้อนรับสู่หน้าระบบแอดมิน',
          timer: 1500,
          showConfirmButton: false,
        });
      }
    });
  };

  // Handle Material Form Submission ("บันทึกข้อมูล" Green Button)
  const handleMaterialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialForm.name) {
      Swal.fire('ข้อผิดพลาด', 'กรุณากรอกชื่อวัสดุ', 'warning');
      return;
    }

    const rec = Number(materialForm.receiveQty || 0);
    const payout = Number(materialForm.actualPayoutQty || 0);
    const calculatedStock = rec - payout;

    const itemToSave: MaterialItem = {
      id: materialForm.id || `MAT-${Date.now()}`,
      name: materialForm.name || 'วัสดุใหม่',
      description: materialForm.description || '',
      icon: materialForm.icon || '📦',
      category: materialForm.category || 'วัสดุก่อสร้าง',
      jobType: materialForm.jobType || 'งานอาคารสถานที่',
      receiveQty: rec,
      requestQty: Number(materialForm.requestQty || 0),
      actualPayoutQty: payout,
      stock: calculatedStock >= 0 ? calculatedStock : 0,
      minAlertQty: Number(materialForm.minAlertQty || 5),
      unitPrice: Number(materialForm.unitPrice || 0),
      requesterName: materialForm.requesterName || '-',
      updatedAt: new Date().toISOString(),
    };

    if (isEditingMaterial) {
      onUpdateMaterial(itemToSave);
      Swal.fire('สำเร็จ', 'อัปเดตข้อมูลวัสดุเรียบร้อยแล้ว', 'success');
    } else {
      onSaveMaterial(itemToSave);
      Swal.fire('สำเร็จ', 'บันทึกข้อมูลวัสดุใหม่เรียบร้อยแล้ว', 'success');
    }

    resetMaterialForm();
  };

  const resetMaterialForm = () => {
    setMaterialForm({
      id: `MAT-${String(materials.length + 1).padStart(3, '0')}`,
      name: '',
      description: '',
      icon: '📦',
      category: 'วัสดุก่อสร้าง',
      jobType: 'งานอาคารสถานที่',
      receiveQty: 10,
      requestQty: 0,
      actualPayoutQty: 0,
      stock: 10,
      minAlertQty: 5,
      unitPrice: 50,
      requesterName: '',
    });
    setIsEditingMaterial(false);
  };

  const handleEditMaterialClick = (item: MaterialItem) => {
    setMaterialForm(item);
    setIsEditingMaterial(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle "เรียกดูข้อมูล" Button (Fetches & Refreshes data from Google Sheets)
  const handleFetchSheetsData = async () => {
    Swal.fire({
      title: 'กำลังดึงข้อมูลจาก Google Sheets...',
      text: 'กรุณารอสักครู่',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    await onRefreshDataFromSheets();

    Swal.fire({
      icon: 'success',
      title: 'ดึงข้อมูลสำเร็จ!',
      text: 'อัปเดตข้อมูลวัสดุและสมาชิกจาก Google Sheets เรียบร้อย',
      timer: 1800,
      showConfirmButton: false,
    });
  };

  // Handle Member Form Submission
  const handleMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.name || !memberForm.position) {
      Swal.fire('ข้อผิดพลาด', 'กรุณากรอกชื่อและตำแหน่งของสมาชิก', 'warning');
      return;
    }

    const memberToSave: Member = {
      id: editingMemberId || `MEM-${String(members.length + 1).padStart(3, '0')}`,
      name: memberForm.name,
      position: memberForm.position,
      department: memberForm.department || 'งานอาคารสถานที่',
      totalRequisitions: editingMemberId
        ? members.find((m) => m.id === editingMemberId)?.totalRequisitions || 0
        : 0,
      totalValue: editingMemberId
        ? members.find((m) => m.id === editingMemberId)?.totalValue || 0
        : 0,
      avatar: memberForm.avatar || '👨‍💼',
      createdAt: editingMemberId
        ? members.find((m) => m.id === editingMemberId)?.createdAt || new Date().toISOString()
        : new Date().toISOString(),
    };

    onSaveMember(memberToSave);
    Swal.fire('สำเร็จ', 'บันทึกข้อมูลสมาชิกเรียบร้อยแล้ว', 'success');

    setMemberForm({
      name: '',
      position: '',
      department: 'งานอาคารสถานที่',
      avatar: '👨‍💼',
    });
    setEditingMemberId(null);
  };

  // Handle General Settings Submit
  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(settingsForm);
    Swal.fire('สำเร็จ', 'บันทึกการตั้งค่าระบบและรหัสผ่านเรียบร้อยแล้ว', 'success');
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center shadow-xs border border-gray-100 max-w-lg mx-auto my-12 space-y-4">
        <div className="text-6xl mb-4">🛡️</div>
        <h3 className="text-2xl font-serif font-black text-gray-900">
          หน้าระบบแอดมินถูกล็อก
        </h3>
        <p className="text-sm text-gray-500">
          ต้องยืนยันรหัสผ่านก่อนเพื่อเข้าถึงระบบจัดการสินค้าและสมาชิก
        </p>
        <button
          onClick={promptAdminPassword}
          className="px-6 py-3 bg-[#0066FF] text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-100"
        >
          🔐 ใส่รหัสผ่านแอดมินอีกครั้ง
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Admin Nav Sub-Tabs */}
      <div className="flex border-b border-gray-200 gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveAdminTab('materials')}
          className={`pb-3 font-bold text-sm transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'materials'
              ? 'border-[#0066FF] text-[#0066FF]'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          📦 จัดการสินค้าและแบบขอเบิก
        </button>
        <button
          onClick={() => setActiveAdminTab('members')}
          className={`pb-3 font-bold text-sm transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'members'
              ? 'border-[#0066FF] text-[#0066FF]'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          👥 จัดการสมาชิกผู้ขอเบิก
        </button>
        <button
          onClick={() => setActiveAdminTab('settings')}
          className={`pb-3 font-bold text-sm transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'settings'
              ? 'border-[#0066FF] text-[#0066FF]'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          ⚙️ ตั้งค่าระบบและรหัสผ่าน
        </button>
      </div>

      {/* SUB TAB 1: MATERIALS & REQUISITION FORM */}
      {activeAdminTab === 'materials' && (
        <div className="space-y-6">
          {/* Form Card */}
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-serif font-black text-gray-900">
                  {isEditingMaterial
                    ? '✏️ แก้ไขข้อมูลวัสดุ'
                    : '📋 ฟอร์มกรอกข้อมูลแบบขอเบิกวัสดุงานบริการ'}
                </h3>
                <p className="text-xs text-gray-400">
                  กรอกรายละเอียดวัสดุ จำนวนรับเข้า จำนวนขอเบิก และจำนวนจ่ายจริง
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFetchSheetsData}
                  className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-2"
                >
                  🔄 เรียกดูข้อมูล (จาก Sheets)
                </button>

                {isEditingMaterial && (
                  <button
                    onClick={resetMaterialForm}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition-all"
                  >
                    ยกเลิกแก้ไข
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleMaterialSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {/* ID (Gen อัตโนมัติหรือกรอกเอง) */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    รหัสวัสดุ / แบบขอเบิก
                  </label>
                  <input
                    type="text"
                    value={materialForm.id || ''}
                    onChange={(e) => setMaterialForm({ ...materialForm, id: e.target.value })}
                    placeholder="เช่น MAT-001"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                    required
                  />
                </div>

                {/* ชื่อวัสดุ (Dropdown Select จากรายการวัสดุมาตรฐาน) */}
                <div className="md:col-span-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-gray-700">
                      ชื่อวัสดุ <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomMaterialName(!isCustomMaterialName)}
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      {isCustomMaterialName ? '📋 เลือกจากรายการมาตรฐาน' : '✏️ พิมพ์ชื่อวัสดุเอง'}
                    </button>
                  </div>

                  {isCustomMaterialName ? (
                    <input
                      type="text"
                      value={materialForm.name || ''}
                      onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
                      placeholder="กรอกชื่อวัสดุ..."
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                      required
                    />
                  ) : (
                    <select
                      value={materialForm.name || ''}
                      onChange={(e) => {
                        const selectedVal = e.target.value;
                        if (selectedVal === 'CUSTOM') {
                          setIsCustomMaterialName(true);
                          setMaterialForm({ ...materialForm, name: '' });
                          return;
                        }
                        const matchedPreset = PRESET_MATERIAL_NAMES.find((p) => p.name === selectedVal);
                        setMaterialForm({
                          ...materialForm,
                          name: selectedVal,
                          category: matchedPreset ? matchedPreset.category : materialForm.category,
                        });
                      }}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-blue-500 outline-none"
                    >
                      <option value="">-- เลือกชื่อวัสดุ --</option>
                      {PRESET_MATERIAL_NAMES.map((item) => (
                        <option key={item.name} value={item.name}>
                          {item.name} ({item.category})
                        </option>
                      ))}
                      <option value="CUSTOM">➕ กรอกชื่อวัสดุอื่น ๆ (พิมพ์เอง)</option>
                    </select>
                  )}
                </div>

                {/* ประเภทวัสดุ */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    ประเภทวัสดุ
                  </label>
                  <select
                    value={materialForm.category || 'วัสดุก่อสร้าง'}
                    onChange={(e) =>
                      setMaterialForm({ ...materialForm, category: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  >
                    <option value="วัสดุก่อสร้าง">วัสดุก่อสร้าง</option>
                    <option value="วัสดุไฟฟ้า">วัสดุไฟฟ้า</option>
                    <option value="วัสดุประปา">วัสดุประปา</option>
                    <option value="วัสดุทำความสะอาด">วัสดุทำความสะอาด</option>
                    <option value="วัสดุสวนและภูมิทัศน์">วัสดุสวนและภูมิทัศน์</option>
                    <option value="วัสดุเครื่องปรับอากาศ">วัสดุเครื่องปรับอากาศ</option>
                  </select>
                </div>

                {/* ประเภทงาน */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    ประเภทงาน
                  </label>
                  <select
                    value={materialForm.jobType || 'งานอาคารสถานที่'}
                    onChange={(e) => setMaterialForm({ ...materialForm, jobType: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  >
                    <option value="งานอาคารสถานที่">งานอาคารสถานที่</option>
                    <option value="งานสาธารณูปโภค">งานสาธารณูปโภค</option>
                    <option value="งานรักษาความปลอดภัย">งานรักษาความปลอดภัย</option>
                    <option value="งานยานพาหนะ">งานยานพาหนะ</option>
                    <option value="งานสนับสนุนทั่วไป">งานสนับสนุนทั่วไป</option>
                  </select>
                </div>

                {/* ผู้ขอเบิก */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    ผู้ขอเบิก
                  </label>
                  <select
                    value={materialForm.requesterName || ''}
                    onChange={(e) =>
                      setMaterialForm({ ...materialForm, requesterName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  >
                    <option value="">-- เลือกผู้ขอเบิก --</option>
                    {members.map((mem) => (
                      <option key={mem.id} value={mem.name}>
                        {mem.name} ({mem.position})
                      </option>
                    ))}
                  </select>
                </div>

                {/* จำนวนรับเข้า */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    จำนวนรับเข้า
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={materialForm.receiveQty ?? 0}
                    onChange={(e) => {
                      const rec = Math.max(0, parseInt(e.target.value) || 0);
                      const pay = Number(materialForm.actualPayoutQty || 0);
                      setMaterialForm({
                        ...materialForm,
                        receiveQty: rec,
                        stock: Math.max(0, rec - pay),
                      });
                    }}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                {/* จำนวนขอเบิก */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    จำนวนขอเบิก
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={materialForm.requestQty ?? 0}
                    onChange={(e) =>
                      setMaterialForm({
                        ...materialForm,
                        requestQty: Math.max(0, parseInt(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                {/* จำนวนจ่ายจริง */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    จำนวนจ่ายจริง
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={materialForm.actualPayoutQty ?? 0}
                    onChange={(e) => {
                      const pay = Math.max(0, parseInt(e.target.value) || 0);
                      const rec = Number(materialForm.receiveQty || 0);
                      setMaterialForm({
                        ...materialForm,
                        actualPayoutQty: pay,
                        stock: Math.max(0, rec - pay),
                      });
                    }}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                {/* จำนวนคงเหลือ (Calculated Auto) */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    จำนวนคงเหลือ (คำนวณอัตโนมัติ)
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={
                      Number(materialForm.receiveQty || 0) -
                      Number(materialForm.actualPayoutQty || 0)
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-xs font-black text-[#0066FF] outline-none cursor-not-allowed"
                  />
                </div>

                {/* เกณฑ์เตือนสั่งซื้อ */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    เกณฑ์เตือนสั่งซื้อ (Min Alert)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={materialForm.minAlertQty ?? 5}
                    onChange={(e) =>
                      setMaterialForm({
                        ...materialForm,
                        minAlertQty: Math.max(1, parseInt(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* คำอธิบาย */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  คำอธิบายเพิ่มเติม
                </label>
                <textarea
                  rows={2}
                  value={materialForm.description || ''}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, description: e.target.value })
                  }
                  placeholder="รายละเอียดการใช้งาน หรือหมายเหตุการเบิก..."
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              {/* Green Save Button ("บันทึกข้อมูล" สีเขียว) */}
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="submit"
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-emerald-100 flex items-center gap-2"
                >
                  💾 บันทึกข้อมูลวัสดุ
                </button>
              </div>
            </form>
          </div>

          {/* Table of Materials with Edit Capabilities */}
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-serif font-black text-gray-900">
                  รายการวัสดุในระบบทั้งหมด ({materials.length} รายการ)
                </h3>
                <p className="text-xs text-gray-400">
                  สามารถกดปุ่ม "แก้ไข" เพื่อดึงข้อมูลมาปรับปรุงในฟอร์มด้านบน
                </p>
              </div>

              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="🔍 ค้นหาชื่อวัสดุ..."
                  value={selectedMaterialSearch}
                  onChange={(e) => setSelectedMaterialSearch(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/50 text-gray-500 font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">รหัส / วัสดุ</th>
                    <th className="py-3 px-3">หมวดหมู่</th>
                    <th className="py-3 px-3 text-right">รับเข้า</th>
                    <th className="py-3 px-3 text-right">ขอเบิก</th>
                    <th className="py-3 px-3 text-right">จ่ายจริง</th>
                    <th className="py-3 px-3 text-right">คงเหลือ</th>
                    <th className="py-3 px-3">ผู้ขอเบิก</th>
                    <th className="py-3 px-3 text-center">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {materials
                    .filter((m) =>
                      m.name.toLowerCase().includes(selectedMaterialSearch.toLowerCase())
                    )
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="py-3 px-3">
                          <div>
                            <div className="font-bold text-gray-900">{item.name}</div>
                            <div className="text-[10px] text-gray-400">{item.id}</div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-gray-600">{item.category}</td>
                        <td className="py-3 px-3 text-right font-semibold text-gray-700">
                          {item.receiveQty}
                        </td>
                        <td className="py-3 px-3 text-right text-gray-600">
                          {item.requestQty}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-indigo-600">
                          {item.actualPayoutQty}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span
                            className={`font-black ${
                              item.stock === 0
                                ? 'text-rose-600'
                                : item.stock <= item.minAlertQty
                                ? 'text-amber-600'
                                : 'text-emerald-600'
                            }`}
                          >
                            {item.stock}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-gray-600">
                          {item.requesterName || '-'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleEditMaterialClick(item)}
                              className="px-2.5 py-1 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg font-bold text-[11px] transition-all"
                              title="แก้ไขข้อมูล"
                            >
                              ✏️ แก้ไข
                            </button>
                            <button
                              onClick={() => {
                                Swal.fire({
                                  title: 'ยืนยันลบรายการ?',
                                  text: `ต้องการลบ ${item.name} ออกจากระบบหรือไม่?`,
                                  icon: 'warning',
                                  showCancelButton: true,
                                  confirmButtonText: 'ลบข้อมูล',
                                  cancelButtonText: 'ยกเลิก',
                                  confirmButtonColor: '#EF4444',
                                }).then((res) => {
                                  if (res.isConfirmed) {
                                    onDeleteMaterial(item.id);
                                    Swal.fire('ลบสำเร็จ', 'ลบวัสดุเรียบร้อยแล้ว', 'success');
                                  }
                                });
                              }}
                              className="px-2 py-1 bg-gray-100 text-gray-500 hover:bg-rose-50 hover:text-rose-600 rounded-lg font-bold text-[11px] transition-all"
                              title="ลบ"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 2: MEMBERS MANAGEMENT */}
      {activeAdminTab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Member Form */}
          <div className="bg-white rounded-3xl p-6 shadow-xs border border-gray-100 self-start">
            <h3 className="text-lg font-serif font-black text-gray-900 mb-1">
              {editingMemberId ? '✏️ แก้ไขข้อมูลสมาชิก' : '👤 เพิ่มสมาชิกผู้ขอเบิก'}
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              เพิ่มรายชื่อสมาชิกและคำนวณจำนวนการขอเบิกอัตโนมัติ
            </p>

            <form onSubmit={handleMemberSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={memberForm.name || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  placeholder="เช่น สมชาย สายซ่อม"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  ตำแหน่ง <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={memberForm.position || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, position: e.target.value })}
                  placeholder="เช่น หัวหน้าทีมช่าง, เจ้าหน้าที่ไอที"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-gray-700">
                    หน่วยงาน <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomDepartment(!isCustomDepartment)}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    {isCustomDepartment ? '📋 เลือกจากรายการมาตรฐาน' : '✏️ พิมพ์ชื่อหน่วยงานเอง'}
                  </button>
                </div>

                {isCustomDepartment ? (
                  <input
                    type="text"
                    value={memberForm.department || ''}
                    onChange={(e) => setMemberForm({ ...memberForm, department: e.target.value })}
                    placeholder="กรอกชื่อหน่วยงาน..."
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500 font-bold text-gray-800"
                    required
                  />
                ) : (
                  <select
                    value={memberForm.department || PRESET_DEPARTMENTS[0]}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'CUSTOM') {
                        setIsCustomDepartment(true);
                        setMemberForm({ ...memberForm, department: '' });
                      } else {
                        setMemberForm({ ...memberForm, department: val });
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500 font-bold text-gray-800"
                  >
                    {PRESET_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                    <option value="CUSTOM">➕ กรอกชื่อหน่วยงานอื่น ๆ (พิมพ์เอง)</option>
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  รูปไอคอนประจําตัว
                </label>
                <select
                  value={memberForm.avatar || '👨‍💼'}
                  onChange={(e) => setMemberForm({ ...memberForm, avatar: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500"
                >
                  <option value="👨‍🔧">👨‍🔧 นายช่างบริการ</option>
                  <option value="👩‍💻">👩‍💻 เจ้าหน้าที่ไอที</option>
                  <option value="👨‍💼">👨‍💼 ผู้จัดการ / หัวหน้างาน</option>
                  <option value="👩‍🌾">👩‍🌾 แม่บ้าน / บริการสถานที่</option>
                  <option value="👷‍♂️">👷‍♂️ วิศวกรอาคาร</option>
                </select>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#0066FF] hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-blue-100"
                >
                  💾 บันทึกข้อมูลสมาชิก
                </button>
                {editingMemberId && (
                  <button
                    type="button"
                    onClick={() => {
                      setMemberForm({
                        name: '',
                        position: '',
                        department: PRESET_DEPARTMENTS[0] || 'ประจำงานอาคารสถานที่',
                        avatar: '👨‍💼',
                      });
                      setEditingMemberId(null);
                    }}
                    className="px-3 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold"
                  >
                    ยกเลิก
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Members Table */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-xs border border-gray-100 space-y-4">
            <h3 className="text-lg font-serif font-black text-gray-900">
              ตารางแสดงรายชื่อสมาชิกผู้ขอเบิก
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/50 text-gray-500 font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">สมาชิก</th>
                    <th className="py-3 px-3">ตำแหน่ง / หน่วยงาน</th>
                    <th className="py-3 px-3 text-right">ยอดเบิกสะสม (รายการ)</th>
                    <th className="py-3 px-3 text-center">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {members.map((mem) => (
                    <tr key={mem.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{mem.avatar || '👨‍💼'}</span>
                          <div>
                            <div className="font-bold text-gray-900">{mem.name}</div>
                            <div className="text-[10px] text-gray-400">{mem.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-gray-800">{mem.position}</div>
                        <div className="text-[10px] text-gray-400">{mem.department}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-blue-600 text-sm">
                        {mem.totalRequisitions} รายการ
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setMemberForm({
                                name: mem.name,
                                position: mem.position,
                                department: mem.department,
                                avatar: mem.avatar,
                              });
                              setEditingMemberId(mem.id);
                            }}
                            className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg font-bold text-[11px]"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => {
                              Swal.fire({
                                title: 'ยืนยันลบสมาชิก?',
                                text: `ต้องการลบคุณ ${mem.name} หรือไม่?`,
                                icon: 'warning',
                                showCancelButton: true,
                                confirmButtonText: 'ลบ',
                                cancelButtonText: 'ยกเลิก',
                                confirmButtonColor: '#EF4444',
                              }).then((res) => {
                                if (res.isConfirmed) {
                                  onDeleteMember(mem.id);
                                  Swal.fire('ลบสำเร็จ', 'ลบรายชื่อสมาชิกเรียบร้อยแล้ว', 'success');
                                }
                              });
                            }}
                            className="px-2 py-1 bg-gray-100 text-gray-500 hover:text-rose-600 rounded-lg font-bold text-[11px]"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 3: SYSTEM SETTINGS */}
      {activeAdminTab === 'settings' && (
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 max-w-2xl mx-auto space-y-6">
          <div>
            <h3 className="text-xl font-serif font-black text-gray-900 mb-1">
              ⚙️ ตั้งค่าระบบและเชื่อมต่อ Google Sheets
            </h3>
            <p className="text-xs text-gray-400">
              แก้ไขชื่อระบบ เปลี่ยนรหัสผ่าน Admin และตั้งค่า URL สำหรับเชื่อมโยงกับ Google Sheets
            </p>
          </div>

          <form onSubmit={handleSettingsSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                ตั้งชื่อระบบ (System Title)
              </label>
              <input
                type="text"
                value={settingsForm.systemTitle}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, systemTitle: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                แก้ไขรหัส Admin (Password)
              </label>
              <input
                type="text"
                value={settingsForm.adminPassword}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, adminPassword: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:border-blue-500 outline-none"
                required
              />
              <p className="text-[10px] text-gray-400 mt-1">
                รหัสผ่านเริ่มต้นคือ 1234
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                รายชื่อผู้ดูแลระบบ (Admin Email Access)
              </label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newAdminEmailInput}
                    onChange={(e) => setNewAdminEmailInput(e.target.value)}
                    placeholder="กรอกอีเมลผู้ดูแลระบบคนใหม่ เช่น inewinlike@gmail.com"
                    className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono focus:bg-white focus:border-blue-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newAdminEmailInput || !newAdminEmailInput.includes('@')) {
                        Swal.fire('ข้อผิดพลาด', 'กรุณากรอกรูปแบบอีเมลให้ถูกต้อง', 'warning');
                        return;
                      }
                      const currentList = settingsForm.adminEmails || [
                        'fongbeertrdms30@gmail.com',
                        'inewinlike@gmail.com',
                      ];
                      if (currentList.includes(newAdminEmailInput)) {
                        Swal.fire('แจ้งเตือน', 'อีเมลนี้มีอยู่ในสิทธิ์แอดมินแล้ว', 'info');
                        return;
                      }
                      const updated = [...currentList, newAdminEmailInput];
                      setSettingsForm({ ...settingsForm, adminEmails: updated });
                      setNewAdminEmailInput('');
                      Swal.fire('สำเร็จ', `เพิ่ม ${newAdminEmailInput} เป็นผู้ดูแลระบบเรียบร้อย`, 'success');
                    }}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                  >
                    ➕ เพิ่มแอดมิน
                  </button>
                </div>

                <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                  {(
                    settingsForm.adminEmails || ['fongbeertrdms30@gmail.com', 'inewinlike@gmail.com']
                  ).map((emailItem) => (
                    <div
                      key={emailItem}
                      className="flex items-center justify-between p-2 bg-white rounded-xl border border-gray-100 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span className="font-mono font-bold text-gray-800">{emailItem}</span>
                        {emailItem === 'inewinlike@gmail.com' && (
                          <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md font-bold">
                            ผู้ดูแลระบบร่วม
                          </span>
                        )}
                        {emailItem === 'fongbeertrdms30@gmail.com' && (
                          <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-md font-bold">
                            ผู้ดูแลระบบหลัก
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const currentList = settingsForm.adminEmails || [
                            'fongbeertrdms30@gmail.com',
                            'inewinlike@gmail.com',
                          ];
                          if (currentList.length <= 1) {
                            Swal.fire('ข้อผิดพลาด', 'ต้องมีผู้ดูแลระบบอย่างน้อย 1 ท่าน', 'warning');
                            return;
                          }
                          const updated = currentList.filter((e) => e !== emailItem);
                          setSettingsForm({ ...settingsForm, adminEmails: updated });
                        }}
                        className="text-gray-400 hover:text-rose-600 font-bold px-1"
                        title="ลบสิทธิ์แอดมิน"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Google Sheets Web App URL
              </label>
              <input
                type="url"
                value={settingsForm.googleSheetsUrl}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, googleSheetsUrl: e.target.value })
                }
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono focus:bg-white focus:border-blue-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">
                URL Google Apps Script ที่ Deploy เป็น Web App (Access: Anyone)
              </p>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 bg-[#0066FF] hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-blue-100"
              >
                💾 บันทึกการตั้งค่า
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
