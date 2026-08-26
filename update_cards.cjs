const fs = require('fs');

const files = [
  'src/components/Assignments.tsx',
  'src/components/Notes.tsx',
  'src/components/Quizzes.tsx',
  'src/components/Tasks.tsx'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let code = fs.readFileSync(file, 'utf-8');

  // 2. Card container: `box-shadow: var(--shadow-card)`
  // Search for `bg-white border text-left` or `bg-white border text-left` + `shadow-sm`
  code = code.replace(/bg-white border text-left rounded/g, 'bg-white shadow-[var(--shadow-card)] border-transparent text-left rounded');
  code = code.replace(/border-slate-200 hover:border-orange-200\/80/g, 'border-transparent hover:border-orange-200/80');
  
  // 5. Meta info rows: darken icon and text to --icon-meta / --text-meta, spacing 6-8px
  code = code.replace(/text-slate-400 text-\[9\.5px\]/g, 'text-[var(--text-meta)] text-[10px]');
  code = code.replace(/text-slate-300 text-\[11px\]/g, 'text-[var(--icon-meta)] text-[12px]');
  code = code.replace(/text-slate-300/g, 'text-[var(--icon-meta)]');
  code = code.replace(/text-slate-400/g, 'text-[var(--text-meta)]');
  code = code.replace(/gap-1\.5 sm:gap-2 mt-2/g, 'gap-2 mt-2');
  code = code.replace(/gap-y-1 mt-3/g, 'gap-y-2 mt-3');
  code = code.replace(/gap-y-1 sm:gap-y-1\.5/g, 'gap-y-2');
  
  // 6. Secondary action icons: pin, three-dot menu hover state
  // "darken icon color slightly, and add a hover state with a subtle circular background"
  code = code.replace(/text-slate-400 hover:text-orange-500/g, 'text-slate-500 hover:text-orange-600 hover:bg-black/5 p-1 rounded-full');
  
  // 7. Primary action buttons: outline to filled
  code = code.replace(
    /border border-orange-500 hover:bg-orange-50 text-orange-600 font-black/g, 
    'bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm'
  );
  code = code.replace(
    /border border-emerald-500 hover:bg-emerald-50 text-emerald-600 font-black/g, 
    'bg-emerald-500 hover:bg-emerald-600 text-white font-black shadow-sm'
  );
  code = code.replace(
    /border border-slate-300 hover:bg-slate-50 text-slate-655 font-black/g,
    'bg-slate-800 hover:bg-slate-900 text-white font-black shadow-sm border-transparent'
  );
  code = code.replace(/border border-transparent/g, 'border border-[var(--border-subtle)]');
  
  // 8. Filter pill tabs (ALL, CALCULUS): visible border for unselected pills
  // Already handled above or we can specifically do:
  // "bg-white text-slate-500 hover:bg-slate-50 border border-transparent" -> "bg-white text-slate-500 hover:bg-slate-50 border border-[var(--border-subtle)]"
  
  // 9. Small chips/tags: --radius-chip, consistent font size
  code = code.replace(/bg-slate-50(\/70)? border border-slate-200 rounded-lg/g, 'bg-slate-100 border-transparent rounded-[var(--radius-chip)] text-[10px] text-[var(--text-meta)] px-2 py-0.5');

  fs.writeFileSync(file, code);
});
console.log("Updated basic classes in cards.");
