const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

code = code.replace(/hover:scale-105\b/g, 'active:scale-95');

fs.writeFileSync('src/components/Sidebar.tsx', code);
