import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAppContext } from '../context/AppContext';
import { 
  User, 
  Camera, 
  Save, 
  Bell, 
  Check, 
  Database, 
  Download, 
  Upload,
  Trash2, 
  AlertTriangle,
  RotateCcw,
  LogOut
} from 'lucide-react';
import Button from '../components/common/Button';
import GlobalTemplatesSettings from '../components/GlobalTemplatesSettings';

export default function Settings() {
  const { user, setUser, theme, setTheme } = useAppContext();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  
  // Profile settings state
  const [userName, setUserName] = useState(user.name);
  const [profilePic, setProfilePic] = useState(user.avatar || '');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  // Notification toggles (persisted in localStorage and synchronized with app experience)
  const [assignmentReminders, setAssignmentReminders] = useState(() => {
    const saved = localStorage.getItem('setting_assignment_reminders');
    return saved ? JSON.parse(saved) : true;
  });
  const [quizReminders, setQuizReminders] = useState(() => {
    const saved = localStorage.getItem('setting_quiz_reminders');
    return saved ? JSON.parse(saved) : true;
  });
  const [taskReminders, setTaskReminders] = useState(() => {
    const saved = localStorage.getItem('setting_task_reminders');
    return saved ? JSON.parse(saved) : true;
  });
  const [calendarAlerts, setCalendarAlerts] = useState(() => {
    const saved = localStorage.getItem('setting_calendar_alerts');
    return saved ? JSON.parse(saved) : true;
  });
  const [systemNotifications, setSystemNotifications] = useState(() => {
    const saved = localStorage.getItem('setting_system_notifications');
    return saved ? JSON.parse(saved) : true;
  });

  // Fetch settings on load
  useEffect(() => {
    fetch('/api/settings')
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Failed to load settings');
      })
      .then(data => {
        if (data.user_name) {
          setUserName(data.user_name);
        }
        if (data.profile_pic) {
          setProfilePic(data.profile_pic);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load settings:', err);
        setLoading(false);
      });
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Image size must be less than 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePic(reader.result as string);
        toast.success('New photo loaded. Click "Save Changes" to apply.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      toast.error('Student name cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_name: userName,
          email: user.email,
          theme: theme,
          email_notifications: true,
          push_notifications: systemNotifications,
          profile_pic: profilePic,
          auto_backup_enabled: false,
          backup_path: ''
        })
      });

      if (res.ok) {
        toast.success('Profile changes saved successfully!');
        setUser({ name: userName, email: user.email, avatar: profilePic });
      } else {
        toast.error('Failed to save profile changes.');
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.error('Error saving profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (key: string, currentValue: boolean, setter: (val: boolean) => void, friendlyName: string) => {
    const newValue = !currentValue;
    setter(newValue);
    localStorage.setItem(key, JSON.stringify(newValue));
    toast.success(`${friendlyName} ${newValue ? 'enabled' : 'disabled'}`);
  };

  const handleExportData = () => {
    toast.success('Preparing your backup ZIP package...');
    window.location.href = '/api/backup';
  };

  const handleImportDataChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
      toast.error('Please upload a valid .zip backup file');
      return;
    }

    const confirmMessage = 'Warning: Restoring a backup will overwrite your current data. Are you sure you want to proceed?';
    if (!window.confirm(confirmMessage)) {
      if (importInputRef.current) importInputRef.current.value = '';
      return;
    }

    setRestoring(true);
    const formData = new FormData();
    formData.append('backup', file);

    try {
      const res = await fetch('/api/restore', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        toast.success('Data imported successfully! Reloading...');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        const errorData = await res.json().catch(() => null);
        toast.error(errorData?.error || 'Failed to restore backup');
      }
    } catch (err) {
      console.error(err);
      toast.error('An error occurred while importing data');
    } finally {
      setRestoring(false);
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleLogout = () => {
    const confirmMessage = 'Are you sure you want to switch accounts/logout? Your local settings will be reset.';
    if (!window.confirm(confirmMessage)) return;
    
    // Clear localStorage items related to user preferences
    localStorage.removeItem('userProfile');
    localStorage.removeItem('hasOnboarded');
    localStorage.removeItem('theme');
    // Reload page to reset state
    window.location.reload();
  };

  const handleResetProgress = async () => {
    const confirmMessage = 'Warning: This will clear all completed tasks and reset subject/project tracking progress back to 0%. Your notes and files will remain intact. Proceed?';
    if (!window.confirm(confirmMessage)) return;

    setClearing(true);
    try {
      const res = await fetch('/api/settings/reset-progress', { method: 'POST' });
      if (res.ok) {
        toast.success('Completed tasks cleared and progress reset to 0%!');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        toast.error('Failed to reset student progress.');
      }
    } catch (err) {
      console.error(err);
      toast.error('An error occurred while resetting progress');
    } finally {
      setClearing(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmMessage = '🚨 CRITICAL WARNING 🚨\n\nThis will permanently delete all subjects, tasks, assignments, quizzes, uploaded documents, notes, vault items, and reset all study settings back to defaults.\n\nThis action CANNOT be undone. Are you absolutely sure?';
    if (!window.confirm(confirmMessage)) return;

    setDeleting(true);
    try {
      const res = await fetch('/api/settings/delete-account', { method: 'POST' });
      if (res.ok) {
        toast.success('All data wiped. Realignment complete.');
        localStorage.removeItem('userProfile');
        localStorage.removeItem('hasOnboarded');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        toast.error('Failed to clear client data.');
      }
    } catch (err) {
      console.error(err);
      toast.error('An error occurred during directory cleanup');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 bg-[#F8FAFC]">
        <div className="w-9 h-9 border-2 border-[#FF6B00] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-1 text-left select-none">
      
      {/* Header Title section */}
      <div className="mb-6 flex items-center gap-3 border-b border-slate-200 pb-3">
        <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6B00] shadow-xs shrink-0">
          <span className="material-symbols-outlined text-[20px] text-[#FF6B00]">settings</span>
        </div>
        <div>
          <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-[#0F172A] tracking-tight leading-tight">System Settings</h1>
          <p className="text-[11.5px] sm:text-xs text-[#64748B] font-semibold leading-relaxed">Configure profile, reminders, and backup preferences</p>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-6">
        
        {/* SECTION 1: PROFILE CARD */}
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-[24px] p-3 sm:p-6 lg:p-8 shadow-xs hover:shadow-sm transition-shadow duration-200">
          <h2 className="text-sm sm:text-md font-bold text-[#0F172A] mb-1 flex items-center gap-2">
            <User className="w-4.5 h-4.5 text-[#FF6B00]" />
            <span>Student Profile Settings</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-[#64748B] mb-5">Manage your official student name and profile picture</p>

          <form onSubmit={handleSaveProfile}>
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6 mb-6">
                
                {/* Left Side Avatar */}
                <div className="flex flex-col items-center gap-3 shrink-0">
                  <div className="relative w-24 h-24 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center shadow-2xs overflow-hidden group">
                    {profilePic ? (
                      <img src={profilePic} alt="Student avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl font-bold text-slate-400">
                        {userName ? userName.charAt(0).toUpperCase() : 'S'}
                      </span>
                    )}

                    {/* Hidden input trigger overlay */}
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:text-[#FF6B00] hover:border-orange-200 hover:bg-orange-50/20 shadow-2xs cursor-pointer transition-colors"
                  >
                    Change Photo
                  </button>
                  <input 
                    ref={imageInputRef}
                    type="file" 
                    accept="image/*" 
                    onChange={handleImageUpload} 
                    className="hidden" 
                  />
                </div>

                {/* Right Side Inputs */}
                <div className="flex-1 w-full space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Student Name Description
                    </label>
                    <input 
                      type="text" 
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="e.g., Jane Done"
                      className="w-full bg-slate-50/60 hover:bg-slate-50/30 focus:bg-white border border-slate-200 rounded-xl px-4 py-2.5 sm:py-3 text-[12px] sm:text-sm text-[#0F172A] font-medium placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/10 transition-all min-h-[38px]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Email address (Read-only)
                    </label>
                    <input 
                      type="email" 
                      value={user.email}
                      disabled
                      className="w-full bg-slate-100/60 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-400 font-semibold cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Save changes action */}
              <div className="pt-4 border-t border-slate-200 flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  loading={saving}
                  icon={<Save className="w-4 h-4 text-white" />}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>


          {/* SECTION 2: NOTIFICATION SETTINGS */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-4 sm:p-6 lg:p-8 shadow-xs hover:shadow-sm transition-shadow duration-200">
            <h2 className="text-md font-bold text-[#0F172A] mb-1.5 flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#FF6B00]" />
              <span>Notification Alert Settings</span>
            </h2>
            <p className="text-xs text-[#64748B] mb-5">Disable or enable personalized browser triggers, timeline sync, and priority updates</p>

            <div className="divide-y divide-slate-200">
              
              {/* Row 1: Assignments */}
              <div className="py-4.5 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A]">Assignment Reminders</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Receive alert notification on upcoming pre-mids and post-mids homework deadlines</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('setting_assignment_reminders', assignmentReminders, setAssignmentReminders, 'Assignment Reminders')}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    assignmentReminders ? 'bg-[#FF6B00]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      assignmentReminders ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Row 2: Quizzes */}
              <div className="py-4.5 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A]">Quiz Reminders</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Alert coverage of newly posted syllabus quizzes, test times, and question counts</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('setting_quiz_reminders', quizReminders, setQuizReminders, 'Quiz Reminders')}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    quizReminders ? 'bg-[#FF6B00]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      quizReminders ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Row 3: Tasks */}
              <div className="py-4.5 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A]">Task Reminders</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Alerts for group tasks, priority updates, and project task status changes</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('setting_task_reminders', taskReminders, setTaskReminders, 'Task Reminders')}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    taskReminders ? 'bg-[#FF6B00]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      taskReminders ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Row 4: Calendar Alerts */}
              <div className="py-4.5 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A]">Calendar Alerts</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Sync study sessions, schedule events, and dates straight on calendars</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('setting_calendar_alerts', calendarAlerts, setCalendarAlerts, 'Calendar Alerts')}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    calendarAlerts ? 'bg-[#FF6B00]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      calendarAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Row 5: System notifications */}
              <div className="py-4.5 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A]">System Notifications</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Receive key background server messages and database sync alerts</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('setting_system_notifications', systemNotifications, setSystemNotifications, 'System Notifications')}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    systemNotifications ? 'bg-[#FF6B00]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      systemNotifications ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

            </div>
          </div>

          <GlobalTemplatesSettings />

          {/* SECTION 3: DATA & PRIVACY */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-4 sm:p-6 lg:p-8 shadow-xs hover:shadow-sm transition-shadow duration-200">
            <h2 className="text-md font-bold text-[#0F172A] mb-1.5 flex items-center gap-2">
              <Database className="w-5 h-5 text-[#FF6B00]" />
              <span>Data & Privacy Control</span>
            </h2>
            <p className="text-xs text-[#64748B] mb-5">Administer manual operations, reset study progress tables, or format account credentials</p>

            <div className="space-y-4">
              
              {/* Export Data Button (Secondary style, white bg with subtle border) */}
              <div className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#0F172A]">Export Workspace Data</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Convert database and files into studyhub .zip package to download</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleExportData}
                  icon={<Download className="w-4 h-4 text-slate-500" />}
                >
                  Export Data
                </Button>
              </div>

              {/* Import Data Button */}
              <div className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#0F172A]">Load Workspace Data</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Restore your database and files from a studyhub .zip package</p>
                </div>
                <div>
                  <input
                    type="file"
                    accept=".zip"
                    ref={importInputRef}
                    onChange={handleImportDataChange}
                    className="hidden"
                    id="import-data-upload"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    loading={restoring}
                    onClick={() => importInputRef.current?.click()}
                    icon={<Upload className="w-4 h-4 text-slate-500" />}
                  >
                    Import Data
                  </Button>
                </div>
              </div>

              {/* Reset progress (Warning amber style) */}
              <div className="p-4 rounded-xl border border-amber-100/50 bg-amber-50/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] inline-block" />
                    <span>Clear Completed Tasks & Progress</span>
                  </h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Delete finished todo items and recalculate subjects status back to 0%</p>
                </div>
                <Button
                  type="button"
                  variant="warning"
                  onClick={handleResetProgress}
                  loading={clearing}
                  icon={<RotateCcw className="w-4 h-4 text-white" />}
                >
                  Reset Progress
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-orange-100/50 bg-orange-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#FF6B00] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] inline-block" />
                    <span>Switch or Create New Account</span>
                  </h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">Logout to create a new profile or switch users</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleLogout}
                  icon={<LogOut className="w-4 h-4 text-slate-500" />}
                >
                  Logout
                </Button>
              </div>

              {/* Delete Account (Danger red style) */}
              <div className="p-4 rounded-xl border border-red-100/50 bg-red-50/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] inline-block" />
                    <span>Delete Workspace Account</span>
                  </h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">🚨 Wipes all custom study data, class notes, uploaded resources & system logs</p>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  onClick={handleDeleteAccount}
                  loading={deleting}
                  icon={<Trash2 className="w-4 h-4 text-white" />}
                >
                  Delete Account
                </Button>
              </div>

            </div>
          </div>

        </div>

      </div>
  );
}
