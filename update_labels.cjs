const fs = require('fs');
let code = fs.readFileSync('src/components/Subjects.tsx', 'utf8');

code = code.replace(
  /Pending Work/g,
  'TO DO'
);

code = code.replace(
  /'No pending work'/g,
  "'All caught up'"
);

fs.writeFileSync('src/components/Subjects.tsx', code);
