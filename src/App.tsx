import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Subjects from './components/Subjects';
import Assignments from './components/Assignments';
import Quizzes from './components/Quizzes';
import Notes from './components/Notes';
import Tasks from './components/Tasks';
import CalendarView from './components/Calendar';
import SubjectDetail from './components/SubjectDetail';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import { Toaster } from 'react-hot-toast';
import GlobalSearch from './components/GlobalSearch';
import Onboarding from './components/Onboarding';
import FloatingActionButton from './components/common/FloatingActionButton';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(new Set(['dashboard']));
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('hasOnboarded')) {
      setNeedsOnboarding(true);
    }
  }, []);

  useEffect(() => {
    setVisitedTabs(prev => new Set(prev).add(activeTab));
  }, [activeTab]);

  const handleSubjectClick = (id: number) => {
    setSelectedSubjectId(id);
    setActiveTab('subject_detail');
  };

  const handleAcademicRoute = (tab: 'assignments' | 'quizzes' | 'tasks', subjectId?: number | null) => {
    setSelectedSubjectId(subjectId ?? null);
    setActiveTab(tab);
  };

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasOnboarded', 'true');
    setNeedsOnboarding(false);
  };

  const renderContent = () => {
    return (
      <>
        <div className={activeTab === 'dashboard' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('dashboard') && <Dashboard setActiveTab={setActiveTab} onAcademicRoute={handleAcademicRoute} onSubjectSelect={handleSubjectClick} />}
        </div>
        <div className={activeTab === 'calendar' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('calendar') && <CalendarView />}
        </div>
        <div className={activeTab === 'subjects' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('subjects') && <Subjects onSubjectClick={handleSubjectClick} />}
        </div>
        <div className={activeTab === 'subject_detail' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('subject_detail') && selectedSubjectId && <SubjectDetail subjectId={selectedSubjectId} onBack={() => setActiveTab('subjects')} />}
        </div>
        <div className={activeTab === 'assignments' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('assignments') && <Assignments subjectId={selectedSubjectId ?? undefined} />}
        </div>
        <div className={activeTab === 'quizzes' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('quizzes') && <Quizzes subjectId={selectedSubjectId ?? undefined} />}
        </div>
        <div className={activeTab === 'notes' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('notes') && <Notes />}
        </div>
        <div className={activeTab === 'tasks' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('tasks') && <Tasks subjectId={selectedSubjectId ?? undefined} />}
        </div>
        <div className={activeTab === 'notifications' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('notifications') && <Notifications setActiveTab={setActiveTab} />}
        </div>
        <div className={activeTab === 'settings' ? 'block animate-[fadeIn_0.15s_ease-out]' : 'hidden'}>
          {visitedTabs.has('settings') && <Settings />}
        </div>
      </>
    );
  };

  return (
    <div className="app-shell bg-[var(--color-surface)] font-display min-h-screen relative overflow-x-hidden selection:bg-[var(--color-primary)] selection:text-white text-[var(--color-text)] tracking-tight">
      {needsOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
      <div className="min-h-screen">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        
        {/* Mobile Sidebar Backdrop */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-slate-900/40 z-45 lg:hidden animate-[fadeIn_0.2s_ease-out] backdrop-blur-xs"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        <main className="ml-0 lg:ml-[200px] flex flex-col h-screen overflow-x-hidden overflow-y-auto bg-[var(--color-surface)]">
          <header className="sticky top-0 z-40 bg-[rgba(255,255,255,0.9)] backdrop-blur-xl border-b border-[var(--color-border)] px-3 sm:px-4 lg:px-5 w-full shadow-[0_1px_0_rgba(15,23,42,0.03),0_10px_24px_rgba(15,23,42,0.04)]">
            <div className="mx-auto flex h-[58px] w-full max-w-[1120px] items-center justify-between gap-3 sm:gap-4">
              {/* Mobile Hamburger Menu */}
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors cursor-pointer shrink-0"
                aria-label="Toggle Sidebar"
              >
                <span className="material-symbols-outlined text-[20px] sm:text-[24px]">menu</span>
              </button>
              <div className="ml-auto w-full max-w-[620px] lg:max-w-[660px]">
                <GlobalSearch setActiveTab={setActiveTab} />
              </div>
            </div>
          </header>
          <div className="p-3 sm:p-6 lg:p-6 flex-1 w-full max-w-full overflow-visible bg-[var(--color-surface)] pb-12">
            {renderContent()}
          </div>
        </main>
      </div>
      <FloatingActionButton activeTab={activeTab} />
      <Toaster 
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#ffffff',
            color: '#1f2937',
            border: '1px solid #e5e7eb',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          },
        }}
      />
    </div>
  );
}
