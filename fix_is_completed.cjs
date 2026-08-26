const fs = require('fs');
let code = fs.readFileSync('src/components/Subjects.tsx', 'utf8');

code = code.replace(
  /const colorMeta = getThemeColor\(subject\.color\);\s*return \(/g,
  `const colorMeta = getThemeColor(subject.color);
            const isCompleted = subject.status === 'Completed' || subject.progress >= 100;
            return (`
);
fs.writeFileSync('src/components/Subjects.tsx', code);
