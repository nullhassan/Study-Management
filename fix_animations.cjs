const fs = require('fs');

function fixFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  let code = fs.readFileSync(filePath, 'utf8');

  // 1. Replace overly bouncy translates with subtle iOS-like lift and active tap-shrink
  code = code.replace(/hover:-translate-y-1\b/g, 'hover:-translate-y-[2px] active:scale-[0.98]');
  
  // 2. Remove group-hover:scale-105 or 110 on icons (too playful, not premium)
  code = code.replace(/group-hover:scale-105\b/g, '');
  code = code.replace(/group-hover:scale-110\b/g, '');
  
  // 3. Make durations standard ease-out for smoothness
  code = code.replace(/duration-300\b(?!\s+ease-out)/g, 'duration-300 ease-out');
  
  fs.writeFileSync(filePath, code);
}

fixFile('src/components/Dashboard.tsx');
fixFile('src/components/Subjects.tsx');
