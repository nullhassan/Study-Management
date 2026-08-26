const fs = require('fs');

function fixButtons(filePath) {
  if (!fs.existsSync(filePath)) return;
  let code = fs.readFileSync(filePath, 'utf8');

  // Fix buttons to have active:scale-95 (iPhone tap effect)
  // Look for any button that has `transition-all` but no `active:scale`
  // Actually it's easier to just do a blanket find/replace on generic classes
  
  // Remove exaggerated icon scales everywhere
  code = code.replace(/group-hover:scale-115\b/g, '');
  code = code.replace(/group-hover:scale-110\b/g, '');
  code = code.replace(/group-hover:scale-105\b/g, '');
  
  // Fix button/card hover:-translate-y-1 everywhere
  code = code.replace(/hover:-translate-y-1\b/g, 'hover:-translate-y-[1px] active:scale-[0.98]');
  
  // Fix Add/Create primary buttons specifically (they usually have 'active:scale-95' or we add it)
  // Let's just ensure active:scale-95 is on things that look like buttons
  // But wait, the easiest way is to add it to `cursor-pointer` elements if not present?
  // Let's just be careful not to break syntax.
  
  // Add ease-out to duration-300 and duration-200
  code = code.replace(/duration-200\b(?!\s+ease-out)/g, 'duration-200 ease-out');
  code = code.replace(/duration-250\b(?!\s+ease-out)/g, 'duration-250 ease-out');
  code = code.replace(/duration-300\b(?!\s+ease-out)/g, 'duration-300 ease-out');
  
  fs.writeFileSync(filePath, code);
}

const files = [
  'src/components/Dashboard.tsx',
  'src/components/Subjects.tsx',
  'src/components/Quizzes.tsx',
  'src/components/Assignments.tsx',
  'src/components/Tasks.tsx',
  'src/components/Sidebar.tsx',
  'src/components/common/SubjectNavigationTabs.tsx'
];

files.forEach(fixButtons);
