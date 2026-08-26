const fs = require('fs');

let content = fs.readFileSync('src/components/Tasks.tsx', 'utf8');

const regex = /const renderTask = \(task: Task\) => \{[\s\S]*?return \([\s\S]*?\}\);/m;

const replacement = `const renderTask = (task: Task) => {
    const subject = subjects[task.subject_id];
    const isCompleted = task.status === 'Completed';
    
    return (
      <div 
        key={task.id} 
        onClick={() => {
          setViewingTask(task);
          setIsViewModalOpen(true);
        }}
        className={\`bg-white border text-left rounded-2xl sm:rounded-[24px] p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-pointer shadow-sm hover-lift relative \${
          isCompleted ? 'opacity-85 border-slate-200' : 'border-slate-200 hover:border-orange-200/80'
        }\`}
      >
        <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
          <div className={\`w-9 h-9 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center shrink-0 shadow-sm relative group-hover:scale-105 transition-all duration-300 \${
             task.status === 'Completed' ? 'border-emerald-100 bg-emerald-50/75 text-emerald-500' :
             task.status === 'Submitted' ? 'border-blue-100 bg-blue-50/75 text-blue-500' :
             'border-orange-100 bg-orange-50/75 text-orange-500'
          }\`}>
            <span className="material-symbols-outlined text-[16px] sm:text-xl block">
              {task.status === 'Completed' ? 'check_circle' : task.status === 'Submitted' ? 'hourglass_top' : 'schedule'}
            </span>
          </div>

          <div className="flex-1 min-w-0 pt-0.5 sm:pt-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
              <h3 className={\`text-[14px] sm:text-[15px] font-black leading-snug tracking-tight text-slate-900 group-hover:text-orange-500 transition-colors duration-200 \${
                isCompleted ? 'line-through text-slate-400' : ''
              }\`}>
                {task.title}
              </h3>
              {!!task.is_required && (
                <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-100 text-red-650 text-[8.5px] font-black uppercase tracking-wider">
                  Required
                </span>
              )}
            </div>
            
            <p className="text-slate-500 text-[11px] sm:text-[11.5px] font-semibold leading-relaxed mb-1.5 sm:mb-2 line-clamp-1 sm:line-clamp-none">
              {task.description || "No description provided."}
            </p>
            
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1 sm:mt-0">
              {task.task_type && (
                <span className="inline-flex px-2 py-0.5 text-[9.5px] font-bold text-slate-500 bg-slate-50/70 border border-slate-200 rounded-lg">
                  {task.task_type}
                </span>
              )}
              
              {task.file_url && (
                <a 
                  href={task.file_url} 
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
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 lg:w-auto w-full font-sans">
          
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
                Due {new Date(task.due_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              
              <span className={\`flex items-center gap-1.5 whitespace-nowrap \${task.priority === 'High' ? 'text-red-500 font-bold' : task.priority === 'Medium' ? 'text-orange-500' : 'text-slate-400'}\`}>
                <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">flag</span>
                {task.priority} Priority
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto lg:ml-0">
            {task.status === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Submitted'); }}
                className="h-7.5 px-3.5 border border-orange-500 hover:bg-orange-50 text-orange-600 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 bg-white shadow-xs"
              >
                Start
              </button>
            )}
            
            {task.status === 'Submitted' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Completed'); }}
                className="h-7.5 px-3.5 border border-blue-500 bg-blue-50 hover:bg-blue-100 text-blue-600 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {task.status === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}
            
            {renderActionMenu(task)}
          </div>
        </div>
      </div>
    );
  };`;

content = content.replace(regex, replacement);
fs.writeFileSync('src/components/Tasks.tsx', content);
