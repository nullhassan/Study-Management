const fs = require('fs');
let code = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Update Grid view card
code = code.replace(
  /className="rounded-2xl sm:rounded-3xl p-3\.5 sm:p-5 flex flex-col justify-between h-auto border border-slate-200 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative group overflow-hidden"/g,
  "className={`rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col justify-between h-auto border ${colors.border} ${colors.shadow} ${colors.hoverShadow} hover:-translate-y-1 transition-all duration-300 relative group overflow-hidden`}"
);

// Update List view card
code = code.replace(
  /className=\{`rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between group bg-white border border-slate-200 hover:border-orange-300 shadow-sm hover:shadow-md transition-all cursor-pointer`\}/g,
  "className={`rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between group border ${colors.border} ${colors.shadow} ${colors.hoverShadow} transition-all cursor-pointer`}"
);

// Update Grid Add Course button to match subtly
code = code.replace(
  /className="rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col items-center justify-center gap-2 sm:gap-4 group border-dashed-2 border-2 border-slate-200 hover:border-orange-500 hover:bg-orange-50\/50 transition-all h-full min-h-0 sm:min-h-\[220px\] py-6 sm:py-0 bg-white cursor-pointer"/g,
  'className="rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col items-center justify-center gap-2 sm:gap-4 group border-dashed-2 border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 transition-all h-full min-h-0 sm:min-h-[220px] py-6 sm:py-0 bg-white/50 cursor-pointer shadow-sm hover:shadow-md"'
);

fs.writeFileSync('src/components/Dashboard.tsx', code);
