const fs = require('fs');
let code = fs.readFileSync('src/components/Quizzes.tsx', 'utf8');

code = code.replace(
  `    const isCompleted = quiz.status === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) { 
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      if (quiz.status === 'Submitted') { 
         return { border: 'border-blue-100', bg: 'bg-blue-50/75', text: 'text-blue-500', icon: 'hourglass_top' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'schedule' };
    };`,
  `    const normalizedStatus = getNormalizedStatus(quiz);
    const isCompleted = normalizedStatus === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) { 
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'schedule' };
    };`
);

code = code.replace(
  `              {quiz.status === 'Pending' ? (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-meta)]">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">schedule</span>
                  {quizTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              ) : (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-blue-600 font-bold">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">send</span>
                  Completed
                </span>
              )}`,
  `              {normalizedStatus === 'Pending' ? (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-meta)]">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">schedule</span>
                  {quizTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              ) : (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-emerald-600 font-bold">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">check_circle</span>
                  Completed
                </span>
              )}`
);

code = code.replace(
  `            {quiz.status === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Submitted'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 bg-white shadow-xs"
              >
                Submit
              </button>
            )}
            
            {quiz.status === 'Submitted' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Completed'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {quiz.status === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}`,
  `            {normalizedStatus === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Completed'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 bg-white shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {normalizedStatus === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}`
);

code = code.replace(
  `  const pendingQuizzes = sortedAndFiltered.filter(q => new Date(q.start_time) >= now);
  const completedQuizzes = sortedAndFiltered.filter(q => new Date(q.start_time) < now);`,
  `  const pendingQuizzes = sortedAndFiltered.filter(q => getNormalizedStatus(q) === 'Pending');
  const completedQuizzes = sortedAndFiltered.filter(q => getNormalizedStatus(q) === 'Completed');`
);

fs.writeFileSync('src/components/Quizzes.tsx', code);
