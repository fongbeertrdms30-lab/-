import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Transaction, MaterialItem, Member } from '../types/inventory';

/**
 * Export Transactions & Summary to Excel (.xlsx)
 */
export function exportToExcel(
  transactions: Transaction[],
  materials: MaterialItem[],
  filename: string = 'รายงานการรับเข้าเเละเบิกจ่าย'
) {
  const txData = transactions.map((t, idx) => ({
    'ลำดับ': idx + 1,
    'รหัสรายการ': t.id,
    'วันที่-เวลา': new Date(t.timestamp).toLocaleString('th-TH'),
    'ประเภท': t.type === 'RECEIVE' ? 'รับเข้า' : 'เบิกจ่าย',
    'ชื่อวัสดุ': t.materialName,
    'ผู้ขอเบิก/บันทึก': t.memberName,
    'ตำแหน่ง': t.memberPosition || '-',
    'ประเภทงาน': t.jobType,
    'จำนวนขอเบิก': t.requestQty,
    'จำนวนจ่ายจริง': t.actualPayoutQty,
    'จำนวนรับมา (POS)': t.receivedMaterialQty ?? '-',
    'คงเหลือ': t.remainingQty ?? '-',
    'หมายเหตุ': t.note || '-',
  }));

  const matData = materials.map((m, idx) => ({
    'ลำดับ': idx + 1,
    'รหัสสินค้า': m.id,
    'ชื่อวัสดุ': m.name,
    'หมวดหมู่': m.category,
    'จำนวนรับเข้า': m.receiveQty,
    'จำนวนจ่ายจริง': m.actualPayoutQty,
    'คงเหลือ': m.stock,
    'เกณฑ์เตือน': m.minAlertQty,
    'ผู้ขอเบิกล่าสุด': m.requesterName,
  }));

  const wb = XLSX.utils.book_new();
  const wsTx = XLSX.utils.json_to_sheet(txData);
  const wsMat = XLSX.utils.json_to_sheet(matData);

  XLSX.utils.book_append_sheet(wb, wsTx, 'ประวัติการรับเข้า-เบิกจ่าย');
  XLSX.utils.book_append_sheet(wb, wsMat, 'สรุปวัสดุคงเหลือ');

  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export Transactions & Balance report to CSV (.csv)
 */
export function exportToCSV(
  transactions: Transaction[],
  filename: string = 'รายงานการรับเข้าเเละเบิกจ่าย'
) {
  const headers = [
    'ลำดับ',
    'รหัสรายการ',
    'วันที่-เวลา',
    'ประเภท',
    'ชื่อวัสดุ',
    'ผู้ขอเบิก/ผู้บันทึก',
    'ประเภทงาน',
    'จำนวนขอเบิก',
    'จำนวนจ่ายจริง',
    'หมายเหตุ',
  ];

  const rows = transactions.map((t, idx) => [
    idx + 1,
    `"${t.id}"`,
    `"${new Date(t.timestamp).toLocaleString('th-TH')}"`,
    t.type === 'RECEIVE' ? 'รับเข้า' : 'เบิกจ่าย',
    `"${t.materialName}"`,
    `"${t.memberName}"`,
    `"${t.jobType}"`,
    t.requestQty,
    t.actualPayoutQty,
    `"${t.note || ''}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export Transactions & Summary to PDF (.pdf)
 */
export function exportToPDF(
  transactions: Transaction[],
  materials: MaterialItem[],
  title: string = 'รายงานสรุปการรับเข้าเเละเบิกจ่ายวัสดุ',
  subInfo?: { dateRangeStr?: string; categoryStr?: string }
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  // Header Title
  doc.setFontSize(16);
  doc.text(title, 14, 15);

  doc.setFontSize(10);
  let yPos = 22;
  doc.text(`วันที่พิมพ์รายงาน: ${new Date().toLocaleString('th-TH')}`, 14, yPos);

  if (subInfo?.dateRangeStr || subInfo?.categoryStr) {
    yPos += 6;
    const filterText = [
      subInfo.dateRangeStr ? `ช่วงวันที่: ${subInfo.dateRangeStr}` : '',
      subInfo.categoryStr ? `หมวดหมู่: ${subInfo.categoryStr}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    doc.setFontSize(9);
    doc.text(filterText, 14, yPos);
  }

  const tableColumn = [
    '#',
    'รหัสรายการ',
    'วันที่',
    'ประเภท',
    'ชื่อวัสดุ',
    'ผู้ขอเบิก/บันทึก',
    'ประเภทงาน',
    'ขอเบิก',
    'จ่ายจริง',
    'หมายเหตุ',
  ];

  const tableRows = transactions.map((t, idx) => [
    idx + 1,
    t.id,
    new Date(t.timestamp).toLocaleDateString('th-TH'),
    t.type === 'RECEIVE' ? 'รับเข้า' : 'เบิกจ่าย',
    t.materialName,
    t.memberName,
    t.jobType,
    t.requestQty,
    t.actualPayoutQty,
    t.note || '-',
  ]);

  (doc as any).autoTable({
    head: [tableColumn],
    body: tableRows,
    startY: yPos + 6,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [0, 102, 255], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 249, 250] },
  });

  doc.save(`${title}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
