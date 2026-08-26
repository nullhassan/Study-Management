const fs = require('fs');
let code = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

code = code.replace(
  /className=\{`rounded-2xl sm:rounded-3xl p-3\.5 sm:p-5 flex flex-col justify-between h-auto border \$\{colors\.border\} \$\{colors\.shadow\} \$\{colors\.hoverShadow\} hover:-translate-y-1 transition-all duration-300 relative group overflow-hidden`\}/g,
  'className="rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col justify-between h-auto bg-white border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 relative group overflow-hidden"'
);

code = code.replace(
  /className=\{`rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between group border \$\{colors\.border\} \$\{colors\.shadow\} \$\{colors\.hoverShadow\} transition-all cursor-pointer`\}/g,
  'className="rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between group bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer"'
);

fs.writeFileSync('src/components/Dashboard.tsx', code);
