import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';

export default function Onboarding({ onComplete }: { onComplete: () => void }) {
  const { user, setUser } = useAppContext();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      setUser({ ...user, name: name.trim(), email: email.trim() || 'student@studyhub.com' });
      // Notify backend to update settings
      fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_name: name.trim(),
          email: email.trim() || 'student@studyhub.com',
          theme: 'light',
          email_notifications: true,
          push_notifications: false,
          profile_pic: user.avatar,
          auto_backup_enabled: false,
          backup_path: ''
        })
      }).catch(err => console.error("Failed to update user on backend:", err));
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-[fadeIn_0.3s_ease-out]">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-orange-500/[0.08] to-transparent rounded-tr-3xl rounded-bl-full pointer-events-none"></div>
        
        <div className="w-16 h-16 rounded-2xl bg-orange-500 flex items-center justify-center text-white mb-6 shadow-[0_8px_24px_rgba(255,107,0,0.28)] mx-auto">
          <span className="material-symbols-outlined text-3xl font-bold">school</span>
        </div>
        
        <div className="text-center mb-8">
          <h2 className="text-2xl font-title font-extrabold text-slate-900 tracking-tight">Welcome to StudyHub</h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium">Let's set up your profile to personalize your experience.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Your Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Student"
              className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors placeholder-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email Address (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors placeholder-slate-400"
            />
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full py-3.5 rounded-2xl bg-[#ff6b00] hover:bg-[#ff5100] text-white font-extrabold uppercase tracking-wider text-[13px] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_8px_24px_rgba(255,107,0,0.25)] hover:shadow-[0_12px_28px_rgba(255,107,0,0.35)] hover:-translate-y-1 active:translate-y-0"
            >
              Get Started
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
