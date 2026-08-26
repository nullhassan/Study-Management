import React, { useState, useEffect, useRef } from 'react';
import { formatAppDate, formatAppDateTime } from '../utils/date';
import { createPortal } from 'react-dom';
import Button from './common/Button';
import toast from 'react-hot-toast';
import { useAppContext } from '../context/AppContext';

let globalPreviousUnreadCount = -1;

interface NotificationBellProps {
  setActiveTab: (tab: string) => void;
}

export default function NotificationBell({ setActiveTab }: NotificationBellProps) {
  const { notificationsEnabled, soundEnabled } = useAppContext();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<any>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newDate, setNewDate] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const playNotificationSound = () => {
    if (soundEnabled) {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.play().catch(e => console.error("Error playing sound:", e));
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
        
        const currentUnreadCount = data.filter((n: any) => !n.is_read).length;
        
        if (globalPreviousUnreadCount === -1) {
          globalPreviousUnreadCount = currentUnreadCount;
        } else if (currentUnreadCount > globalPreviousUnreadCount) {
          // New notification arrived
          playNotificationSound();
          
          // Find the newest unread notification to show in push
          const newestUnread = data.find((n: any) => !n.is_read);
          if (newestUnread) {
            // Show in-app mobile-like popup
            toast.custom((t) => (
              <div
                className={`${
                  t.visible ? 'animate-slide-in' : 'animate-slide-out'
                } max-w-md w-full bg-[var(--color-surface-strong)] shadow-[0_20px_40px_rgba(15,23,42,0.12)] rounded-3xl pointer-events-auto flex ring-1 ring-[var(--color-border)] overflow-hidden`}
              >
                <div className="flex-1 w-0 p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 pt-0.5">
                      <div className="w-10 h-10 rounded-full bg-[var(--color-primary-soft)] flex items-center justify-center text-[var(--color-primary)]">
                        <span className="material-symbols-outlined text-[20px]">notifications_active</span>
                      </div>
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-bold text-[var(--color-text)]">
                        {newestUnread.title}
                      </p>
                      <p className="mt-1 text-xs text-[var(--color-muted)] line-clamp-2">
                        {newestUnread.message}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex border-l border-[var(--color-border)]">
                  <button
                    onClick={() => toast.dismiss(t.id)}
                    className="w-full border border-transparent rounded-none rounded-r-2xl p-4 flex items-center justify-center text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] focus:outline-none transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            ), { duration: 5000, position: 'top-center' });
          }
        }
        globalPreviousUnreadCount = currentUnreadCount;
      }
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 1 minute
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleMarkAsRead = async (id: number) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PUT' });
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (error) {
      console.error('Failed to mark as read', error);
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await fetch('/api/notifications/read-all', { method: 'PUT' });
      setNotifications(notifications.map(n => ({ ...n, is_read: 1 })));
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all as read', error);
      toast.error('Failed to mark all as read');
    }
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.is_read) {
      handleMarkAsRead(notif.id);
    }
    
    setIsOpen(false);

    if (notif.type === 'custom') {
      setSelectedNotification(notif);
    } else if (notif.type === 'assignment') {
      setActiveTab('assignments');
    } else if (notif.type === 'quiz') {
      setActiveTab('quizzes');
    } else if (notif.type === 'note') {
      setActiveTab('notes');
    } else if (notif.type === 'task') {
      setActiveTab('tasks');
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          message: newMessage,
          scheduled_for: newDate ? new Date(newDate).toISOString() : new Date().toISOString()
        })
      });

      if (res.ok) {
        setShowAddModal(false);
        setNewTitle('');
        setNewMessage('');
        setNewDate('');
        fetchNotifications();
        toast.success('Custom notification added');
      } else {
        toast.error('Failed to add custom notification');
      }
    } catch (error) {
      console.error('Failed to add custom notification', error);
      toast.error('Failed to add custom notification');
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'assignment': return <span className="material-symbols-outlined text-orange-400 text-sm">assignment</span>;
      case 'quiz': return <span className="material-symbols-outlined text-purple-400 text-sm">quiz</span>;
      case 'note': return <span className="material-symbols-outlined text-teal-400 text-sm">description</span>;
      case 'custom': return <span className="material-symbols-outlined text-orange-500 text-sm">notifications_active</span>;
      default: return <span className="material-symbols-outlined text-slate-500 text-sm">info</span>;
    }
  };

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className={`relative w-10 h-10 sm:w-[44px] sm:h-[44px] rounded-2xl border flex items-center justify-center transition-all duration-300 focus:outline-none shrink-0 ${
            isOpen 
              ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary-border)] text-[var(--color-primary)] shadow-[0_6px_20px_rgba(255,107,0,0.12)] scale-[1.02]' 
              : 'bg-[var(--color-surface-strong)] border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary-border)] hover:bg-[var(--color-primary-soft)] hover:scale-[1.02] active:scale-95 shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
          }`}
          aria-label="Toggle Notifications"
        >
          <span className="material-symbols-outlined text-[18px] sm:text-[20px] block transition-transform duration-300">
            {unreadCount > 0 ? 'notifications_active' : 'notifications'}
          </span>
          {unreadCount > 0 && (
            <span 
              className="absolute -top-1 -right-1 min-w-[16px] sm:min-w-[18px] h-4 sm:h-4.5 px-1 bg-gradient-to-r from-orange-500 to-red-500 !text-white text-[10px] sm:text-[10px] font-black flex items-center justify-center rounded-full border border-white shadow-[0_2px_8px_rgba(249,115,22,0.4)] animate-[pulse_2s_infinite]"
              style={{ color: '#ffffff' }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-3 w-80 sm:w-96 bg-[var(--color-surface-strong)] border border-[var(--color-border)] rounded-3xl shadow-[0_18px_36px_rgba(15,23,42,0.12)] z-50 overflow-hidden flex flex-col max-h-[80vh] animate-[scaleIn_0.2s_ease-out]">
          <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-surface-alt)]/80">
            <h3 className="font-title font-bold text-[var(--color-text)] text-sm uppercase tracking-wider">Notifications</h3>
            <div className="flex items-center gap-2.5">
              {unreadCount > 0 && (
                <button 
                  onClick={handleMarkAllAsRead}
                  className="text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-strong)] transition-colors"
                >
                  Mark all read
                </button>
              )}
              <button 
                onClick={() => { setIsOpen(false); setShowAddModal(true); }}
                className="w-7 h-7 rounded-full bg-[var(--color-primary-soft)] border border-[var(--color-primary-border)] text-[var(--color-primary)] flex items-center justify-center hover:bg-[var(--color-primary)] hover:text-white hover:border-[var(--color-primary)] transition-all duration-200 shadow-sm"
                title="Add Custom Reminder"
              >
                <span className="material-symbols-outlined text-[15px]">add</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar p-2">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[28px] sm:text-4xl opacity-40">notifications_off</span>
                <p className="text-xs font-medium uppercase tracking-wider">No notifications yet</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {notifications.map(notif => (
                  <div 
                    key={notif.id} 
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3 rounded-2xl flex gap-3 transition-colors cursor-pointer ${notif.is_read ? 'opacity-50 hover:bg-slate-50' : 'bg-slate-50/60 border border-slate-200 hover:bg-orange-50/25 hover:border-orange-100'}`}
                  >
                    <div className="mt-0.5 w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm">
                      {getIconForType(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className={`text-sm font-bold truncate ${notif.is_read ? 'text-slate-600 font-medium' : 'text-slate-900 font-extrabold'}`}>
                          {notif.title}
                        </h4>
                        {!notif.is_read && (
                          <span 
                            className="w-2 h-2 rounded-full bg-gradient-to-r from-orange-500 to-red-500 shrink-0 mt-1.5 shadow-[0_0_6px_rgba(249,115,22,0.5)]"
                            title="Unread"
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{notif.message}</p>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-2 block">
                        {formatAppDateTime(notif.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      </div>

      {/* Add Custom Notification Modal */}
      {showAddModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs animate-[fadeIn_0.15s_ease-out]">
          <div className="bg-white border border-slate-150 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative text-left">
            
            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6B00] shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-[20px] text-[#FF6B00]">add_alert</span>
                </div>
                <div>
                  <h2 className="text-lg font-title font-black text-slate-900 tracking-tight leading-snug">Add Custom Reminder</h2>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Create your personal text alert</p>
                </div>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddCustom} className="p-6 flex flex-col gap-4.5">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[15px] text-slate-400">title</span>
                  <span>Reminder Title</span>
                </label>
                <input 
                  type="text" 
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-50/30 focus:bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15 transition-all font-semibold text-xs"
                  placeholder="e.g., Buy notebooks, Submit term project..."
                  required
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[15px] text-slate-400">description</span>
                  <span>Details (Optional)</span>
                </label>
                <textarea 
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-50/30 focus:bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15 transition-all resize-none h-24 font-semibold text-xs"
                  placeholder="Any extra details or contextual links..."
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[15px] text-slate-400">event</span>
                  <span>Remind Me On (Optional)</span>
                </label>
                <input 
                  type="datetime-local" 
                  value={newDate}
                  onChange={e => setNewDate(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-50/30 focus:bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15 transition-all font-semibold text-xs cursor-pointer"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end items-center gap-3 mt-6 border-t border-slate-200 pt-5">
                <Button 
                  type="button"
                  variant="ghost"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  variant="primary"
                  icon={<span className="material-symbols-outlined text-[16px] text-white font-bold">save</span>}
                >
                  Save Reminder
                </Button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Notification Detail Modal */}
      {selectedNotification && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-[scaleIn_0.2s_ease-out]">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 shadow-sm">
                  {getIconForType(selectedNotification.type)}
                </div>
                <h2 className="text-xl font-title font-black text-slate-900 tracking-tight">Notification Details</h2>
              </div>
              <button 
                onClick={() => setSelectedNotification(null)}
                className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-title font-extrabold text-slate-900 mb-2">{selectedNotification.title}</h3>
                <p className="text-slate-600 whitespace-pre-wrap leading-relaxed text-sm font-medium">{selectedNotification.message}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="material-symbols-outlined text-[15px] text-slate-300">schedule</span>
                {formatAppDateTime(selectedNotification.created_at)}
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-end">
              <button 
                onClick={() => setSelectedNotification(null)}
                className="px-5 py-2.5 rounded-2xl font-bold text-[13px] bg-slate-100 text-slate-700 hover:text-slate-950 hover:bg-slate-200 transition-colors uppercase tracking-wider"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
