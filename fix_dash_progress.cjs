const fs = require('fs');
let code = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Fix Grid View Progress Bar
code = code.replace(
  /<div className="w-full h-1 sm:h-1\.5 bg-slate-100 rounded-full overflow-hidden">\s*<div className=\{`h-full \$\{colors\.bg\} rounded-full`\} style=\{\{ width: `\$\{subject\.progress\}%` \}\}\><\/div>\s*<\/div>/g,
  `<div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div className={\`h-full rounded-full transition-all duration-700 ease-out bg-gradient-to-r \${subject.progress === 100 ? 'from-emerald-500 to-emerald-600' : 'from-orange-500 to-orange-600'}\`} style={{ width: \`\${subject.progress}%\` }}></div>
                      </div>`
);

// Fix List View Progress Bar
code = code.replace(
  /<div className="w-24 h-1\.5 bg-slate-100 rounded-full overflow-hidden">\s*<div className=\{`h-full \$\{colors\.bg\} rounded-full`\} style=\{\{ width: `\$\{subject\.progress\}%` \}\}\><\/div>\s*<\/div>/g,
  `<div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className={\`h-full rounded-full transition-all duration-700 ease-out bg-gradient-to-r \${subject.progress === 100 ? 'from-emerald-500 to-emerald-600' : 'from-orange-500 to-orange-600'}\`} style={{ width: \`\${subject.progress}%\` }}></div>
                      </div>`
);

fs.writeFileSync('src/components/Dashboard.tsx', code);
