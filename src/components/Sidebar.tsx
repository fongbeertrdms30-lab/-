import React from 'react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  systemTitle: string;
  googleUser: {
    name: string;
    email: string;
    picture: string;
    isLoggedIn: boolean;
  };
  onOpenGoogleAuth: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  systemTitle,
  googleUser,
  onOpenGoogleAuth,
  mobileOpen,
  setMobileOpen,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'หน้าหลัก', icon: '🏠', badge: null },
    { id: 'admin', label: 'แอดมิน', icon: '🛡️', badge: ' Pass=1234' },
    { id: 'pos', label: 'จุดจ่ายสินค้า (POS)', icon: '💸', badge: null },
    { id: 'balance', label: 'ยอดคงเหลือ', icon: '💰', badge: null },
    { id: 'report', label: 'รายงาน', icon: '📊', badge: null },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <nav
        className={`fixed lg:static inset-y-0 left-0 bg-white border-r border-[#E0E0E0] flex flex-col z-50 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } w-64 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-gray-100 flex justify-between items-center min-h-[73px]">
          {!isCollapsed && (
            <div className="animate-fadeIn min-w-0 flex-1">
              <div className="text-[10px] font-bold tracking-widest text-[#0066FF] uppercase mb-0.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0066FF] animate-ping"></span>
                Inventory System
              </div>
              <h1 className="text-xl font-serif font-black tracking-tight text-gray-900 truncate">
                STOCK HUB
              </h1>
            </div>
          )}

          {isCollapsed && (
            <div className="w-full flex justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0066FF] animate-ping" title="Inventory System"></span>
            </div>
          )}

          <div className="flex items-center gap-1">
            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-xl text-gray-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                title={isCollapsed ? 'ขยายเมนู' : 'ย่อเมนู'}
              >
                {isCollapsed ? '⏩' : '⏪'}
              </button>
            )}

            <button
              className="lg:hidden text-gray-400 hover:text-gray-600 p-1.5 rounded-md"
              onClick={() => setMobileOpen(false)}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-3 py-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-0 py-3' : 'justify-between px-4 py-3'
                } rounded-xl font-medium transition-all text-sm ${
                  isActive
                    ? 'bg-[#0066FF] text-white shadow-lg shadow-blue-100/60 font-semibold scale-[1.01]'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl leading-none">{item.icon}</span>
                  {!isCollapsed && <span>{item.label}</span>}
                </div>
                {!isCollapsed && item.badge && !isActive && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-semibold border border-blue-100">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* User Account & Google Integration Footer */}
        <div className="p-3 border-t border-gray-100 bg-gray-50/50">
          <div
            onClick={onOpenGoogleAuth}
            title={googleUser.name}
            className={`flex items-center ${
              isCollapsed ? 'justify-center p-2' : 'gap-3 p-2'
            } rounded-xl hover:bg-white border border-transparent hover:border-gray-200 cursor-pointer transition-all group`}
          >
            <div className="relative">
              {googleUser.picture ? (
                <img
                  src={googleUser.picture}
                  alt={googleUser.name}
                  className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-xs"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-xs">
                  {googleUser.name.charAt(0)}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white"></span>
            </div>

            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-gray-900 truncate group-hover:text-[#0066FF] transition-colors">
                  {googleUser.name}
                </div>
                <div className="text-[10px] text-gray-400 truncate flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Google Active
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>
    </>
  );
};
