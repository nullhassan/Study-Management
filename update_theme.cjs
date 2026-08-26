const fs = require('fs');
let code = fs.readFileSync('src/components/Subjects.tsx', 'utf-8');

const colors = ['orange', 'purple', 'blue', 'teal', 'emerald', 'rose', 'cyan', 'slate'];

colors.forEach(color => {
  // primary
  const primaryRegex = new RegExp(`primary: "text-${color}-600 bg-${color}-50 border-${color}-100"`, 'g');
  code = code.replace(primaryRegex, `primary: "text-${color}-600 bg-${color}-500/[0.06] border border-${color}-500/15"`);
  
  // badge
  const badgeRegex = new RegExp(`badge: "bg-${color}-50 text-${color}-700 border-${color}-200/60"`, 'g');
  code = code.replace(badgeRegex, `badge: "bg-${color}-500/[0.06] text-${color}-700 border border-${color}-500/15"`);
});

// also for default which uses slate
code = code.replace(/primary: "text-slate-600 bg-slate-50 border-slate-200"/g, `primary: "text-slate-600 bg-slate-500/[0.06] border border-slate-500/15"`);
code = code.replace(/badge: "bg-slate-100 text-slate-700 border-slate-200"/g, `badge: "bg-slate-500/[0.06] text-slate-700 border border-slate-500/15"`);

// update Next Class / Quiz Due area
// Find the area starting with "Custom info area containing Next Class and sliding panel"
// First, replace the container
code = code.replace(
  '<div className="grid grid-cols-2 gap-2.5 mt-4 bg-slate-50 border border-slate-200 p-2 rounded-2xl relative overflow-hidden">',
  '<div className="flex gap-2.5 mt-4 relative overflow-hidden w-full">'
);

// Next Class Fixed Section
code = code.replace(
  /<div className="flex items-center gap-1\.5 pr-1 border-r border-slate-200 overflow-hidden">/g,
  '<div className="flex-1 bg-[rgba(17,24,39,0.03)] shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)] rounded-lg p-2 flex items-center gap-2 overflow-hidden">'
);

// Inner icon container (Next Class)
code = code.replace(
  /<div\s+className={`flex-shrink-0 p-1 rounded-xl flex items-center justify-center border \${colorMeta\.primary}`}\s*>\s*<span className="material-symbols-outlined text-\[13px\] block">\s*schedule\s*<\/span>\s*<\/div>/g,
  `<div className={\`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center \${colorMeta.primary}\`}>\n                        <span className="material-symbols-outlined text-[13px] block">\n                          schedule\n                        </span>\n                      </div>`
);

// Text styling for Next Class
code = code.replace(
  /<p className="text-\[9px\] text-slate-400 font-black uppercase tracking-wider leading-none mb-0\.5">\s*Next Class\s*<\/p>/g,
  `<p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">\n                          Next Class\n                        </p>`
);
code = code.replace(
  /<p className="text-\[10px\] text-slate-800 font-extrabold leading-tight whitespace-normal break-words">\s*\{getSubjectClassInfo\(subject\)\.nextClass\}\s*<\/p>/g,
  `<p className="text-[10px] text-slate-900 font-extrabold leading-tight truncate">\n                          {getSubjectClassInfo(subject).nextClass}\n                        </p>`
);


// sliding carousel container
code = code.replace(
  /<div className="relative pl-1 overflow-hidden h-9 w-full flex items-center">/g,
  '<div className="flex-1 relative bg-[rgba(17,24,39,0.03)] shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)] rounded-lg p-2 overflow-hidden flex items-center">'
);


// Slide 1 (Assignments Due)
code = code.replace(
  /<div\s+className="absolute inset-y-0 left-1 right-0 flex items-center gap-1\.5 transition-all duration-500 ease-out"\s+style={{\s*transform: showQuiz\s*\?\s*"translateX\(-110%\)"\s*:\s*"translateX\(0\)",\s*opacity: showQuiz \? 0 : 1,\s*pointerEvents: showQuiz \? "none" : "auto",\s*}}/g,
  `<div\n                        className="absolute inset-0 p-2 flex items-center gap-2 transition-transform duration-500 ease-out"\n                        style={{\n                          transform: showQuiz ? "translateY(-110%)" : "translateY(0)",\n                        }}`
);

// Inner icon container (Assignments)
code = code.replace(
  /<div\s+className={`flex-shrink-0 p-1 rounded-xl flex items-center justify-center border \${colorMeta\.primary}`}\s*>\s*<span className="material-symbols-outlined text-\[13px\] block">\s*assignment_turned_in\s*<\/span>\s*<\/div>/g,
  `<div\n                          className={\`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center \${colorMeta.primary}\`}\n                        >\n                          <span className="material-symbols-outlined text-[13px] block">\n                            assignment_turned_in\n                          </span>\n                        </div>`
);

// Slide 1 text
code = code.replace(
  /<p className="text-\[9px\] text-slate-400 font-black uppercase tracking-wider leading-none mb-0\.5">\s*Assignments\s*<\/p>/g,
  `<p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">\n                            Assignments\n                          </p>`
);
code = code.replace(
  /<p className="text-\[10px\] text-slate-800 font-extrabold leading-tight truncate">\s*\{getSubjectClassInfo\(subject\)\.assignmentsStr\}\s*<\/p>/g,
  `<p className="text-[10px] text-slate-900 font-extrabold leading-tight truncate">\n                            {getSubjectClassInfo(subject).assignmentsStr}\n                          </p>`
);


// Slide 2 (Quiz Due)
code = code.replace(
  /<div\s+className="absolute inset-y-0 left-1 right-0 flex items-center gap-1\.5 transition-all duration-500 ease-out"\s+style={{\s*transform: showQuiz\s*\?\s*"translateX\(0\)"\s*:\s*"translateX\(110%\)",\s*opacity: showQuiz \? 1 : 0,\s*pointerEvents: showQuiz \? "auto" : "none",\s*}}/g,
  `<div\n                        className="absolute inset-0 p-2 flex items-center gap-2 transition-transform duration-500 ease-out"\n                        style={{\n                          transform: showQuiz ? "translateY(0)" : "translateY(110%)",\n                        }}`
);

// Inner icon container (Quiz)
code = code.replace(
  /<div\s+className={`flex-shrink-0 p-1 rounded-xl flex items-center justify-center border \${colorMeta\.primary}`}\s*>\s*<span className="material-symbols-outlined text-\[13px\] block">\s*quiz\s*<\/span>\s*<\/div>/g,
  `<div\n                          className={\`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center \${colorMeta.primary}\`}\n                        >\n                          <span className="material-symbols-outlined text-[13px] block">\n                            quiz\n                          </span>\n                        </div>`
);

// Slide 2 text
code = code.replace(
  /<p className="text-\[9px\] text-slate-400 font-black uppercase tracking-wider leading-none mb-0\.5">\s*Quiz Due\s*<\/p>/g,
  `<p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">\n                            Quiz Due\n                          </p>`
);
code = code.replace(
  /<p className="text-\[10px\] text-slate-800 font-extrabold leading-tight truncate">\s*\{getSubjectClassInfo\(subject\)\.quizStr\}\s*<\/p>/g,
  `<p className="text-[10px] text-slate-900 font-extrabold leading-tight truncate">\n                            {getSubjectClassInfo(subject).quizStr}\n                          </p>`
);

// Update icon containers (rounded-lg) 
code = code.replace(
  /w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center border transition-all duration-300 \${colorMeta\.primary} group-hover:scale-110 shadow-sm shrink-0/g,
  'w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center transition-all duration-300 ${colorMeta.primary} group-hover:scale-110 shrink-0 shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)]'
);

// Update status badges (rounded-lg and shadow)
code = code.replace(
  /text-\[9\.5px\] sm:text-\[10px\] font-black uppercase tracking-wider px-2 sm:px-2\.5 py-0\.5 sm:py-1 rounded-full border shadow-sm/g,
  'text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)]'
);

// Update Completed badge specifically since it has hardcoded colors
code = code.replace(
  /"bg-emerald-50 text-emerald-700 border-emerald-200\/60"/g,
  '"bg-emerald-500/[0.06] text-emerald-700 border border-emerald-500/15"'
);

// Update Progress Bar Track
code = code.replace(
  /<div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">/g,
  '<div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">'
);


fs.writeFileSync('src/components/Subjects.tsx', code);
console.log('Update complete');
