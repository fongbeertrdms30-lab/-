import React, { useState, useMemo } from 'react';
import Swal from 'sweetalert2';
import { MaterialItem, Member, Transaction } from '../types/inventory';

interface PosViewProps {
  materials: MaterialItem[];
  members: Member[];
  onConfirmPayout: (payoutData: {
    member: Member;
    cartItems: { material: MaterialItem; qty: number }[];
    receivedQtyInput: number;
    jobType: string;
    note: string;
  }) => Promise<void>;
}

export const PosView: React.FC<PosViewProps> = ({
  materials,
  members,
  onConfirmPayout,
}) => {
  // Member selection search
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id || '');
  const [memberSearchQuery, setMemberSearchQuery] = useState<string>('');

  // Item Filter & Search
  const [itemSearchQuery, setItemSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด');

  // Cart State: materialId -> qty requested
  const [cart, setCart] = useState<{ [materialId: string]: number }>({});

  // Input for "จำนวนวัสดุที่รับมา"
  const [receivedMaterialInput, setReceivedMaterialInput] = useState<number>(10);
  const [jobType, setJobType] = useState<string>('งานอาคารสถานที่');
  const [note, setNote] = useState<string>('');

  // Member Search Filter
  const filteredMembers = useMemo(() => {
    if (!memberSearchQuery.trim()) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
        m.position.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
        m.department?.toLowerCase().includes(memberSearchQuery.toLowerCase())
    );
  }, [members, memberSearchQuery]);

  const selectedMember = useMemo(() => {
    return members.find((m) => m.id === selectedMemberId) || members[0];
  }, [members, selectedMemberId]);

  // Available Categories
  const categories = useMemo(() => {
    const set = new Set(materials.map((m) => m.category));
    return ['ทั้งหมด', ...Array.from(set)];
  }, [materials]);

  // Filtered Materials
  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      const matchCat = selectedCategory === 'ทั้งหมด' || m.category === selectedCategory;
      const matchSearch =
        m.name.toLowerCase().includes(itemSearchQuery.toLowerCase()) ||
        m.id.toLowerCase().includes(itemSearchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [materials, selectedCategory, itemSearchQuery]);

  // Cart Items Array & Totals
  const cartList = useMemo(() => {
    const list: { material: MaterialItem; qty: number; totalPrice: number }[] = [];
    Object.entries(cart).forEach(([matId, qty]) => {
      const itemQty = Number(qty) || 0;
      if (itemQty > 0) {
        const mat = materials.find((m) => m.id === matId);
        if (mat) {
          list.push({
            material: mat,
            qty: itemQty,
            totalPrice: itemQty * (mat.unitPrice || 0),
          });
        }
      }
    });
    return list;
  }, [cart, materials]);

  const totalCartQty = useMemo(() => {
    return cartList.reduce((sum, item) => sum + item.qty, 0);
  }, [cartList]);

  const totalCartPrice = useMemo(() => {
    return cartList.reduce((sum, item) => sum + item.totalPrice, 0);
  }, [cartList]);

  // Auto calculate "วัสดุที่เหลือ"
  const remainingMaterialBalance = useMemo(() => {
    const rem = (Number(receivedMaterialInput) || 0) - totalCartQty;
    return rem >= 0 ? rem : 0;
  }, [receivedMaterialInput, totalCartQty]);

  // Add item quantity to cart
  const handleAddToCart = (mat: MaterialItem) => {
    if (mat.stock <= 0) {
      Swal.fire({
        icon: 'error',
        title: 'วัสดุหมดสต็อก!',
        text: `ไม่สามารถเลือก ${mat.name} ได้เนื่องจากยอดคงเหลือ = 0`,
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    const currentQty = cart[mat.id] || 0;
    if (currentQty >= mat.stock) {
      Swal.fire({
        icon: 'warning',
        title: 'เกินจำนวนในสต็อก',
        text: `มีอยู่ในสต็อกเพียง ${mat.stock} ชิ้น`,
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    setCart({
      ...cart,
      [mat.id]: currentQty + 1,
    });
  };

  const handleUpdateCartQty = (matId: string, newQty: number) => {
    const mat = materials.find((m) => m.id === matId);
    if (!mat) return;

    if (newQty <= 0) {
      const nextCart = { ...cart };
      delete nextCart[matId];
      setCart(nextCart);
      return;
    }

    if (newQty > mat.stock) {
      Swal.fire({
        icon: 'warning',
        title: 'เกินจำนวนในสต็อก',
        text: `มีอยู่ในสต็อกเพียง ${mat.stock} ชิ้น`,
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    setCart({
      ...cart,
      [matId]: newQty,
    });
  };

  // Confirm Payout ("ยืนยันจ่าย" Green Button)
  const handleConfirmPayout = async () => {
    if (!selectedMember) {
      Swal.fire('ข้อผิดพลาด', 'กรุณาเลือกสมาชิกผู้เบิกก่อนทำรายการ', 'warning');
      return;
    }

    if (cartList.length === 0) {
      Swal.fire('ข้อผิดพลาด', 'กรุณาเลือกรายการสินค้าอย่างน้อย 1 ชิ้น', 'warning');
      return;
    }

    const confirmResult = await Swal.fire({
      title: '📦 ยืนยันการเบิกจ่ายสินค้า?',
      html: `
        <div class="text-left text-xs space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-200">
          <div><b>ผู้ขอเบิก:</b> ${selectedMember.name} (${selectedMember.position})</div>
          <div><b>จำนวนรายการ:</b> ${cartList.length} รายการ (${totalCartQty} ชิ้น)</div>
          <div><b>วัสดุที่รับมา:</b> ${receivedMaterialInput} ชิ้น</div>
          <div><b>วัสดุที่เหลือ:</b> <span class="text-blue-600 font-bold">${remainingMaterialBalance} ชิ้น</span></div>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: '✅ ยืนยันจ่ายและตัดสต็อก',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#10B981',
      cancelButtonColor: '#6B7280',
    });

    if (confirmResult.isConfirmed) {
      Swal.fire({
        title: 'กำลังบันทึกข้อมูลและตัดสต็อก...',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      await onConfirmPayout({
        member: selectedMember,
        cartItems: cartList,
        receivedQtyInput: Number(receivedMaterialInput) || 0,
        jobType,
        note,
      });

      setCart({});
      setNote('');

      Swal.fire({
        icon: 'success',
        title: 'จ่ายสินค้าสำเร็จ!',
        text: 'ตัดสต็อกสินค้าและบันทึกประวัติลง Google Sheets เรียบร้อยแล้ว',
        timer: 2000,
        showConfirmButton: false,
      });
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Header Row: Member Selection Box (Search box) */}
      <div className="bg-white rounded-3xl p-6 shadow-xs border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-serif font-black text-gray-900 flex items-center gap-2">
              <span>👤</span> เลือกสมาชิกผู้เบิกสินค้า ( Member Selector )
            </h3>
            <p className="text-xs text-gray-400">
              ค้นหาและเลือกสมาชิกเพื่อบันทึกประวัติและคำนวณยอดการเบิกจ่าย
            </p>
          </div>

          {/* Member Search input */}
          <div className="w-full md:w-80 relative">
            <input
              type="text"
              placeholder="🔍 ค้นหาชื่อ/ตำแหน่งสมาชิก..."
              value={memberSearchQuery}
              onChange={(e) => setMemberSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500 transition-all"
            />
          </div>
        </div>

        {/* Member Cards Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-4">
          {filteredMembers.map((mem) => {
            const isSelected = selectedMemberId === mem.id;
            return (
              <div
                key={mem.id}
                onClick={() => setSelectedMemberId(mem.id)}
                className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center gap-2.5 ${
                  isSelected
                    ? 'border-[#0066FF] bg-blue-50/60 shadow-xs ring-2 ring-blue-500/20'
                    : 'border-gray-100 bg-gray-50/40 hover:bg-gray-100/60'
                }`}
              >
                <span className="text-2xl">{mem.avatar || '👨‍💼'}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-gray-900 truncate">{mem.name}</div>
                  <div className="text-[10px] text-gray-400 truncate">{mem.position}</div>
                </div>
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-[#0066FF] shrink-0"></span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* POS Main Grid: Items Selector (Left 2 cols) vs Cart Summary (Right 1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Material Catalog */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-serif font-black text-gray-900">
                📦 รายการสินค้าและวัสดุในคลัง
              </h3>
              <p className="text-xs text-gray-400">
                คลิกเลือกรายการเพื่อเพิ่มลงในรายการเบิกจ่าย
              </p>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[#0066FF] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Search box for Catalog */}
          <div>
            <input
              type="text"
              placeholder="🔍 ค้นหาชื่อวัสดุ หรือ รหัสสินค้า..."
              value={itemSearchQuery}
              onChange={(e) => setItemSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500"
            />
          </div>

          {/* Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {filteredMaterials.map((mat) => {
              const inCartQty = cart[mat.id] || 0;
              const isOutOfStock = mat.stock <= 0;

              return (
                <div
                  key={mat.id}
                  onClick={() => !isOutOfStock && handleAddToCart(mat)}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between group relative ${
                    isOutOfStock
                      ? 'border-rose-100 bg-rose-50/20 opacity-60 cursor-not-allowed'
                      : inCartQty > 0
                      ? 'border-blue-500 bg-blue-50/20 shadow-xs cursor-pointer'
                      : 'border-gray-100 bg-white hover:border-blue-200 hover:shadow-xs cursor-pointer'
                  }`}
                >
                  {inCartQty > 0 && (
                    <span className="absolute top-3 right-3 bg-[#0066FF] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                      เลือกแล้ว {inCartQty}
                    </span>
                  )}

                  <div>
                    <div className="mb-2">
                      <div className="text-xs font-bold text-gray-900 line-clamp-1">
                        {mat.name}
                      </div>
                      <div className="text-[10px] text-gray-400">{mat.id} • {mat.category}</div>
                    </div>

                    <div className="text-[11px] text-gray-500 line-clamp-1 mb-3">
                      {mat.description || 'ไม่มีคำอธิบาย'}
                    </div>
                  </div>

                  <div className="flex justify-between items-end pt-2 border-t border-gray-100">
                    <div>
                      <div className="text-[10px] text-gray-400">คงเหลือในสต็อก</div>
                      <div
                        className={`text-sm font-black ${
                          mat.stock === 0
                            ? 'text-rose-600'
                            : mat.stock <= mat.minAlertQty
                            ? 'text-amber-600'
                            : 'text-gray-900'
                        }`}
                      >
                        {mat.stock} ชิ้น
                      </div>
                    </div>

                    <div className="text-right">
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                          isOutOfStock
                            ? 'bg-rose-100 text-rose-500'
                            : 'bg-blue-50 text-blue-600 group-hover:bg-[#0066FF] group-hover:text-white'
                        }`}
                      >
                        {isOutOfStock ? 'หมดสต็อก' : '➕ เลือกรายการ'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Checkout & Calculations */}
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="pb-4 border-b border-gray-100">
              <h3 className="text-lg font-serif font-black text-gray-900 flex items-center justify-between">
                <span>🛒 รายการสรุปขอเบิก</span>
                <span className="text-xs font-bold px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full">
                  {cartList.length} รายการ
                </span>
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                ผู้ขอเบิก: <span className="font-bold text-gray-900">{selectedMember?.name}</span>
              </p>
            </div>

            {/* Selected Cart Items Table */}
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {cartList.map(({ material, qty }) => (
                <div
                  key={material.id}
                  className="p-3 bg-gray-50 rounded-2xl flex items-center justify-between text-xs gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 truncate">{material.name}</div>
                    <div className="text-[10px] text-gray-400">
                      จำนวนเบิก: {qty} ชิ้น
                    </div>
                  </div>

                  {/* Quantity Counter +/- */}
                  <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-2 py-1">
                    <button
                      onClick={() => handleUpdateCartQty(material.id, qty - 1)}
                      className="w-5 h-5 rounded-md hover:bg-gray-100 flex items-center justify-center font-bold text-gray-600"
                    >
                      -
                    </button>
                    <span className="font-bold text-gray-900 w-5 text-center">{qty}</span>
                    <button
                      onClick={() => handleUpdateCartQty(material.id, qty + 1)}
                      className="w-5 h-5 rounded-md hover:bg-gray-100 flex items-center justify-center font-bold text-gray-600"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              {cartList.length === 0 && (
                <div className="py-8 text-center text-gray-400 text-xs">
                  ยังไม่ได้เลือกรายการวัสดุ<br />
                  กรุณาคลิกเลือกสินค้าจากคลังด้านซ้าย
                </div>
              )}
            </div>

            {/* Calculation Inputs */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  ประเภทงานบริการ
                </label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white"
                >
                  <option value="งานอาคารสถานที่">งานอาคารสถานที่</option>
                  <option value="งานสาธารณูปโภค">งานสาธารณูปโภค</option>
                  <option value="งานรักษาความปลอดภัย">งานรักษาความปลอดภัย</option>
                  <option value="งานยานพาหนะ">งานยานพาหนะ</option>
                  <option value="งานสนับสนุนทั่วไป">งานสนับสนุนทั่วไป</option>
                </select>
              </div>

              {/* Input: จำนวนวัสดุที่รับมา */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  จำนวนวัสดุที่รับมา (Input)
                </label>
                <input
                  type="number"
                  min="0"
                  value={receivedMaterialInput}
                  onChange={(e) => setReceivedMaterialInput(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="กรอกจำนวนวัสดุที่รับมา..."
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              {/* Auto Calculated: วัสดุที่เหลือ */}
              <div className="p-3 bg-blue-50/60 rounded-2xl border border-blue-100 flex justify-between items-center text-xs">
                <span className="font-bold text-blue-900">
                  วัสดุที่เหลือ (คำนวณให้อัตโนมัติ):
                </span>
                <span className="text-base font-black text-[#0066FF]">
                  {remainingMaterialBalance} ชิ้น
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  หมายเหตุเพิ่มเติม
                </label>
                <input
                  type="text"
                  placeholder="เช่น ใช้กับอาคาร A ชั้น 2..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Checkout Totals & "ยืนยันจ่าย" Green Button */}
          <div className="pt-4 border-t border-gray-100 space-y-3">
            <div className="flex justify-between items-center text-xs text-gray-500">
              <span className="font-bold">รวมทั้งสิ้น:</span>
              <span className="text-lg font-black text-gray-900">
                {totalCartQty} ชิ้น ({cartList.length} รายการ)
              </span>
            </div>

            <button
              onClick={handleConfirmPayout}
              disabled={cartList.length === 0}
              className={`w-full py-3.5 rounded-xl font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 ${
                cartList.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100 cursor-pointer'
                  : 'bg-gray-200 text-gray-400 shadow-none cursor-not-allowed'
              }`}
            >
              ✅ ยืนยันจ่ายและตัดสต็อกสินค้า
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
