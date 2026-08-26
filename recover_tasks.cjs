const fs = require('fs');
let file = 'src/components/Tasks.tsx';
let content = fs.readFileSync(file, 'utf8');
let secondImportReact = content.indexOf('import React', 10);
if (secondImportReact !== -1) {
  fs.writeFileSync(file, content.substring(secondImportReact));
}
