const fs = require('fs');
let code = fs.readFileSync('src/components/Subjects.tsx', 'utf8');

code = code.replace(
  /const isCompleted = subject\.progress >= 100;\s*return \(/g,
  `return (`
);

code = code.replace(
  /\{isCompleted \? "Completed" : subject\.status\}/g,
  `{subject.status}`
);

fs.writeFileSync('src/components/Subjects.tsx', code);
