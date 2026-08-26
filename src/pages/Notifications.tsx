import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { subscribeToAppDataChanges } from '../utils/realtime';
import { 
  Bell, 
  Trash2, 
  Check, 
  Info, 
  X,
  FileText,
  HelpCircle,
  CheckCircle,
  AlertTriangle,
  Sliders
} from 'lucide-react';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';

interface NotificationsProps {
  setActiveTab: (tab: string) => void;
}

export default function Notifications({ setActiveTab }: NotificationsProps) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'system' | 'custom'>('all');
  const [loading, setLoading] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState<any>(null);

  // Metadata states for subject resolution
  const [subjects, setSubjects] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [subsRes, assignRes, quizRes, notesRes] = await Promise.all([
        fetch('/api/subjects'),
        fetch('/api/assignments'),
        fetch('/api/quizzes'),
        fetch('/api/notes')
      ]);
      if (subsRes.ok) setSubjects(await subsRes.json());
      if (assignRes.ok) setAssignments(await assignRes.json());
      if (quizRes.ok) setQuizzes(await quizRes.json());
      if (notesRes.ok) setNotes(await notesRes.json());
    } catch (err) {
      console.error('Failed to fetch notification metadata', err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchNotifications(), fetchMetadata()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();

    const unsubscribe = subscribeToAppDataChanges(() => {
      loadData();
    });

    return unsubscribe;
  }, []);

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

  const handleDelete = async (id: number) => {
    try {
      await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
      setNotifications(notifications.filter(n => n.id !== id));
      toast.success('Notification deleted');
    } catch (error) {
      console.error('Failed to delete notification', error);
      toast.error('Failed to delete notification');
    }
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.is_read) {
      handleMarkAsRead(notif.id);
    }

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

  // Helper to extract numeric entities from the backend notification message (e.g. "ID:5")
  const parseEntityId = (message: string): number | null => {
    if (!message) return null;
    const match = message.match(/ID\s*:\s*(\d+)/i);
    return match ? parseInt(match[1], 10) : null;
  };

  // Helper to resolve Subject Name from the notification based on context metadata
  const getSubjectForNotification = (notif: any): string | null => {
    const entityId = parseEntityId(notif.message);
    if (!entityId) return null;

    let subjectId: number | null = null;
    if (notif.type === 'assignment') {
      const item = assignments.find(a => a.id === entityId);
      if (item) subjectId = item.subject_id;
    } else if (notif.type === 'quiz') {
      const item = quizzes.find(q => q.id === entityId);
      if (item) subjectId = item.subject_id;
    } else if (notif.type === 'note') {
      const item = notes.find(n => n.id === entityId);
      if (item) subjectId = item.subject_id;
    }

    if (subjectId) {
      const sub = subjects.find(s => s.id === subjectId);
      return sub ? sub.name : null;
    }
    return null;
  };

  // Clean raw notification ID out of displayed message so the user gets clean text
  const cleanMessage = (message: string): string => {
    if (!message) return '';
    return message.replace(/[\.,]?\s*ID\s*:\s*\d+/gi, '').trim();
  };

  const getVisualStylesForType = (type: string, isOverdue = false) => {
    if (isOverdue) {
      return {
        bg: 'bg-rose-50 border-rose-100/70 text-rose-600',
        badge: 'bg-rose-50 text-rose-700 border-rose-200/60',
        icon: <AlertTriangle className="w-4 h-4 text-rose-600" />
      };
    }
    switch (type) {
      case 'assignment': 
        return {
          bg: 'bg-orange-50/70 border-orange-100/60 text-[#FF6B00]',
          badge: 'bg-orange-50 text-[#FF6B00] border-orange-200/60',
          icon: <FileText className="w-4.5 h-4.5 text-[#FF6B00]" />
        };
      case 'quiz': 
        return {
          bg: 'bg-indigo-50/70 border-indigo-100/60 text-indigo-600',
          badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
          icon: <HelpCircle className="w-4.5 h-4.5 text-indigo-600" />
        };
      case 'task': 
        return {
          bg: 'bg-emerald-50/70 border-emerald-100/60 text-emerald-600',
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
          icon: <CheckCircle className="w-4.5 h-4.5 text-emerald-600" />
        };
      case 'custom': 
        return {
          bg: 'bg-amber-50/70 border-amber-100/60 text-amber-600',
          badge: 'bg-amber-50 text-amber-700 border-amber-200/60',
          icon: <Sliders className="w-4.5 h-4.5 text-amber-600" />
        };
      default: 
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-600',
          badge: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <Info className="w-4.5 h-4.5 text-slate-500" />
        };
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.is_read;
    if (filter === 'system') return n.type !== 'custom';
    if (filter === 'custom') return n.type === 'custom';
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-1.5 sm:px-4 py-2 text-left">
      
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-3 mb-4.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100/50 flex items-center justify-center border border-orange-100 shadow-xs shrink-0">
            <Bell className="w-4.5 h-4.5 text-[#FF6B00]" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">Notifications</h2>
            <p className="text-slate-505 text-[11.5px] sm:text-xs font-semibold leading-relaxed">Manage your alerts and reminders</p>
          </div>
        </div>
        
        {/* Mark All As Read - Right Aligned */}
        {notifications.some(n => !n.is_read) && (
          <div className="flex items-center self-start sm:self-auto animate-[fadeIn_0.2s_ease-out] shrink-0">
            <Button 
              variant="secondary"
              onClick={handleMarkAllAsRead}
              icon={<Check className="w-4 h-4 text-[#FF6B00]" />}
              className="rounded-full shadow-xs text-[#0F172A] hover:text-[#FF6B00] text-[11px] px-3.5 py-1.5 h-auto cursor-pointer"
            >
              Mark all as read
            </Button>
          </div>
        )}
      </div>

      {/* Main Container */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-[28px] overflow-hidden shadow-xs">
        
        {/* Navigation Tabs (Fully Fixed scroll-glitch by using overflow-y-hidden, no-scrollbar) */}
        <div className="flex items-center overflow-x-auto overflow-y-hidden no-scrollbar border-b border-slate-200 bg-slate-50/55 px-4 md:px-6 w-full">
          {(['all', 'unread', 'system', 'custom'] as const).map((f) => {
            const isActive = filter === f;
            const count = f === 'unread' ? notifications.filter(n => !n.is_read).length : 0;
            const tabLabels: Record<string, string> = {
              all: 'All',
              unread: 'Unread',
              system: 'Reminders',
              custom: 'Custom'
            };
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-3.5 text-xs font-black uppercase tracking-wider whitespace-nowrap transition-all duration-150 relative border-b-2 -mb-px flex items-center gap-2 cursor-pointer ${
                  isActive 
                    ? 'text-[#FF6B00] border-[#FF6B00] bg-orange-50/20' 
                    : 'text-slate-500 border-transparent hover:text-slate-900'
                }`}
              >
                <span>{tabLabels[f]}</span>
                {count > 0 && (
                  <span className="w-4.5 h-4.5 rounded-full bg-[#FF6B00] text-white flex items-center justify-center text-[9px] font-black leading-none">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Action Panel / List Grid */}
        <div className="p-4 sm:p-6 bg-white">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-[#FF6B00] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <EmptyState 
              icon={<Bell className="w-6 h-6 text-slate-400 stroke-[1.5]" />}
              title="No notifications"
              description="You’re all caught up."
            />
          ) : (
            
            /* Styled Cards Stack (Fully visually strong with custom left accent borders) */
            <div className="flex flex-col gap-3">
              {filteredNotifications.map(notif => {
                const styles = getVisualStylesForType(notif.type);
                const isNotificationUnread = !notif.is_read;
                const subjectName = getSubjectForNotification(notif);
                
                return (
                  <div 
                    key={notif.id} 
                    onClick={() => handleNotificationClick(notif)}
                    className={`group p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border transition-all duration-200 cursor-pointer ${
                      isNotificationUnread 
                        ? 'bg-[#FFFDFB] border-orange-100/80 hover:border-orange-300/60 shadow-xs hover:shadow-sm' 
                        : 'bg-white border-slate-200 hover:border-slate-200 hover:shadow-xs'
                    }`}
                  >
                    {/* Left: icon & content details */}
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {/* Visual accent color icon wrapper */}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs border ${styles.bg}`}>
                        {styles.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Title line and Unread dot */}
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h4 className={`text-[15px] font-extrabold tracking-tight truncate leading-snug ${
                            isNotificationUnread ? 'text-[#0F172A]' : 'text-slate-700'
                          }`}>
                            {notif.title}
                          </h4>
                          {isNotificationUnread && (
                            <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B00] shadow-[0_0_8px_rgba(255,107,0,0.8)]" />
                          )}
                        </div>

                        {/* Message description (Fully cleaned from database IDs) */}
                        <p className="text-xs text-slate-600 leading-relaxed font-semibold mb-2.5 max-w-2xl">
                          {cleanMessage(notif.message)}
                        </p>

                        {/* Nested visual tags row for Timestamp, Category, Subject */}
                        <div className="flex flex-wrap items-center gap-2 bg-slate-50/70 p-1.5 rounded-xl border border-slate-200 max-w-fit mt-1.5">
                          {/* Timestamp */}
                          <span className="flex items-center gap-1 bg-white border border-slate-150 px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-500 shadow-2xs">
                            <span className="material-symbols-outlined text-[13px] text-slate-400">schedule</span>
                            <span>{notif.scheduled_for ? new Date(notif.scheduled_for).toLocaleString() : new Date(notif.created_at).toLocaleString()}</span>
                          </span>

                          {/* Category Tag */}
                          <span className={`uppercase tracking-wider px-2 py-0.5 rounded-lg border text-[10px] font-black ${styles.badge} shadow-2xs`}>
                            {notif.type}
                          </span>

                          {/* Dynamic Subject resolved tag */}
                          {subjectName && (
                            <span className="flex items-center gap-1 bg-orange-100/50 border border-orange-200/40 text-[#FF6B00] px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs animate-[fadeIn_0.2s_ease-out]">
                              <span className="material-symbols-outlined text-[12px] select-none text-[#FF6B00]">school</span>
                              <span>{subjectName}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right action control buttons */}
                    <div className="flex items-center gap-2 self-end md:self-auto mt-2 md:mt-0 opacity-100 md:opacity-40 group-hover:opacity-100 transition-opacity duration-150">
                      {isNotificationUnread && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(notif.id);
                          }}
                          className="p-2 rounded-xl bg-white border border-slate-150 text-slate-500 hover:text-[#FF6B00] hover:border-orange-200 hover:bg-orange-50/50 transition-colors shadow-xs active:scale-90 cursor-pointer"
                          title="Mark as read"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(notif.id);
                        }}
                        className="p-2 rounded-xl bg-white border border-slate-150 text-slate-400 hover:text-red-500 hover:border-red-100 hover:bg-red-50/40 transition-colors shadow-xs active:scale-90 cursor-pointer"
                        title="Delete notification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modern Light Detail Modal */}
      {selectedNotification && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs animate-[fadeIn_0.15s_ease-out]">
          <div className="bg-white border border-slate-150 rounded-[32px] w-full max-w-sm overflow-hidden shadow-2xl relative text-left">
            
            {/* Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${getVisualStylesForType(selectedNotification.type).bg}`}>
                  {getVisualStylesForType(selectedNotification.type).icon}
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900 uppercase">Alert Details</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase leading-none">Categorized Alert Info</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedNotification(null)}
                className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors shadow-xs cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-5 flex flex-col gap-4 text-left">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 leading-snug mb-2">
                  {selectedNotification.title}
                </h4>
                <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 border border-slate-200 rounded-2xl">
                  {cleanMessage(selectedNotification.message)}
                </p>
              </div>

              {/* Timestamp footer column */}
              <div className="pt-3 border-t border-slate-200 text-[10px] text-slate-400 font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px]">schedule</span>
                <span>{new Date(selectedNotification.created_at).toLocaleString()}</span>
              </div>
            </div>

            {/* Action panel footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-550/5/5 bg-slate-50/50 flex justify-end">
              <button 
                onClick={() => setSelectedNotification(null)}
                className="px-4.5 py-2 rounded-xl font-bold bg-slate-900 hover:bg-slate-800 text-white btn-white-text transition-colors text-xs uppercase shadow-xs active:scale-95 cursor-pointer"
              >
                Close
              </button>
            </div>
            
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
