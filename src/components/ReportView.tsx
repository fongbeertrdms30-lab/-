import React, { useState, useMemo } from 'react';
import Swal from 'sweetalert2';
import { MaterialItem, Transaction } from '../types/inventory';
import { exportToExcel, exportToCSV, exportToPDF } from '../services/exportService';

interface ReportViewProps {
  materials: MaterialItem[];
  transactions: Transaction[];
}

export const ReportView: React.FC<ReportViewProps> = ({
  materials,
  transactions,
}) => {
  // Filters State
  const [timeFilter, setTimeFilter] = useState<'ALL' | 'DAY' | 'WEEK' | 'MONTH' | 'CUSTOM'>('MONTH');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('ALL');

  // Available Categories list
  const availableCategories = useMemo(() => {
    const defaultCats = [
      'วัสดุก่อสร้าง',
      'วัสดุไฟฟ้า',
      'วัสดุประปา',
      'วัสดุทำความสะอาด',
      'วัสดุสวนและภูมิทัศน์',
      'วัสดุเครื่องปรับอากาศ',
    ];
    const itemCats = materials.map((m) => m.category).filter(Boolean);
    return Array.from(new Set([...defaultCats, ...itemCats]));
  }, [materials]);

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 86400000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return transactions.filter((t) => {
      const txDate = new Date(t.timestamp);

      // Date Range Filter
      if (timeFilter === 'DAY' && txDate < dayStart) return false;
      if (timeFilter === 'WEEK' && txDate < weekStart) return false;
      if (timeFilter === 'MONTH' && txDate < monthStart) return false;
      if (timeFilter === 'CUSTOM') {
        if (startDate) {
          const s = new Date(startDate);
          s.setHours(0, 0, 0, 0);
          if (txDate < s) return false;
        }
        if (endDate) {
          const e = new Date(endDate);
          e.setHours(23, 59, 59, 999);
          if (txDate > e) return false;
        }
      }

      // Category Filter
      if (selectedCategory !== 'ALL') {
        const mat = materials.find((m) => m.id === t.materialId || m.name === t.materialName);
        if (mat && mat.category !== selectedCategory) return false;
      }

      // Material Filter
      if (selectedMaterialId !== 'ALL' && t.materialId !== selectedMaterialId) return false;

      return true;
    });
  }, [transactions, timeFilter, startDate, endDate, selectedCategory, selectedMaterialId, materials]);

  // Helper text for current date range filter
  const dateRangeLabel = useMemo(() => {
    if (timeFilter === 'DAY') return 'วันนี้';
    if (timeFilter === 'WEEK') return '7 วันล่าสุด';
    if (timeFilter === 'MONTH') return 'เดือนนี้';
    if (timeFilter === 'CUSTOM') {
      if (startDate && endDate) return `${startDate} ถึง ${endDate}`;
      if (startDate) return `ตั้งเเต่ ${startDate}`;
      if (endDate) return `ถึง ${endDate}`;
      return 'กำหนดช่วงวันเอง';
    }
    return 'ข้อมูลทั้งหมด';
  }, [timeFilter, startDate, endDate]);

  // Report Summary Statistics
  const reportStats = useMemo(() => {
    let totalReceiveQty = 0;
    let totalReceiveValue = 0;
    let totalIssueQty = 0;
    let totalIssueValue = 0;

    filteredTransactions.forEach((t) => {
      if (t.type === 'RECEIVE') {
        totalReceiveQty += t.actualPayoutQty;
        totalReceiveValue += (t.totalPrice || 0);
      } else {
        totalIssueQty += t.actualPayoutQty;
        totalIssueValue += (t.totalPrice || 0);
      }
    });

    return {
      totalReceiveQty,
      totalReceiveValue,
      totalIssueQty,
      totalIssueValue,
      txCount: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  // Top 5 Most Requested Materials (5 อันดับ วัสดุที่มีการเบิกมากที่สุด)
  const top5RequestedMaterials = useMemo(() => {
    const matMap: { [matName: string]: { qty: number; value: number; icon: string; category: string } } = {};

    transactions
      .filter((t) => t.type === 'ISSUE')
      .forEach((t) => {
        const mat = materials.find((m) => m.id === t.materialId || m.name === t.materialName);
        const icon: string = (mat && mat.icon) ? mat.icon : '📦';
        const category: string = (mat && mat.category) ? String(mat.category) : 'ทั่วไป';

        if (!matMap[t.materialName]) {
          matMap[t.materialName] = { qty: 0, value: 0, icon, category };
        }
        matMap[t.materialName].qty += t.actualPayoutQty;
        matMap[t.materialName].value += (t.totalPrice || 0);
      });

    const sorted = Object.entries(matMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const maxQty = sorted[0]?.qty || 1;

    return sorted.map((item) => ({
      ...item,
      percentage: Math.min(100, Math.round((item.qty / maxQty) * 100)),
    }));
  }, [transactions, materials]);

  // Downloads Handlers
  const handleDownloadPDF = () => {
    if (filteredTransactions.length === 0) {
      Swal.fire('ไม่มีข้อมูล', 'ไม่มีรายการเบิกจ่ายตรงตามช่วงวันที่และหมวดหมู่ที่เลือก', 'info');
      return;
    }
    exportToPDF(
      filteredTransactions,
      materials,
      'รายงานสรุปการรับเข้าเเละเบิกจ่าย',
      {
        dateRangeStr: dateRangeLabel,
        categoryStr: selectedCategory === 'ALL' ? 'ทุกหมวดหมู่' : selectedCategory,
      }
    );
  };

  const handleDownloadExcel = () => {
    if (filteredTransactions.length === 0) {
      Swal.fire('ไม่มีข้อมูล', 'ไม่มีรายการเบิกจ่ายในช่วงเวลาที่เลือก', 'info');
      return;
    }
    exportToExcel(filteredTransactions, materials, 'รายงานการรับเข้าเเละเบิกจ่าย');
  };

  const handleDownloadCSV = () => {
    if (filteredTransactions.length === 0) {
      Swal.fire('ไม่มีข้อมูล', 'ไม่มีรายการเบิกจ่ายในช่วงเวลาที่เลือก', 'info');
      return;
    }
    exportToCSV(filteredTransactions, 'รายงานการรับเข้าเเละเบิกจ่าย');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Filters Bar */}
      <div className="bg-white rounded-3xl p-6 shadow-xs border border-gray-100 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-serif font-black text-gray-900">
              📊 รายงานสรุปยอดการรับเข้าเเละเบิกจ่าย
            </h3>
            <p className="text-xs text-gray-400">
              เลือกช่วงวันที่ หมวดหมู่วัสดุ และชนิดวัสดุที่ต้องการก่อนดาวน์โหลดรายงาน PDF
            </p>
          </div>

          {/* Time Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1.5 rounded-2xl self-start md:self-auto">
            <button
              onClick={() => setTimeFilter('DAY')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeFilter === 'DAY'
                  ? 'bg-white text-[#0066FF] shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              📅 รายวัน
            </button>
            <button
              onClick={() => setTimeFilter('WEEK')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeFilter === 'WEEK'
                  ? 'bg-white text-[#0066FF] shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              📆 รายสัปดาห์
            </button>
            <button
              onClick={() => setTimeFilter('MONTH')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeFilter === 'MONTH'
                  ? 'bg-white text-[#0066FF] shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              🗓️ รายเดือน
            </button>
            <button
              onClick={() => setTimeFilter('CUSTOM')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeFilter === 'CUSTOM'
                  ? 'bg-white text-[#0066FF] shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              📆 กำหนดช่วงวัน
            </button>
            <button
              onClick={() => setTimeFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeFilter === 'ALL'
                  ? 'bg-white text-[#0066FF] shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              🌐 ทั้งหมด
            </button>
          </div>
        </div>

        {/* Custom Date Inputs if CUSTOM selected */}
        {timeFilter === 'CUSTOM' && (
          <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                📅 วันเริ่มค้นหา (Start Date)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                📅 วันสิ้นสุด (End Date)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>
        )}

        {/* Filters Selectors: Category & Specific Material */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {/* Category Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              🏷️ เลือกหมวดหมู่วัสดุ (Category)
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500 font-semibold text-gray-800"
            >
              <option value="ALL">📦 ทุกหมวดหมู่วัสดุ</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  📁 {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Specific Material Item Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              🔍 เลือกดูตามชนิดวัสดุ
            </label>
            <select
              value={selectedMaterialId}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-500"
            >
              <option value="ALL">📦 วัสดุทั้งหมด ({materials.length} รายการ)</option>
              {materials
                .filter((m) => selectedCategory === 'ALL' || m.category === selectedCategory)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.icon} {m.name} ({m.category})
                  </option>
                ))}
            </select>
          </div>

          {/* Filter Stats & PDF Download Action */}
          <div className="flex flex-col justify-center gap-2 bg-gray-50/80 p-3 rounded-2xl border border-gray-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">ช่วงเวลา: <strong className="text-gray-900">{dateRangeLabel}</strong></span>
              <span className="text-gray-500">พบ: <strong className="text-blue-600 font-black">{reportStats.txCount}</strong> รายการ</span>
            </div>
            <button
              onClick={handleDownloadPDF}
              className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2"
            >
              📄 ดาวน์โหลด PDF รายงานสรุป
            </button>
          </div>
        </div>
      </div>

      {/* Top 5 Most Requested Materials Section */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 space-y-4">
        <h3 className="text-lg font-serif font-black text-gray-900 flex items-center gap-2">
          <span>🔥</span> 5 อันดับ วัสดุที่มีการเบิกมากที่สุด
        </h3>

        <div className="space-y-3">
          {top5RequestedMaterials.map((item, idx) => (
            <div key={item.name} className="p-3.5 bg-gray-50/70 rounded-2xl border border-gray-100 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2.5 font-bold text-gray-900">
                  <span className="w-6 h-6 rounded-lg bg-[#0066FF] text-white flex items-center justify-center text-xs font-black">
                    {idx + 1}
                  </span>
                  <span className="text-xl">{item.icon}</span>
                  <span>{item.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-black text-blue-600 text-sm">
                    {item.qty} ชิ้น
                  </span>{' '}
                  <span className="text-gray-400 text-[10px]">(฿{item.value.toLocaleString()})</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#0066FF] h-full rounded-full transition-all duration-500"
                  style={{ width: `${item.percentage}%` }}
                ></div>
              </div>
            </div>
          ))}

          {top5RequestedMaterials.length === 0 && (
            <div className="py-6 text-center text-gray-400 text-xs">
              ยังไม่มีประวัติการเบิกจ่ายสินค้า
            </div>
          )}
        </div>
      </div>

      {/* Detailed Transaction History Table */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 space-y-4">
        <h3 className="text-lg font-serif font-black text-gray-900">
          ประวัติการทำรายการรับเข้าและเบิกจ่าย
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/50 text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-3">รหัส / วันที่</th>
                <th className="py-3 px-3">ประเภท</th>
                <th className="py-3 px-3">ชื่อวัสดุ</th>
                <th className="py-3 px-3">ผู้ขอเบิก/บันทึก</th>
                <th className="py-3 px-3">ประเภทงาน</th>
                <th className="py-3 px-3 text-right">จำนวนจ่ายจริง</th>
                <th className="py-3 px-3 text-right">มูลค่ารวม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-bold text-gray-900">{tx.id}</div>
                    <div className="text-[10px] text-gray-400">
                      {new Date(tx.timestamp).toLocaleString('th-TH')}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    {tx.type === 'RECEIVE' ? (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 font-bold text-[10px] border border-cyan-100">
                        📥 รับเข้า
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px] border border-blue-100">
                        📤 เบิกจ่าย
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-semibold text-gray-900">{tx.materialName}</td>
                  <td className="py-3 px-3 text-gray-700">{tx.memberName}</td>
                  <td className="py-3 px-3 text-gray-500">{tx.jobType}</td>
                  <td className="py-3 px-3 text-right font-bold text-gray-900">
                    {tx.actualPayoutQty} ชิ้น
                  </td>
                  <td className="py-3 px-3 text-right font-black text-gray-900">
                    ฿{(tx.totalPrice || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    ไม่พบรายการเบิกจ่ายตรงตามเงื่อนไขฟิลเตอร์ที่เลือก
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* BOTTOM LEFT DOWNLOAD BUTTONS (Requirement 1.5: ปุ่ม "ดาวน์โหลด PDF" และปุ่ม "ดาวน์โหลด Excel/CSV" อยู่มุมซ้ายล่าง) */}
      <div className="fixed bottom-4 left-4 z-40 flex flex-wrap gap-2.5 bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-xl border border-gray-200">
        <button
          onClick={handleDownloadPDF}
          className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
        >
          📄 ดาวน์โหลด PDF
        </button>
        <button
          onClick={handleDownloadExcel}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
        >
          📊 ดาวน์โหลด Excel (.xlsx)
        </button>
        <button
          onClick={handleDownloadCSV}
          className="px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
        >
          📁 CSV
        </button>
      </div>
    </div>
  );
};
