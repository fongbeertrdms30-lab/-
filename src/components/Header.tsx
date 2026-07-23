import React from 'react';

interface HeaderProps {
  systemTitle: string;
  lastSyncedAt?: string;
  onOpenSheetsConfig: () => void;
  onToggleMobileMenu: () => void;
  googleUserEmail: string;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  systemTitle,
  lastSyncedAt,
  onOpenSheetsConfig,
  onToggleMobileMenu,
  googleUserEmail,
  isSidebarCollapsed = false,
  onToggleSidebar,
}) => {
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  return (
    <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-gray-200">
      <div className="flex items-start md:items-center gap-3">
        {/* Mobile Menu Toggle */}
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2.5 text-gray-700 bg-white hover:bg-gray-100 border border-gray-200 rounded-xl transition-all shadow-xs"
          title="เปิดเมนู"
        >
          <span className="text-xl leading-none">☰</span>
        </button>

        {/* Desktop Sidebar Open/Close Toggle */}
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="hidden lg:flex items-center gap-2 px-3 py-2 text-xs font-bold text-gray-700 bg-white hover:bg-blue-50 hover:text-blue-600 border border-gray-200 hover:border-blue-200 rounded-xl transition-all shadow-xs"
            title={isSidebarCollapsed ? 'เปิดเมนู Inventory System' : 'ปิดเมนูข้าง (ขยายหน้าจอ)'}
          >
            <span>{isSidebarCollapsed ? '📂' : '📁'}</span>
            <span>{isSidebarCollapsed ? 'เปิดเมนูหลัก' : 'ซ่อนเมนูข้าง'}</span>
          </button>
        )}

        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-1 flex items-center gap-1.5">
            <span>สวัสดีตอนเช้า</span>
            <span className="text-gray-300">•</span>
            <span className="text-gray-500 font-normal normal-case">{googleUserEmail}</span>
          </p>
          <h2 className="text-2xl md:text-3xl font-serif font-black text-gray-900 leading-tight">
            ยินดีต้อนรับสู่ระบบรับเข้าเบิกและแจ้งเตือนยอดคงเหลือวัสดุ
          </h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
        {/* Fullscreen Focus Mode Button */}
        <button
          onClick={toggleFullscreen}
          className="bg-white hover:bg-gray-50 border border-gray-200 shadow-xs px-3 py-2 rounded-xl text-xs font-bold text-gray-700 transition-all flex items-center gap-2"
          title="สลับโหมดหน้าจอเต็มจอ"
        >
          <span>🖥️</span>
          <span className="hidden sm:inline">ขยายเต็มจอ</span>
        </button>

        <button
          onClick={onOpenSheetsConfig}
          className="bg-white hover:bg-gray-50 border border-gray-200 shadow-xs px-3.5 py-2 rounded-xl text-right transition-all group flex items-center gap-3"
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform">
            📊
          </div>
          <div className="text-left">
            <div className="text-[11px] font-bold text-gray-900 group-hover:text-emerald-600 transition-colors flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Google Sheets Active
            </div>
            <div className="text-[10px] text-gray-400">
              อัพเดทล่าสุด {lastSyncedAt || 'เมื่อสักครู่'}
            </div>
          </div>
        </button>
      </div>
    </header>
  );
};
