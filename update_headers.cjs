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

  // "10. Section headers: add clearer separation from the list below (extra margin or a subtle bottom border)."
  // e.g. <div className="flex items-center justify-between mt-4 mb-3 px-1 text-left">
  code = code.replace(/mt-4 mb-3 px-1/g, 'mt-6 mb-5 pb-3 border-b border-[var(--border-subtle)] px-1');
  code = code.replace(/mt-6 mb-4 px-2/g, 'mt-6 mb-5 pb-3 border-b border-[var(--border-subtle)] px-1');
  
  // Tasks has: className="flex items-center justify-between mt-4 mb-3 px-1" maybe without text-left
  code = code.replace(/className="flex items-center justify-between mt-4 mb-3/g, 'className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--border-subtle)]');
  
  // For Quizzes.tsx and Notes.tsx as well

  fs.writeFileSync(file, code);
});
console.log("Updated section headers.");
