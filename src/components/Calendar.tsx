import React, { useState, useEffect } from 'react';
import Button from './common/Button';
import { SearchInput } from './SearchInput';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  parseISO,
  isToday as checkIsToday
} from 'date-fns';

const getSafeDate = (dateStr: string | null | undefined): Date => {
  if (!dateStr) return new Date(NaN);
  try {
    // If it's a date-only string like YYYY-MM-DD, append T12:00:00 to avoid UTC timezone shifts
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return parseISO(`${dateStr}T12:00:00`);
    }
    return parseISO(dateStr);
  } catch (e) {
    return new Date(NaN);
  }
};
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  CheckCircle2, 
  FileText, 
  HelpCircle, 
  X, 
  Plus, 
  Layers, 
  AlertTriangle,
  Info
} from 'lucide-react';

interface Subject {
  id: number;
  name: string;
  color: string;
}

interface EventItem {
  id: number;
  title: string;
  date: string; // ISO string
  type: 'task' | 'assignment' | 'quiz';
  subject_id?: number;
  status?: string;
  time?: string;
  description?: string;
}

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  
  const [events, setEvents] = useState<EventItem[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredEvents = events.filter(e => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = (e.title || '').toLowerCase().includes(q);
    const descMatch = (e.description || '').toLowerCase().includes(q);
    const typeMatch = (e.type || '').toLowerCase().includes(q);
    const sub = subjects.find(s => s.id === e.subject_id);
    const subjectMatch = sub ? sub.name.toLowerCase().includes(q) : false;
    return titleMatch || descMatch || typeMatch || subjectMatch;
  });
  
  // Modals state
  const [selectedDayEvents, setSelectedDayEvents] = useState<{date: Date, events: EventItem[]} | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedEventDetails, setSelectedEventDetails] = useState<EventItem | null>(null);

  // Form State for local or api task list
  const [newEventType, setNewEventType] = useState<'task' | 'assignment' | 'quiz'>('task');
  const [newForm, setNewForm] = useState({
    title: '',
    description: '',
    subject_id: '',
    due_date: format(new Date(), 'yyyy-MM-dd'),
    priority: 'Medium',
    is_required: false,
    term: 'Pre-Mids',
    time: ''
  });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const nextWeek = () => setCurrentDate(addDays(currentDate, 7));
  const prevWeek = () => setCurrentDate(addDays(currentDate, -7));
  
  const nextDay = () => setCurrentDate(addDays(currentDate, 1));
  const prevDay = () => setCurrentDate(addDays(currentDate, -1));

  const fetchData = async () => {
    try {
      const [subjectsRes, tasksRes, assignmentsRes, quizzesRes] = await Promise.all([
        fetch('/api/subjects'),
        fetch('/api/tasks'),
        fetch('/api/assignments'),
        fetch('/api/quizzes')
      ]);

      const subjectsData = await subjectsRes.json();
      const tasksData = await tasksRes.json();
      const assignmentsData = await assignmentsRes.json();
      const quizzesData = await quizzesRes.json();

      setSubjects(subjectsData);

      const allEvents: EventItem[] = [
        ...tasksData.map((t: any) => ({
          id: t.id,
          title: t.title,
          date: t.due_date,
          type: 'task',
          subject_id: t.subject_id,
          status: t.status === 'Completed' ? 'completed' : 'pending',
          description: t.description || ''
        })),
        ...assignmentsData.map((a: any) => ({
          id: a.id,
          title: a.title,
          date: a.due_date,
          type: 'assignment',
          subject_id: a.subject_id,
          status: a.status,
          description: a.description || ''
        })),
        ...quizzesData.map((q: any) => {
          let timeFormatted = undefined;
          try {
            if (q.start_time) {
              const d = getSafeDate(q.start_time);
              if (!isNaN(d.getTime())) {
                timeFormatted = format(d, 'h:mm a');
              }
            }
          } catch (e) {}
          return {
            id: q.id,
            title: q.title,
            date: q.start_time,
            type: 'quiz',
            subject_id: q.subject_id,
            time: timeFormatted,
            status: q.status || 'pending',
            description: q.description || ''
          };
        })
      ].filter(e => {
        if (!e.date) return false;
        try {
          return !isNaN(getSafeDate(e.date).getTime());
        } catch (err) {
          return false;
        }
      });

      setEvents(allEvents);
    } catch (error) {
      console.error('Error fetching calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // The calendar tab doesn't unmount, it just toggles the 'block' vs 'hidden' class on its parent.
    // We observe the parent element to refetch data when the tab is shown.
    const wrapper = document.getElementById('calendar-view-wrapper');
    const parentContainer = wrapper?.parentElement;
    
    if (parentContainer) {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
            if (parentContainer.classList.contains('block') && !parentContainer.classList.contains('hidden')) {
              fetchData();
            }
          }
        });
      });
      observer.observe(parentContainer, { attributes: true });
      return () => observer.disconnect();
    }
  }, []);

  // Sync date input in form when selectedDate changes
  useEffect(() => {
    setNewForm(f => ({ ...f, due_date: format(selectedDate, 'yyyy-MM-dd') }));
  }, [selectedDate]);

  const isOverdue = (event: EventItem) => {
    if (!event.date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let eventDate;
    try {
      eventDate = getSafeDate(event.date);
      eventDate.setHours(0, 0, 0, 0);
    } catch (e) {
      return false;
    }
    
    const isCompleted = 
      event.status?.toLowerCase() === 'completed' || 
      event.status?.toLowerCase() === 'submitted' ||
      event.status?.toLowerCase() === 'graded' ||
      event.status?.toLowerCase() === 'done';
      
    return eventDate < today && !isCompleted;
  };

  const getSubject = (subjectId?: number) => {
    return subjects.find(s => s.id === subjectId);
  };

  // Color mappings based on user specifications
  const getEventStyleClasses = (event: EventItem) => {
    const isEventOverdue = isOverdue(event);
    const isCompleted = event.status?.toLowerCase() === 'completed' || event.status?.toLowerCase() === 'submitted';

    if (isCompleted) {
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-150',
        dot: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]',
        accentColor: '#10B981'
      };
    }

    if (isEventOverdue) {
      return {
        bg: 'bg-rose-50 text-rose-800 border-rose-150',
        dot: 'bg-rose-500 shadow-[0_0_6px_rgba(239,68,68,0.5)]',
        accentColor: '#EF4444'
      };
    }

    switch (event.type) {
      case 'assignment':
        return {
          bg: 'bg-orange-50 text-orange-800 border-orange-150',
          dot: 'bg-[#FF6B00] shadow-[0_0_6px_rgba(255,107,0,0.5)]',
          accentColor: '#FF6B00'
        };
      case 'quiz':
        return {
          bg: 'bg-indigo-50 text-indigo-800 border-indigo-150',
          dot: 'bg-[#8B5CF6] shadow-[0_0_6px_rgba(139,92,246,0.5)]',
          accentColor: '#8B5CF6'
        };
      case 'task':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-150',
          dot: 'bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.5)]',
          accentColor: '#10B981'
        };
      default:
        return {
          bg: 'bg-slate-50 text-slate-800 border-slate-150',
          dot: 'bg-slate-400',
          accentColor: '#64748B'
        };
    }
  };

  const getEventIcon = (type: string, size = "w-3 h-3") => {
    switch (type) {
      case 'task': return <CheckCircle2 className={`${size}`} />;
      case 'assignment': return <FileText className={`${size}`} />;
      case 'quiz': return <HelpCircle className={`${size}`} />;
      default: return <Clock className={`${size}`} />;
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', newForm.title);
      formData.append('description', newForm.description);
      formData.append('subject_id', newForm.subject_id);
      formData.append('is_required', newForm.is_required.toString());

      let endpoint = '';
      if (newEventType === 'task') {
        endpoint = '/api/tasks';
        formData.append('due_date', newForm.due_date);
        formData.append('priority', newForm.priority);
        formData.append('task_type', 'Task');
      } else if (newEventType === 'assignment') {
        endpoint = '/api/assignments';
        formData.append('due_date', newForm.due_date);
        formData.append('term', newForm.term);
      } else {
        endpoint = '/api/quizzes';
        // Quizzes start_time format: ISO date + optionally time
        const dt = newForm.time ? `${newForm.due_date}T${newForm.time}` : `${newForm.due_date}T09:00:00`;
        formData.append('start_time', dt);
        formData.append('term', newForm.term);
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        // Clear variables
        setNewForm({
          title: '',
          description: '',
          subject_id: subjects[0]?.id?.toString() || '',
          due_date: format(selectedDate, 'yyyy-MM-dd'),
          priority: 'Medium',
          is_required: false,
          term: 'Pre-Mids',
          time: ''
        });
        fetchData();
      } else {
        console.error("Failed server response trying to save event");
      }
    } catch (err) {
      console.error("Error creating event", err);
    }
  };

  const handleDeleteEvent = async (event: EventItem) => {
    if (!confirm('Are you sure you want to delete this scheduled event?')) return;
    try {
      let endpoint = '';
      if (event.type === 'task') {
        endpoint = `/api/tasks/${event.id}`;
      } else if (event.type === 'assignment') {
        endpoint = `/api/assignments/${event.id}`;
      } else {
        endpoint = `/api/quizzes/${event.id}`;
      }

      const res = await fetch(endpoint, { method: 'DELETE' });
      if (res.ok) {
        setSelectedEventDetails(null);
        setSelectedDayEvents(null);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to delete event", err);
    }
  };

  const handleCellClick = (cloneDay: Date, dayEvents: EventItem[], e: React.MouseEvent) => {
    // Prevent overriding if clicking a direct event is done (they handle details separately)
    const target = e.target as HTMLElement;
    if (target.closest('.event-chip')) {
      return;
    }
    
    setSelectedDate(cloneDay);
    if (dayEvents.length > 0) {
      setSelectedDayEvents({ date: cloneDay, events: dayEvents });
    } else {
      setIsAddModalOpen(true);
    }
  };

  const renderHeader = () => {
    return (
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-3 pt-1.5 text-left">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100/50 flex items-center justify-center border border-orange-100 shadow-xs shrink-0">
            <CalendarIcon className="w-4.5 h-4.5 text-[#FF6B00]" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">Calendar</h2>
            <p className="text-slate-505 text-xs sm:text-xs font-semibold leading-relaxed">Manage your schedule and deadlines</p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          {/* View Mode Toggle */}
          <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 self-start sm:self-auto shrink-0">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1.5 rounded-lg text-xs sm:text-xs font-black uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                  viewMode === mode 
                    ? 'bg-white text-slate-900 shadow-xs font-extrabold' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button 
              onClick={goToToday}
              className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-900 hover:bg-slate-50 hover:border-slate-300 active:scale-95 transition-all text-xs sm:text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              Today
            </button>
            <div className="flex items-center justify-between gap-1 bg-white border border-slate-200 rounded-xl p-0.5 shadow-xs flex-1 sm:flex-none">
              <button 
                onClick={viewMode === 'month' ? prevMonth : viewMode === 'week' ? prevWeek : prevDay}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition-colors"
                title="Previous"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-slate-950 text-xs sm:text-xs font-bold min-w-[95px] sm:min-w-[120px] text-center px-0.5 whitespace-nowrap leading-none select-none">
                {viewMode === 'month' 
                  ? format(currentDate, 'MMMM yyyy') 
                  : viewMode === 'week'
                    ? `Week of ${format(startOfWeek(currentDate), 'MMM d')}`
                    : format(currentDate, 'MMM d, yyyy')
                }
              </span>
              <button 
                onClick={viewMode === 'month' ? nextMonth : viewMode === 'week' ? nextWeek : nextDay}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition-colors"
                title="Next"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>
    );
  };

  const renderDaysHeader = () => {
    const days = [];
    const startDate = startOfWeek(currentDate);

    for (let i = 0; i < 7; i++) {
      days.push(
        <div 
          key={i} 
          className="text-center py-2.5 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-300"
        >
          {format(addDays(startDate, i), 'EEE')}
        </div>
      );
    }
    return <div className="grid grid-cols-7 bg-slate-50/50 rounded-t-2xl border-b border-slate-300">{days}</div>;
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const dateFormat = "d";
    const rows = [];
    let days = [];
    let day = startDate;

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const cloneDay = day;
        const formattedDate = format(day, dateFormat);
        
        // Find events for this day
        const dayEvents = filteredEvents.filter(e => {
          try {
            return isSameDay(getSafeDate(e.date), cloneDay);
          } catch (err) {
            return false;
          }
        });

        const isCurrentMonth = isSameMonth(day, monthStart);
        const isDayToday = checkIsToday(day);
        const isDaySelected = isSameDay(day, selectedDate);

        // Max 2 events before showing +more
        const displayedEvents = dayEvents.slice(0, 2);
        const hiddenEventsCount = dayEvents.length - displayedEvents.length;

        days.push(
          <div
            key={day.toString()}
            onClick={(e) => handleCellClick(cloneDay, dayEvents, e)}
            className={`min-h-[48px] sm:min-h-[110px] p-1 sm:p-2 border-r border-b border-slate-300 flex flex-col justify-between sm:justify-start transition-all cursor-pointer relative ${
              !isCurrentMonth 
                ? 'bg-slate-50/40 text-slate-400' 
                : 'bg-white text-slate-800'
            } ${
              isDaySelected 
                ? 'bg-orange-50/20 shadow-inner' 
                : 'hover:bg-slate-50/60'
            }`}
          >
            {/* Top row of day cell */}
            <div className="flex justify-center sm:justify-between items-center mb-0 sm:mb-1 select-none">
              <span className={`text-xs sm:text-xs font-black w-4.5 h-4.5 sm:w-6.5 sm:h-6.5 flex items-center justify-center rounded-lg sm:rounded-xl transition-all ${
                isDayToday 
                  ? 'bg-[#FF6B00] text-white shadow-md shadow-orange-500/20 ring-1 sm:ring-2 ring-orange-100' 
                  : isSameDay(day, selectedDate)
                    ? 'bg-orange-100/75 text-[#FF6B00]'
                    : 'text-slate-600'
              }`}>
                {formattedDate}
              </span>
              
              {dayEvents.length > 0 && (
                <span className="hidden sm:inline-block text-xs font-bold px-1.5 py-0.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 scale-90">
                  {dayEvents.length} items
                </span>
              )}
            </div>
            
            {/* Cell events stack on desktop */}
            <div className="hidden sm:flex flex-col gap-1.5 flex-1 justify-start">
              {displayedEvents.map(event => {
                const colors = getEventStyleClasses(event);
                const sub = getSubject(event.subject_id);
                return (
                  <div 
                    key={`${event.type}-${event.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEventDetails(event);
                    }}
                    className={`event-chip text-xs px-2 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer transition-all duration-150 active:scale-95 shadow-xs truncate select-none ${colors.bg}`}
                    title={`${event.type.toUpperCase()}: ${event.title} (${sub?.name || 'General'})`}
                  >
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${colors.dot}`} />
                    <span className="truncate font-bold tracking-tight text-xs">
                      {event.title}
                    </span>
                  </div>
                );
              })}
              
              {/* Show "+n more" if needed */}
              {hiddenEventsCount > 0 && (
                <div 
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDate(cloneDay);
                    setSelectedDayEvents({ date: cloneDay, events: dayEvents });
                  }}
                  className="text-xs font-black text-[#FF6B00] bg-orange-50/50 hover:bg-orange-50 px-1.5 py-1 rounded-lg border border-orange-100/60 text-center select-none cursor-pointer mt-0.5 transition-colors"
                >
                  +{hiddenEventsCount} more
                </div>
              )}
            </div>

            {/* Cell event dots on mobile to keep items perfectly legible */}
            <div className="flex sm:hidden flex-wrap gap-0.5 justify-center mt-1 w-full max-h-4 overflow-hidden">
              {dayEvents.map(event => {
                const colors = getEventStyleClasses(event);
                return (
                  <div key={`${event.type}-${event.id}`} className={`w-1 h-1 rounded-full shrink-0 ${colors.dot}`} />
                );
              })}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }
    return (
      <div className="flex flex-col bg-white rounded-b-2xl overflow-hidden shadow-sm border border-slate-300">
        {rows}
      </div>
    );
  };

  const renderWeekView = () => {
    const start = startOfWeek(currentDate);
    const days = [];

    for (let i = 0; i < 7; i++) {
      const cloneDay = addDays(start, i);
      const isDayToday = checkIsToday(cloneDay);
      const isDaySelected = isSameDay(cloneDay, selectedDate);
      
      const dayEvents = filteredEvents.filter(e => {
        try {
          return isSameDay(getSafeDate(e.date), cloneDay);
        } catch (err) {
          return false;
        }
      });

      days.push(
        <div 
          key={cloneDay.toString()} 
          onClick={() => {
            setSelectedDate(cloneDay);
          }}
          className={`flex-1 p-3 border-r md:border-r border-b md:border-b-0 border-slate-300 flex flex-col min-h-[140px] md:min-h-[300px] transition-all cursor-pointer ${
            isDaySelected ? 'bg-orange-50/20' : 'bg-white hover:bg-slate-50/50'
          }`}
        >
          {/* Weekday indicator */}
          <div className="flex flex-col items-center mb-4 border-b border-slate-200 pb-2 bg-slate-50/50 rounded-xl p-2 select-none">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">
              {format(cloneDay, 'EEEE').substring(0, 3)}
            </span>
            <span className={`text-base font-black w-8 h-8 flex items-center justify-center rounded-xl my-1 transition-all ${
              isDayToday 
                ? 'bg-[#FF6B00] text-white shadow-md shadow-orange-500/20' 
                : isDaySelected
                  ? 'bg-orange-100 text-[#FF6B00]'
                  : 'text-slate-800'
            }`}>
              {format(cloneDay, 'd')}
            </span>
            <span className="text-xs font-bold text-slate-500">{dayEvents.length} Tasks</span>
          </div>

          <div className="flex flex-col gap-2 flex-1 overflow-y-auto">
            {dayEvents.length === 0 ? (
              <span className="text-xs text-slate-300 text-center font-medium my-auto select-none">No Events</span>
            ) : (
              dayEvents.map(event => {
                const colors = getEventStyleClasses(event);
                const sub = getSubject(event.subject_id);
                return (
                  <div
                    key={`${event.type}-${event.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEventDetails(event);
                    }}
                    className={`p-2 rounded-xl border flex flex-col gap-1.5 transition-all duration-150 hover:-translate-y-px active:translate-y-0 text-left cursor-pointer ${colors.bg}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
                      <span className="text-xs font-black uppercase tracking-wider text-slate-400 select-none">{event.type}</span>
                    </div>
                    <span className="text-xs font-extrabold leading-snug line-clamp-2">
                      {event.title}
                    </span>
                    {sub && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-white/70 border border-slate-200 font-bold max-w-fit truncate">
                        {sub.name}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col md:flex-row bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {days}
      </div>
    );
  };

  const renderDayView = () => {
    const dayEvents = events.filter(e => {
      try {
        return isSameDay(getSafeDate(e.date), selectedDate);
      } catch (err) {
        return false;
      }
    });

    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Selected Date Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col items-center justify-center text-center select-none h-fit">
          <CalendarIcon className="w-12 h-12 text-[#FF6B00] mb-4 stroke-[1.5]" />
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest leading-none mb-1">
            {format(selectedDate, 'EEEE')}
          </h3>
          <h2 className="text-[28px] sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            {format(selectedDate, 'd')}
          </h2>
          <p className="text-slate-800 text-sm font-black mb-4">
            {format(selectedDate, 'MMMM yyyy')}
          </p>
          <div className="w-full border-t border-slate-200 pt-4 flex justify-around">
            <div className="flex flex-col">
              <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Events</span>
              <span className="text-lg font-black text-[#FF6B00]">{dayEvents.length}</span>
            </div>
          </div>
          
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="w-full mt-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#D94F00] text-white font-bold text-xs transition-colors shadow-xs active:scale-98 flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Day Event
          </button>
        </div>

        {/* Right Side: Timeline of elements */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
            <h3 className="text-sm font-extrabold text-slate-900 tracking-tight uppercase">Daily Schedule</h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              {format(selectedDate, 'PPP')}
            </span>
          </div>

          <div className="flex flex-col gap-3.5 flex-1 min-h-[250px] justify-center">
            {dayEvents.length === 0 ? (
              <div className="flex flex-col items-center py-10 px-4 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mb-3 text-slate-400">
                  <Info className="w-5 h-5 text-slate-400" />
                </div>
                <h4 className="text-xs font-bold text-slate-800 mb-1">Schedule is clear</h4>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">No scheduled tasks, quizzes, or assignments for this day.</p>
              </div>
            ) : (
              dayEvents.map(event => {
                const colors = getEventStyleClasses(event);
                const sub = getSubject(event.subject_id);
                return (
                  <div
                    key={`${event.type}-${event.id}`}
                    onClick={() => setSelectedEventDetails(event)}
                    className="p-3.5 rounded-2xl border bg-slate-50/50 hover:bg-slate-50 transition-all border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors.bg} border shrink-0`}>
                        {getEventIcon(event.type, "w-4.5 h-4.5")}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF6B00]">
                          {event.type}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 leading-tight">
                          {event.title}
                        </h4>
                        {event.description && (
                          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5 font-medium">
                            {event.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                      {sub && (
                        <span className="text-xs px-2 py-0.5 rounded bg-white text-slate-700 font-bold border border-slate-200">
                          {sub.name}
                        </span>
                      )}
                      
                      {event.time && (
                        <span className="text-xs px-2 py-0.5 rounded bg-white text-slate-500 font-bold border border-slate-200 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {event.time}
                        </span>
                      )}
                      
                      <span className={`text-xs px-2 py-0.5 rounded font-black uppercase tracking-wider ${colors.bg} border`}>
                        {event.status || 'pending'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderLegend = () => {
    return (
      <div className="flex flex-wrap gap-x-5 gap-y-2 items-center justify-center text-xs py-2 px-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#FF6B00] shadow-[0_0_6px_rgba(255,107,0,0.5)]"></div>
          <span className="text-slate-800 text-xs font-bold">Assignment</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] shadow-[0_0_6px_rgba(139,92,246,0.5)]"></div>
          <span className="text-slate-800 text-xs font-bold">Quiz</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.5)]"></div>
          <span className="text-slate-800 text-xs font-bold">Task</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shadow-[0_0_6px_rgba(239,68,68,0.5)]"></div>
          <span className="text-slate-800 text-xs font-bold">Overdue</span>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-[#FF6B00] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div id="calendar-view-wrapper" className="flex flex-col gap-5 min-h-screen animate-[fadeIn_0.5s_ease-out] pb-24 relative text-left">
      {renderHeader()}
      
      {/* Search and Legend Section */}
      <div className="flex flex-col md:flex-row items-center gap-4 justify-between w-full">
        {/* Search Input */}
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search events, subjects, tasks..."
          wrapperClassName="w-full md:max-w-md"
          className="rounded-full"
        />
        
        <div className="w-full md:w-auto md:ml-auto">
          {renderLegend()}
        </div>
      </div>

      {/* Main Container */}
      <main className="transition-all duration-300">
        {viewMode === 'month' && (
          <div className="flex flex-col gap-5">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-1 md:p-3 overflow-hidden animate-[fadeIn_0.3s_ease-out]">
              {renderDaysHeader()}
              {renderCells()}
            </div>
            
            {/* Mobile Daily Agenda Card to keep events highly readable on portrait screens */}
            <div className="block sm:hidden bg-white rounded-3xl border border-slate-200 shadow-sm p-4 text-left">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-3">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-orange-500">today</span>
                  Agenda: {format(selectedDate, 'MMM d, yyyy')}
                </h3>
                <span className="text-xs font-black text-slate-400">
                  {filteredEvents.filter(e => {
                    try { return isSameDay(getSafeDate(e.date), selectedDate); } catch { return false; }
                  }).length} items
                </span>
              </div>
              
              {(() => {
                const dayEvents = filteredEvents.filter(e => {
                  try {
                    return isSameDay(getSafeDate(e.date), selectedDate);
                  } catch (err) {
                    return false;
                  }
                });
                
                if (dayEvents.length === 0) {
                  return (
                    <div className="py-4 text-center">
                      <p className="text-xs text-slate-400 font-semibold">
                        Your schedule is completely clear!
                      </p>
                    </div>
                  );
                }
                
                return (
                  <div className="flex flex-col gap-2">
                    {dayEvents.map(event => {
                      const colors = getEventStyleClasses(event);
                      const sub = getSubject(event.subject_id);
                      return (
                        <div 
                          key={`${event.type}-${event.id}`}
                          onClick={() => setSelectedEventDetails(event)}
                          className="flex items-center justify-between p-3 bg-slate-50/70 border border-slate-150 rounded-2xl cursor-pointer hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-2 h-2 rounded-full shrink-0 ${colors.dot}`} />
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-900 leading-tight truncate">{event.title}</h4>
                              {sub && (
                                <span className="text-xs text-[#FF6B00] font-black uppercase tracking-wider block mt-0.5">{sub.name}</span>
                              )}
                            </div>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 whitespace-nowrap ${colors.bg} border`}>
                            {event.type}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
        
        {viewMode === 'week' && renderWeekView()}
        
        {viewMode === 'day' && renderDayView()}
      </main>

      {/* Events List Modal for a selected day (triggered when click on +more or cells) */}
      {selectedDayEvents && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-slate-500" />
                <h3 className="text-xs font-black text-slate-900 uppercase">
                  Events on {format(selectedDayEvents.date, 'MMMM d, yyyy')}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedDayEvents(null)}
                className="p-1 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar flex flex-col gap-3">
              {selectedDayEvents.events.length === 0 ? (
                <p className="text-slate-400 text-xs text-center py-6 font-medium">No schedule items for this day.</p>
              ) : (
                selectedDayEvents.events.map(event => {
                  const colors = getEventStyleClasses(event);
                  const sub = getSubject(event.subject_id);
                  return (
                    <div 
                      key={`${event.type}-${event.id}`}
                      onClick={() => {
                        setSelectedEventDetails(event);
                      }}
                      className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 flex items-start gap-3 transition-colors cursor-pointer text-left"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${colors.bg}`}>
                        {getEventIcon(event.type, "w-4 h-4")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-bold text-slate-900 leading-snug truncate pr-2">
                            {event.title}
                          </h4>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${colors.bg}`}>
                            {event.type}
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mt-2">
                          {sub && (
                            <span className="flex items-center gap-0.5 text-slate-500 font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200">
                              {sub.name}
                            </span>
                          )}
                          {event.time && (
                            <span className="flex items-center gap-0.5 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                              <Clock className="w-2.5 h-2.5 text-slate-400" />
                              <span>{event.time}</span>
                            </span>
                          )}
                          {isOverdue(event) && (
                            <span className="flex items-center gap-0.5 bg-red-50 text-red-600 px-1.5 py-0.5 rounded border border-red-100 font-black">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>OVERDUE</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-slate-200 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => {
                  setSelectedDayEvents(null);
                  setIsAddModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#D94F00] text-white btn-white-text font-bold text-xs transition-colors shadow-xs"
              >
                Add Event
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Event Details Modal */}
      {selectedEventDetails && (
        <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border border-slate-150 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl relative">
            
            {/* Header style using category specific colors */}
            <div className={`p-5 text-left border-b border-slate-200 ${getEventStyleClasses(selectedEventDetails).bg}`}>
              <div className="flex justify-between items-start mb-2">
                <span className="flex items-center gap-1 font-black text-xs uppercase tracking-widest leading-none">
                  {getEventIcon(selectedEventDetails.type, "w-3.5 h-3.5")}
                  {selectedEventDetails.type}
                </span>
                <button 
                  onClick={() => setSelectedEventDetails(null)}
                  className="p-1 rounded-lg bg-white/50 hover:bg-white text-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-sm font-black text-slate-900 leading-snug">
                {selectedEventDetails.title}
              </h3>
            </div>

            {/* Content Body */}
            <div className="p-5 flex flex-col gap-4 text-left">
              {/* Optional Description */}
              {selectedEventDetails.description && (
                <div className="flex flex-col gap-1 select-text">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Description / Details</span>
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200 leading-relaxed">
                    {selectedEventDetails.description}
                  </p>
                </div>
              )}

              {/* Informative specs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-2.5 flex flex-col gap-0.5">
                  <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Date Scheduled</span>
                  <span className="text-xs font-bold text-slate-800">
                    {format(getSafeDate(selectedEventDetails.date), 'PPP')}
                  </span>
                </div>

                <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-2.5 flex flex-col gap-0.5">
                  <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Subject Category</span>
                  <span className="text-xs font-bold text-slate-800 truncate">
                    {getSubject(selectedEventDetails.subject_id)?.name || 'General Course'}
                  </span>
                </div>
                
                {selectedEventDetails.time && (
                  <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-2.5 flex flex-col gap-0.5">
                    <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Start Time</span>
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {selectedEventDetails.time}
                    </span>
                  </div>
                )}

                <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-2.5 flex flex-col gap-0.5">
                  <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Task Status</span>
                  <span className={`text-xs font-black capitalize ${
                    selectedEventDetails.status?.toLowerCase() === 'completed' ? 'text-emerald-600' : 'text-[#FF6B00]'
                  }`}>
                    {selectedEventDetails.status || 'Pending'}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer buttons */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-between items-center gap-2">
              <button
                onClick={() => handleDeleteEvent(selectedEventDetails)}
                className="px-4 py-2 rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 hover:border-red-100 border border-transparent font-bold text-xs transition-colors uppercase tracking-wider"
              >
                Delete Event
              </button>
              <button
                onClick={() => setSelectedEventDetails(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white btn-white-text font-bold text-xs transition-colors shadow-xs"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Add Event Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border border-slate-150 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl text-left">
            
            {/* Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-orange-50 rounded-xl border border-orange-100 text-[#FF6B00]">
                  <Layers className="w-5 h-5 animate-[pulse_1.5s_infinite]" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Create New Event</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase leading-none">Adding item to Schedule grid</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="p-5 flex flex-col gap-4">
              
              {/* Category selector */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1.5">Event Structure</label>
                <div className="grid grid-cols-3 gap-2 bg-slate-100 rounded-xl p-1 border border-slate-200">
                  {(['task', 'assignment', 'quiz'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setNewEventType(type)}
                      className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                        newEventType === type 
                          ? 'bg-white text-slate-900 shadow-sm' 
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Academic Title</label>
                <input
                  type="text"
                  required
                  value={newForm.title}
                  onChange={e => setNewForm({ ...newForm, title: e.target.value })}
                  placeholder="e.g. Midterm Lab, Final Project submission"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50"
                />
              </div>

              {/* Subject Select */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Select Subject Course</label>
                <select
                  required
                  value={newForm.subject_id}
                  onChange={e => setNewForm({ ...newForm, subject_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50 cursor-pointer"
                >
                  <option value="" disabled>Choose Subject...</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id.toString()}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Grid: Date & Specific details */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={newForm.due_date}
                    onChange={e => setNewForm({ ...newForm, due_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50 cursor-pointer"
                  />
                </div>

                {newEventType === 'quiz' ? (
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Quiz Start Time</label>
                    <input
                      type="time"
                      value={newForm.time}
                      onChange={e => setNewForm({ ...newForm, time: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50 cursor-pointer"
                    />
                  </div>
                ) : newEventType === 'task' ? (
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Priority Weight</label>
                    <select
                      value={newForm.priority}
                      onChange={e => setNewForm({ ...newForm, priority: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50 cursor-pointer"
                    >
                      <option value="Low">Low Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="High">High Priority</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Semester Term</label>
                    <select
                      value={newForm.term}
                      onChange={e => setNewForm({ ...newForm, term: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50 cursor-pointer"
                    >
                      <option value="Pre-Mids">Pre-Mids</option>
                      <option value="Mids">Mids</option>
                      <option value="Post-Mids">Post-Mids</option>
                      <option value="Finals">Finals</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Description / notes */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-1">Schedule Notes</label>
                <textarea
                  value={newForm.description}
                  onChange={e => setNewForm({ ...newForm, description: e.target.value })}
                  placeholder="Additional event details, expectations, or preparation guide..."
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-[#FF6B00] transition-all bg-slate-50/50 resize-none"
                />
              </div>

              {/* Required field */}
              <div className="flex items-center gap-2 select-none">
                <input
                  id="isRequiredField"
                  type="checkbox"
                  checked={newForm.is_required}
                  onChange={e => setNewForm({ ...newForm, is_required: e.target.checked })}
                  className="w-4 h-4 rounded-md border-slate-350 text-[#FF6B00] focus:ring-orange-400 cursor-pointer accent-[#FF6B00]"
                />
                <label htmlFor="isRequiredField" className="text-xs font-black text-slate-650 cursor-pointer tracking-tight">
                  This schedules as mandatory / required
                </label>
              </div>

              {/* Form buttons */}
              <div className="flex items-center gap-2.5 mt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAddModalOpen(false)}
                  fullWidth
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                >
                  Create Event
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
