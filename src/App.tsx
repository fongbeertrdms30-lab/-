import React, { useState, useEffect } from 'react';
import { MaterialItem, Member, Transaction, SystemConfig, UserAccount } from './types/inventory';
import {
  loadStoredMaterials,
  saveStoredMaterials,
  loadStoredMembers,
  saveStoredMembers,
  loadStoredTransactions,
  saveStoredTransactions,
  loadStoredConfig,
  saveStoredConfig,
  loadStoredUser,
  saveStoredUser,
  syncToGoogleSheets,
} from './services/googleSheets';

import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AdminView } from './components/AdminView';
import { PosView } from './components/PosView';
import { BalanceView } from './components/BalanceView';
import { ReportView } from './components/ReportView';
import { GoogleAuthModal } from './components/GoogleAuthModal';

export default function App() {
  // App State
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [materials, setMaterials] = useState<MaterialItem[]>(() => loadStoredMaterials());
  const [members, setMembers] = useState<Member[]>(() => loadStoredMembers());
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadStoredTransactions());
  const [config, setConfig] = useState<SystemConfig>(() => loadStoredConfig());
  const [user, setUser] = useState<UserAccount>(() => loadStoredUser());

  // UI Modals / Layout State
  const [isGoogleAuthOpen, setIsGoogleAuthOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Sync state to local storage on changes
  useEffect(() => {
    saveStoredMaterials(materials);
  }, [materials]);

  useEffect(() => {
    saveStoredMembers(members);
  }, [members]);

  useEffect(() => {
    saveStoredTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveStoredConfig(config);
  }, [config]);

  useEffect(() => {
    saveStoredUser(user);
  }, [user]);

  // Handlers for Material Management
  const handleSaveMaterial = (newMat: MaterialItem) => {
    setMaterials((prev) => [newMat, ...prev]);
  };

  const handleUpdateMaterial = (updatedMat: MaterialItem) => {
    setMaterials((prev) =>
      prev.map((m) => (m.id === updatedMat.id ? updatedMat : m))
    );
  };

  const handleDeleteMaterial = (id: string) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  // Handlers for Member Management
  const handleSaveMember = (memToSave: Member) => {
    setMembers((prev) => {
      const exists = prev.some((m) => m.id === memToSave.id);
      if (exists) {
        return prev.map((m) => (m.id === memToSave.id ? memToSave : m));
      }
      return [...prev, memToSave];
    });
  };

  const handleDeleteMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  // Handlers for POS Dispensing ("ยืนยันจ่าย" - Deducts stock & creates transactions)
  const handleConfirmPayout = async ({
    member,
    cartItems,
    receivedQtyInput,
    jobType,
    note,
  }: {
    member: Member;
    cartItems: { material: MaterialItem; qty: number }[];
    receivedQtyInput: number;
    jobType: string;
    note: string;
  }) => {
    const timestamp = new Date().toISOString();
    const newTxList: Transaction[] = [];

    // Clone materials & members to mutate
    let updatedMaterials = [...materials];
    let totalPayoutValueForMember = 0;
    let totalItemsPayoutForMember = 0;

    cartItems.forEach(({ material, qty }) => {
      const matIndex = updatedMaterials.findIndex((m) => m.id === material.id);
      if (matIndex !== -1) {
        const mat = updatedMaterials[matIndex];
        const newActualPayout = mat.actualPayoutQty + qty;
        const newStock = Math.max(0, mat.receiveQty - newActualPayout);

        updatedMaterials[matIndex] = {
          ...mat,
          requestQty: mat.requestQty + qty,
          actualPayoutQty: newActualPayout,
          stock: newStock,
          requesterName: member.name,
          updatedAt: timestamp,
        };

        const txTotal = qty * (mat.unitPrice || 0);
        totalPayoutValueForMember += txTotal;
        totalItemsPayoutForMember += qty;

        const tx: Transaction = {
          id: `REQ-${Date.now().toString().slice(-6)}-${material.id.slice(-3)}`,
          type: 'ISSUE',
          materialId: material.id,
          materialName: material.name,
          memberId: member.id,
          memberName: member.name,
          memberPosition: member.position,
          requestQty: qty,
          actualPayoutQty: qty,
          receivedMaterialQty: receivedQtyInput,
          remainingQty: Math.max(0, receivedQtyInput - qty),
          unitPrice: material.unitPrice,
          totalPrice: txTotal,
          jobType,
          note,
          timestamp,
        };

        newTxList.push(tx);
      }
    });

    // Update Materials State
    setMaterials(updatedMaterials);

    // Update Transactions State
    setTransactions((prev) => [...newTxList, ...prev]);

    // Update Member Requisition Count and Value
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id === member.id) {
          return {
            ...m,
            totalRequisitions: (m.totalRequisitions || 0) + totalItemsPayoutForMember,
            totalValue: (m.totalValue || 0) + totalPayoutValueForMember,
          };
        }
        return m;
      })
    );

    // Sync to Google Sheets
    const syncRes = await syncToGoogleSheets(
      updatedMaterials,
      members,
      [...newTxList, ...transactions],
      config
    );

    if (syncRes.success) {
      setConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));
    }
  };

  // Handler for Refreshing Data from Sheets
  const handleRefreshDataFromSheets = async () => {
    const res = await syncToGoogleSheets(materials, members, transactions, config);
    if (res.success) {
      setConfig((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));
    }
  };

  // Handler for Saving Report snapshot to Sheets
  const handleSaveReportToSheets = async () => {
    await syncToGoogleSheets(materials, members, transactions, config);
    setConfig((prev) => ({
      ...prev,
      lastSyncedAt: new Date().toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }));
  };

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#1A1A1A] font-sans flex flex-col lg:flex-row overflow-x-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        systemTitle={config.systemTitle}
        googleUser={user}
        onOpenGoogleAuth={() => setIsGoogleAuthOpen(true)}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 flex flex-col p-4 md:p-8 space-y-6 max-w-none w-full transition-all duration-300">
        {/* Header Section */}
        <Header
          systemTitle={config.systemTitle}
          lastSyncedAt={config.lastSyncedAt}
          onOpenSheetsConfig={() => setIsGoogleAuthOpen(true)}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
          googleUserEmail={user.email}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        />

        {/* View Switcher */}
        {activeTab === 'dashboard' && (
          <DashboardView
            materials={materials}
            transactions={transactions}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            materials={materials}
            members={members}
            config={config}
            onSaveMaterial={handleSaveMaterial}
            onUpdateMaterial={handleUpdateMaterial}
            onDeleteMaterial={handleDeleteMaterial}
            onSaveMember={handleSaveMember}
            onDeleteMember={handleDeleteMember}
            onSaveConfig={setConfig}
            onRefreshDataFromSheets={handleRefreshDataFromSheets}
          />
        )}

        {activeTab === 'pos' && (
          <PosView
            materials={materials}
            members={members}
            onConfirmPayout={handleConfirmPayout}
          />
        )}

        {activeTab === 'balance' && (
          <BalanceView
            materials={materials}
            members={members}
            transactions={transactions}
            onSaveReportToSheets={handleSaveReportToSheets}
          />
        )}

        {activeTab === 'report' && (
          <ReportView materials={materials} transactions={transactions} />
        )}

        {/* System Footer Bar */}
        <footer className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-white/70 backdrop-blur-xs p-4 rounded-2xl border border-gray-200 text-xs text-gray-500 mt-auto no-print">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-semibold text-gray-800">
              {config.systemTitle}
            </span>
          </div>
          <div className="text-[11px] text-gray-400">
            ระบบซิงค์ Google Sheets อัตโนมัติ • อัพเดทล่าสุด {config.lastSyncedAt || 'เมื่อสักครู่'}
          </div>
        </footer>
      </main>

      {/* Google Account & Sheets Config Modal */}
      <GoogleAuthModal
        user={user}
        config={config}
        isOpen={isGoogleAuthOpen}
        onClose={() => setIsGoogleAuthOpen(false)}
        onUpdateUser={setUser}
        onUpdateConfig={setConfig}
        onTestSync={handleRefreshDataFromSheets}
      />
    </div>
  );
}
