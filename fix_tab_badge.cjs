const fs = require('fs');
let code = fs.readFileSync('src/components/common/SubjectNavigationTabs.tsx', 'utf8');

code = code.replace(
  /className=\{`\s*ml-1\.5 px-2 py-0\.5 rounded-full text-xs font-black\s*\$\{\s*isActive\s*\? "bg-white text-orange-600 shadow-sm"\s*: "bg-slate-100 text-slate-500 group-hover:bg-orange-100 group-hover:text-orange-600"\s*\}\s*`\}/,
  `className={\`
                    ml-0.5 min-w-[20px] h-5 flex items-center justify-center rounded-full text-[11px] sm:text-xs font-black transition-colors shrink-0
                    \${
                      isActive
                        ? "bg-orange-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-500 group-hover:bg-orange-100 group-hover:text-orange-600"
                    }
                  \`}
                  style={isActive ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}`
);

fs.writeFileSync('src/components/common/SubjectNavigationTabs.tsx', code);
