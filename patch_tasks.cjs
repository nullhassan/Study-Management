const fs = require('fs');
let code = fs.readFileSync('src/components/Tasks.tsx', 'utf8');

code = code.replace(
  `  const handleEditTask = async (e: React.FormEvent) => {`,
  `  const getNormalizedStatus = (task: Task) => {
    if (task.status === 'Completed' || task.status === 'Submitted') return 'Completed';
    return 'Pending';
  };

  const handleEditTask = async (e: React.FormEvent) => {`
);

code = code.replace(
  `        case 'status': {
          const statA = (a.status || '').toLowerCase();
          const statB = (b.status || '').toLowerCase();
          return statA.localeCompare(statB);
        }`,
  `        case 'status': {
          const statA = getNormalizedStatus(a).toLowerCase();
          const statB = getNormalizedStatus(b).toLowerCase();
          return statA.localeCompare(statB);
        }`
);

code = code.replace(
  `  const pendingTasks = sortedBaseTasks.filter(t => t.status !== 'Completed');
  const completedTasks = sortedBaseTasks.filter(t => t.status === 'Completed');`,
  `  const pendingTasks = sortedBaseTasks.filter(t => getNormalizedStatus(t) === 'Pending');
  const completedTasks = sortedBaseTasks.filter(t => getNormalizedStatus(t) === 'Completed');`
);

code = code.replace(
  `    const isCompleted = task.status === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) { 
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      if (task.status === 'Submitted') { 
         return { border: 'border-blue-100', bg: 'bg-blue-50/75', text: 'text-blue-500', icon: 'hourglass_top' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'assignment' };
    };`,
  `    const normalizedStatus = getNormalizedStatus(task);
    const isCompleted = normalizedStatus === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) { 
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'assignment' };
    };`
);

code = code.replace(
  `            {task.status === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Submitted'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 bg-white shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {task.status === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}`,
  `            {normalizedStatus === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Completed'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 bg-white shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {normalizedStatus === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-[10px] sm:text-[11px] uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}`
);

fs.writeFileSync('src/components/Tasks.tsx', code);
