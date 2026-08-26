const fs = require('fs');

let content = fs.readFileSync('src/components/Quizzes.tsx', 'utf8');

const regex = /const renderQuizCard = \([\s\S]*?return \([\s\S]*?\}\);/m;
const match = content.match(regex);
if (match) {
const replacement = `const renderQuizCard = (quiz: Quiz) => {
    const subject = subjects[quiz.subject_id];
    const nowTime = new Date();
    const quizTime = new Date(quiz.start_time);
    const isCompleted = quiz.status === 'Completed';

    const hoursRemaining = (quizTime.getTime() - nowTime.getTime()) / (1000 * 60 * 60);
    const timeDisplay = isCompleted ? 'Completed' : hoursRemaining < 0 ? 'Overdue' : hoursRemaining < 24 ? \`In \${Math.round(hoursRemaining)} hours\` : \`In \${Math.round(hoursRemaining / 24)} days\`;
    const formattedDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(quizTime);
    const formattedTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(quizTime);

    return (
      <div 
        key={quiz.id} 
        onClick={() => {
          setViewingQuiz(quiz);
          setIsViewModalOpen(true);
        }}
        className={\`bg-white border text-left rounded-2xl sm:rounded-[24px] p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-pointer shadow-sm hover-lift relative \${
          isCompleted ? 'opacity-85 border-slate-200' : 'border-slate-200 hover:border-orange-200/80'
        }\`}
      >
        <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
          <div className={\`w-9 h-9 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center shrink-0 shadow-sm relative group-hover:scale-105 transition-all duration-300 \${
            quiz.status === 'Completed' ? 'border-emerald-100 bg-emerald-50/75 text-emerald-500' :
            quiz.status === 'Submitted' ? 'border-blue-100 bg-blue-50/75 text-blue-500' :
            'border-orange-100 bg-orange-50/75 text-orange-500'
          }\`}>
            <span className="material-symbols-outlined text-[16px] sm:text-xl block">
              {quiz.status === 'Completed' ? 'check_circle' : quiz.status === 'Submitted' ? 'hourglass_top' : 'schedule'}
            </span>
          </div>

          <div className="flex-1 min-w-0 pt-0.5 sm:pt-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
              <h3 className={\`text-[14px] sm:text-[15px] font-black leading-snug tracking-tight text-slate-900 group-hover:text-orange-500 transition-colors duration-200 \${
                isCompleted ? 'line-through text-slate-400' : ''
              }\`}>
                {quiz.title}
              </h3>
              {quiz.term && (
                <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-100 text-blue-600 text-[8px] font-black uppercase tracking-wider">
                  {quiz.term}
                </span>
              )}
              {!!quiz.is_required && (
                <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-100 text-red-655 text-[8px] font-black uppercase tracking-wider">
                  Required
                </span>
              )}
            </div>

            <p className="text-slate-500 text-[11px] sm:text-[11.5px] font-semibold leading-relaxed mb-1.5 sm:mb-2 line-clamp-1 sm:line-clamp-none">
              {quiz.description || "No description provided."}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1 sm:mt-0">
              {quiz.notes && (
                <span className="inline-flex px-2 py-0.5 text-[9.5px] font-bold text-slate-500 bg-slate-50/70 border border-slate-200 rounded-lg max-w-[140px] sm:max-w-[200px] truncate" title={quiz.notes}>
                  {quiz.notes}
                </span>
              )}

              {quiz.file_url && (
                <a 
                  href={quiz.file_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-[9px] font-bold text-orange-600 hover:text-orange-700 transition-colors bg-orange-50/50 px-2.5 py-0.5 rounded-lg border border-orange-100/40"
                >
                  <span className="material-symbols-outlined text-[11px] block">attach_file</span>
                  Attachment
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right Side Info & Controls */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 lg:w-auto w-full font-sans" onClick={(e) => e.stopPropagation()}>
          
          <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
            {subject && (
              <div className="mb-0.5">
                <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-slate-50 border-slate-200 text-slate-600 border">
                  {subject.name}
                </span>
              </div>
            )}
            
            <div className="flex flex-col gap-0.5 font-semibold text-[10.5px] sm:text-[11px] text-slate-500/90">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-[12px] sm:text-[13px] block text-slate-400">calendar_today</span>
                {formattedDate} at {formattedTime}
              </span>

              <span className={\`flex items-center gap-1.5 whitespace-nowrap \${isCompleted ? 'text-slate-400' : 'text-blue-500 font-bold'}\`}>
                <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">{isCompleted ? 'done_all' : 'schedule'}</span>
                {timeDisplay}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto lg:ml-0">
            {quiz.status === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Submitted'); }}
                className="h-7.5 px-3.5 border border-orange-500 hover:bg-orange-50 text-orange-600 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 bg-white shadow-xs"
              >
                Start
              </button>
            )}
            
            {quiz.status === 'Submitted' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Completed'); }}
                className="h-7.5 px-3.5 border border-blue-500 bg-blue-50 hover:bg-blue-100 text-blue-600 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {quiz.status === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}

            <div className="relative">
              <button 
                id={\`quiz-menu-trigger-\${quiz.id}\`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuId(openMenuId === quiz.id ? null : quiz.id);
                }}
                className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all border border-transparent hover:border-slate-150 active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg block">more_vert</span>
              </button>
              
              {openMenuId === quiz.id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                  <div 
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 w-40 z-20 animate-[fadeIn_0.15s_ease-out]"
                  >
                    <button 
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        setEditingQuiz(quiz); 
                        setIsEditModalOpen(true); 
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 text-[10px] font-black text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[15px] text-slate-400">edit</span>
                      Edit
                    </button>

                    <button 
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        handleDuplicateQuiz(quiz);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 text-[10px] font-black text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[15px] text-slate-400">content_copy</span>
                      Duplicate
                    </button>

                    <button 
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        handleRescheduleQuiz(quiz);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 text-[10px] font-black text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[15px] text-slate-400">calendar_month</span>
                      Reschedule
                    </button>
                    
                    <div className="border-t border-slate-200 my-1"></div>

                    <button 
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        setQuizToDelete(quiz.id); 
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-red-50 text-[10px] font-black text-red-600 hover:text-red-700 transition-colors flex items-center gap-2 uppercase tracking-wider border-t border-slate-200"
                    >
                      <span className="material-symbols-outlined text-[15px] text-red-500">delete</span>
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };`;

  content = content.replace(regex, replacement);
  fs.writeFileSync('src/components/Quizzes.tsx', content);
}
