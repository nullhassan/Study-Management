const fs = require('fs');

const files = [
  'src/components/Notes.tsx',
  'src/components/Assignments.tsx',
  'src/components/Tasks.tsx',
  'src/components/Quizzes.tsx',
  'src/components/Subjects.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  if (!content.includes('import PinBadge')) {
    content = content.replace("import React", "import PinBadge from './common/PinBadge';\nimport React");
  }

  // Replace old badges
  
  // Notes:
  content = content.replace(/\{!!note\.is_pinned && \(\s*<div className="absolute top-3.5 right-10 sm:top-4.5 sm:right-12 w-5 h-5 sm:w-6 sm:h-6 bg-orange-50 border border-orange-250\/30 rounded-full flex items-center justify-center shadow-xs" title="Pinned Note animate-pulse">\s*<span className="material-symbols-outlined text-orange-600 text-\[10px\] sm:text-\[11px\] font-black">push_pin<\/span>\s*<\/div>\s*\)\}/g, 
    '{!!note.is_pinned && <PinBadge className="absolute top-3.5 right-10 sm:top-4.5 sm:right-12" />}');

  // Assignments
  content = content.replace(/\{!!assignment\.is_pinned && \(\s*<span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600 text-\[8.5px\] font-black uppercase tracking-wider flex items-center gap-0.5">\s*<span className="material-symbols-outlined text-\[10px\]">push_pin<\/span>\s*Pinned\s*<\/span>\s*\)\}/g,
    '{!!assignment.is_pinned && <PinBadge />}');
    
  // Tasks
  content = content.replace(/\{!!task\.is_pinned && \(\s*<span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600 text-\[8.5px\] font-black uppercase tracking-wider flex items-center gap-0.5">\s*<span className="material-symbols-outlined text-\[10px\]">push_pin<\/span>\s*Pinned\s*<\/span>\s*\)\}/g,
    '{!!task.is_pinned && <PinBadge />}');
    
  // Quizzes
  content = content.replace(/\{!!quiz\.is_pinned && \(\s*<span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600 text-\[8.5px\] font-black uppercase tracking-wider flex items-center gap-0.5">\s*<span className="material-symbols-outlined text-\[10px\]">push_pin<\/span>\s*Pinned\s*<\/span>\s*\)\}/g,
    '{!!quiz.is_pinned && <PinBadge />}');
    
  // Subjects
  content = content.replace(/\{!!subject\.is_pinned && \(\s*<span className="text-\[9.5px\] sm:text-\[10px\] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full border bg-slate-50 border-slate-200 text-slate-600 flex items-center gap-0.5 shadow-sm">\s*<span className="material-symbols-outlined text-\[10px\]">push_pin<\/span>\s*Pinned\s*<\/span>\s*\)\}/g,
    '{!!subject.is_pinned && <PinBadge />}');
    
  fs.writeFileSync(file, content);
});
