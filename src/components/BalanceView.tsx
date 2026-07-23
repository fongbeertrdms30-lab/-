import React, { useMemo } from 'react';
import Swal from 'sweetalert2';
import { MaterialItem, Member, Transaction } from '../types/inventory';

interface BalanceViewProps {
  materials: MaterialItem[];
  members: Member[];
  transactions: Transaction[];
  onSaveReportToSheets: () => Promise<void>;
}

export const BalanceView: React.FC<BalanceViewProps> = ({
  materials,
  members,
  transactions,
  onSaveReportToSheets,
}) => {
  // Calculations for Receive % vs Issue %
  const stats = useMemo(() => {
    let totalReceiveQty = 0;
    let totalIssueQty = 0;

    materials.forEach((m) => {
      totalReceiveQty += m.receiveQty;
      totalIssueQty += m.actualPayoutQty;
    });

    const totalMovement = totalReceiveQty + totalIssueQty;
    const receivePercentage = totalMovement > 0 ? ((totalReceiveQty / totalMovement) * 100).toFixed(1) : '50.0';
    const issuePercentage = totalMovement > 0 ? ((totalIssueQty / totalMovement) * 100).toFixed(1) : '50.0';

    return {
      totalReceiveQty,
      totalIssueQty,
      totalStockQty: totalReceiveQty - totalIssueQty,
      receivePercentage,
      issuePercentage,
    };
  }, [materials]);

  // Member Summary Breakdown: Calculate total receive vs payout per member
  const memberSummaryTable = useMemo(() => {
    return members.map((mem) => {
      const memberTxs = transactions.filter((t) => t.memberId === mem.id || t.memberName === mem.name);
      
      const totalReceiveCount = memberTxs
        .filter((t) => t.type === 'RECEIVE')
        .reduce((sum, t) => sum + t.actualPayoutQty, 0);

      const totalIssueCount = memberTxs
        .filter((t) => t.type === 'ISSUE')
        .reduce((sum, t) => sum + t.actualPayoutQty, 0);

      const totalIssueValue = memberTxs
        .filter((t) => t.type === 'ISSUE')
        .reduce((sum, t) => sum + (t.totalPrice || 0), 0);

      return {
        member: mem,
        receiveCount: totalReceiveCount,
        issueCount: totalIssueCount,
        issueValue: totalIssueValue,
        lastTransactionDate: memberTxs.length > 0
          ? new Date(memberTxs[memberTxs.length - 1].timestamp).toLocaleDateString('th-TH')
          : 'ไม่มีประวัติ',
      };
    });
  }, [members, transactions]);

  // Handle Save to Google Sheets
  const handleSaveToSheets = async () => {
    Swal.fire({
      title: 'กำลังบันทึกรายงานยอดคงเหลือลง Google Sheets...',
      text: 'กรุณารอสักครู่',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    await onSaveReportToSheets();

    Swal.fire({
      icon: 'success',
      title: 'บันทึกสำเร็จ!',
      text: 'ส่งรายงานสรุปยอดคงเหลือลง Google Sheets เรียบร้อยแล้ว',
      timer: 1800,
      showConfirmButton: false,
    });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* High-level % Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: ยอดรับเข้า % */}
        <div className="bg-white rounded-3xl p-6 shadow-xs border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-3xl font-bold">
            📥
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              สัดส่วนยอดรับเข้า (%)
            </div>
            <div className="text-2xl font-black text-gray-900 mt-0.5">
              {stats.receivePercentage}%
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.receivePercentage}%` }}
              ></div>
            </div>
            <div className="text-[10px] text-gray-400 mt-1">
              รวมรับเข้าทั้งหมด {stats.totalReceiveQty.toLocaleString()} ชิ้น
            </div>
          </div>
        </div>

        {/* Card 2: ยอดเบิกจ่าย % */}
        <div className="bg-white rounded-3xl p-6 shadow-xs border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-3xl font-bold">
            📤
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              สัดส่วนการเบิกจ่าย (%)
            </div>
            <div className="text-2xl font-black text-gray-900 mt-0.5">
              {stats.issuePercentage}%
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.issuePercentage}%` }}
              ></div>
            </div>
            <div className="text-[10px] text-gray-400 mt-1">
              รวมการเบิกทั้งหมด {stats.totalIssueQty.toLocaleString()} ชิ้น
            </div>
          </div>
        </div>

        {/* Card 3: ยอดคงเหลือในคลัง */}
        <div className="bg-white rounded-3xl p-6 shadow-xs border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-3xl font-bold">
            💰
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              ยอดวัสดุคงเหลือสุทธิ
            </div>
            <div className="text-2xl font-black text-emerald-600 mt-0.5">
              {stats.totalStockQty.toLocaleString()} <span className="text-xs">ชิ้น</span>
            </div>
            <p className="text-[10px] text-gray-400 mt-2">
              คำนวณจาก (รับเข้าสะสม - เบิกจ่ายสะสม)
            </p>
          </div>
        </div>
      </div>

      {/* Summary Table: ยอดรับเข้าและการเบิกจ่ายของสมาชิกแต่ละคน */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-gray-100 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <h3 className="text-lg font-serif font-black text-gray-900">
              📊 ตารางสรุปยอดรับเข้าเเละการเบิกจ่ายของสมาชิกแต่ละคน
            </h3>
            <p className="text-xs text-gray-400">
              สรุปจำนวนรายการและมูลค่าการเบิกจ่ายของบุคลากรรายบุคคล
            </p>
          </div>

          <button
            onClick={handleSaveToSheets}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-100 flex items-center gap-2 self-start sm:self-auto"
          >
            📊 บันทึกรายงานยอดคงเหลือลง Sheets
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/50 text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">สมาชิก</th>
                <th className="py-3 px-4">ตำแหน่ง / ฝ่าย</th>
                <th className="py-3 px-4 text-right">ยอดรับเข้า (ชิ้น)</th>
                <th className="py-3 px-4 text-right">ยอดเบิกจ่าย (ชิ้น)</th>
                <th className="py-3 px-4 text-center">ทำรายการล่าสุด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {memberSummaryTable.map(({ member, receiveCount, issueCount, lastTransactionDate }) => (
                <tr key={member.id} className="hover:bg-blue-50/20 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{member.avatar || '👨‍💼'}</span>
                      <div>
                        <div className="font-bold text-gray-900">{member.name}</div>
                        <div className="text-[10px] text-gray-400">{member.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-gray-800">{member.position}</div>
                    <div className="text-[10px] text-gray-400">{member.department}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right text-gray-600 font-medium">
                    {receiveCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-[#0066FF] text-sm">
                    {issueCount} ชิ้น
                  </td>
                  <td className="py-3.5 px-4 text-center text-gray-500">
                    {lastTransactionDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
