const fs = require('fs');
['src/components/Quizzes.tsx', 'src/components/Tasks.tsx'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let secondImportReact = content.indexOf('import React', 10);
  if (secondImportReact !== -1) {
    fs.writeFileSync(file, content.substring(secondImportReact));
  }
});
