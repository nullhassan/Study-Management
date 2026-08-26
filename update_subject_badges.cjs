const fs = require('fs');

const files = [
  'src/components/Assignments.tsx',
  'src/components/Quizzes.tsx',
  'src/components/Tasks.tsx',
  'src/components/Notes.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  if (!content.includes('import SubjectBadge')) {
    content = content.replace("import PinBadge", "import PinBadge from './common/PinBadge';\nimport SubjectBadge from './common/SubjectBadge';\n//");
  }

  // Common pattern:
  // <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${getSubjectColor(subject.color)}`}>
  //   {subject.name}
  // </span>
  
  // Or in Notes:
  // <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-colors ${getSubjectColor(subject.color)}`}>
  //   <span className="material-symbols-outlined text-[13px]">{subject.icon}</span>
  //   {subject.name}
  // </span>
  
  if (file.includes('Notes.tsx')) {
    content = content.replace(/<span className=\{`inline-flex items-center gap-1\.5 px-2\.5 py-1 rounded-xl text-\[10px\] font-black uppercase tracking-widest border transition-colors \$\{getSubjectColor\(subject\.color\)\}`\}>\s*<span className="material-symbols-outlined text-\[13px\]">\{subject\.icon\}<\/span>\s*\{subject\.name\}\s*<\/span>/g,
      '<SubjectBadge name={subject.name} color={subject.color} icon={subject.icon} />');
  } else {
    content = content.replace(/<span className=\{`inline-flex px-2 py-0\.5 rounded-full text-\[9px\] font-black uppercase tracking-widest \$\{getSubjectColor\(subject\.color\)\}`\}>\s*\{subject\.name\}\s*<\/span>/g,
      '<SubjectBadge name={subject.name} color={subject.color} />');
      
    // In Quizzes/Tasks might be slightly different. Let's just use generic regex.
    content = content.replace(/<span className=\{`inline-flex[^\}]*\$\{getSubjectColor\(subject\.color\)\}`\}>\s*\{subject\.name\}\s*<\/span>/g,
      '<SubjectBadge name={subject.name} color={subject.color} />');
  }
  
  fs.writeFileSync(file, content);
});
