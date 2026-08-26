const fs = require('fs');

const files = [
  'src/components/Assignments.tsx',
  'src/components/Tasks.tsx',
  'src/components/Quizzes.tsx',
  'src/components/Notes.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  // Let's replace the button's className for pin
  content = content.replace(/className="w-full text-left px-4\.5 py-2 hover:bg-slate-50 text-xs font-black text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 uppercase tracking-wider"/g,
    'className="w-full text-left px-4.5 py-2 hover:bg-orange-50/50 text-xs font-black text-slate-700 hover:text-orange-600 transition-colors flex items-center gap-2 uppercase tracking-wider group"');

  // Also replace the span for icon inside assignments, tasks, quizzes
  content = content.replace(/<span className={`material-symbols-outlined text-\[15px\] block \${([^}]*)}`}>push_pin<\/span>/g,
    '<span className={`material-symbols-outlined text-[15px] block transition-transform group-hover:scale-110 ${$1}`}>push_pin</span>');

  fs.writeFileSync(file, content);
});

// For Notes, it has different classes:
let notesContent = fs.readFileSync('src/components/Notes.tsx', 'utf8');
notesContent = notesContent.replace(/className={`w-full text-left px-3\.5 py-2 text-xs font-semibold hover:bg-slate-50 flex items-center gap-2 \${note\.is_pinned \? 'text-orange-600' : 'text-slate-700'}`}/g,
  'className={`w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-orange-50/50 flex items-center gap-2 group transition-colors ${note.is_pinned ? "text-orange-600" : "text-slate-700 hover:text-orange-600"}`}');
notesContent = notesContent.replace(/<span className="material-symbols-outlined text-\[16px\] text-slate-400">/g,
  '<span className={`material-symbols-outlined text-[16px] transition-transform group-hover:scale-110 ${note.is_pinned ? "text-orange-500" : "text-slate-400 group-hover:text-orange-500"}`}>');
fs.writeFileSync('src/components/Notes.tsx', notesContent);

