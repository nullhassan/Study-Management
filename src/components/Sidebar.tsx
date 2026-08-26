import React from 'react';
import { useAppContext } from '../context/AppContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, isOpen = false, onClose }: SidebarProps) {
  const { user } = useAppContext();
  
  const navItems: { id: string, icon: string, label: string, badge?: number }[] = [
    { id: 'dashboard', icon: 'dashboard', label: 'Dashboard' },
    { id: 'subjects', icon: 'library_books', label: 'Subjects' },
    { id: 'notes', icon: 'description', label: 'Notes' },
    { id: 'assignments', icon: 'assignment', label: 'Assignments' },
    { id: 'quizzes', icon: 'quiz', label: 'Quizzes' },
    { id: 'tasks', icon: 'check_circle', label: 'Tasks' },
    { id: 'calendar', icon: 'calendar_month', label: 'Calendar' },
    { id: 'notifications', icon: 'notifications', label: 'Notifications' },
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    onClose?.();
  };

  const handleLogout = async () => {
    try {
      console.log('Logged out');
    } catch (err) {
      console.error('Failed to logout', err);
    }
  };

  return (
    <aside className={`fixed h-full w-[240px] lg:w-[200px] z-50 bg-[rgba(255,255,255,0.78)] backdrop-blur-xl border-r border-[var(--color-border)] flex flex-col justify-between px-3 pb-3 pt-0 transition-transform duration-300 ease-out shadow-[2px_0_18px_rgba(15,23,42,0.04)] lg:translate-x-0 ${
      isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
    }`}>
      <div className="flex flex-col gap-3 pt-0">
        <div className="flex h-[58px] items-center gap-2.5 px-2.5 shrink-0 mb-0.5 box-border">
          <div className="relative flex items-center justify-center size-8 rounded-xl bg-[linear-gradient(180deg,#ff7820_0%,#ff5100_100%)] text-white shadow-[0_6px_14px_rgba(255,81,0,0.18)] active:scale-95 transition-transform shrink-0">
            <span className="material-symbols-outlined text-[17px] font-bold">school</span>
          </div>
          <div className="flex flex-col justify-center leading-none">
            <h1 className="text-[var(--color-text)] text-[12px] font-black leading-[1.1] tracking-[0.12em] uppercase">Has.exe</h1>
            <p className="text-[var(--color-muted)] text-[9px] font-black mt-1 tracking-[0.19em] uppercase">Portal</p>
          </div>
        </div>
        
        <nav className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`group flex items-center gap-2.5 px-3 py-[9px] rounded-xl transition-all duration-300 ease-out w-full text-left h-[38px] cursor-pointer ${
                  isActive 
                    ? 'bg-[linear-gradient(180deg,rgba(255,241,234,0.96),rgba(255,255,255,0.86))] text-[var(--color-primary)] border border-[rgba(255,81,0,0.18)] shadow-[0_3px_10px_rgba(255,81,0,0.06)]' 
                    : 'text-[var(--color-muted)] hover:text-[var(--color-text)] tracking-tight hover:bg-[var(--color-surface-alt)] border border-transparent'
                }`}
              >
                <span 
                  className={`material-symbols-outlined text-[18px] ${!isActive && 'group-hover:text-[var(--color-text)] tracking-tight transition-colors'}`}
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  {item.icon}
                </span>
                <span className="text-[13px] font-bold flex-1">{item.label}</span>
                {item.badge && (
                  <span className="flex ml-auto h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-xs font-black px-1">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      
      <div className="flex flex-col gap-2.5">
        <button 
          onClick={() => handleNavClick('settings')}
          className={`group flex items-center gap-2.5 px-3 py-[9px] rounded-xl transition-all duration-300 ease-out w-full text-left h-[38px] cursor-pointer ${
            activeTab === 'settings' 
              ? 'bg-[linear-gradient(180deg,rgba(255,241,234,0.96),rgba(255,255,255,0.86))] text-[var(--color-primary)] border border-[rgba(255,81,0,0.18)] shadow-[0_3px_10px_rgba(255,81,0,0.06)]' 
              : 'text-[var(--color-muted)] hover:text-[var(--color-text)] tracking-tight hover:bg-[var(--color-surface-alt)] border border-transparent'
          }`}
        >
          <span 
            className={`material-symbols-outlined text-[18px] ${activeTab !== 'settings' && 'group-hover:text-[var(--color-text)] tracking-tight transition-colors'}`}
            style={activeTab === 'settings' ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            settings
          </span>
          <span className="text-[13px] font-bold flex-1">Settings</span>
        </button>
        
        <div 
          onClick={() => handleNavClick('settings')}
          className="flex items-center gap-2.5 p-2 rounded-2xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] hover:border-[var(--color-primary-border)] hover:bg-[var(--color-primary-soft)] hover:shadow-sm transition-all cursor-pointer group"
        >
          {user.avatar ? (
            <div 
              className="bg-center bg-no-repeat bg-cover rounded-full size-8 shrink-0 border border-[var(--color-border)] transition-all duration-500" 
              style={{ backgroundImage: `url("${user.avatar}")` }}
            ></div>
          ) : (
            <div className="size-8 rounded-full bg-gradient-to-br from-[#ff7820] to-[#ff5100] flex items-center justify-center text-white text-xs font-black shrink-0 shadow-sm border border-[var(--color-primary-border)]">
              {user.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col overflow-hidden flex-1 select-none">
            <h4 className="text-[var(--color-text)] tracking-tight text-[12px] font-extrabold truncate group-hover:text-[var(--color-primary)] transition-colors">{user.name}</h4>
            <p className="text-[var(--color-muted)] text-xs font-medium truncate">{user.email}</p>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); handleLogout(); }}
            className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-slate-100"
            title="Logout"
          >
            <span className="material-symbols-outlined text-[15px]">logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
