const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// The problematic lines are:
//   });
//
//     }
//   });
//
//   // --- SETTINGS ---
content = content.replace(/  \}\);\n\n    \}\n  \}\);\n\n  \/\/ --- SETTINGS ---/, '  });\n\n  // --- SETTINGS ---');
fs.writeFileSync('server.ts', content);
