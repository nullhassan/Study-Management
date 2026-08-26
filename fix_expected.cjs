const fs = require('fs');

// Fix SubjectDetail.tsx
let sd = fs.readFileSync('src/components/SubjectDetail.tsx', 'utf8');
sd = sd.replace(/subject\.expected_assignments \|\| 4/g, 'subject.expected_assignments || 0');
sd = sd.replace(/subject\.expected_quizzes \|\| 2/g, 'subject.expected_quizzes || 0');
sd = sd.replace(/subject\.expected_projects \|\| 1/g, 'subject.expected_projects || 0');
fs.writeFileSync('src/components/SubjectDetail.tsx', sd);

// Fix server.ts
let svr = fs.readFileSync('server.ts', 'utf8');
svr = svr.replace(/s\.expected_assignments \|\| 4/g, 's.expected_assignments || 0');
svr = svr.replace(/s\.expected_quizzes \|\| 2/g, 's.expected_quizzes || 0');
svr = svr.replace(/s\.expected_projects \|\| 1/g, 's.expected_projects || 0');
fs.writeFileSync('server.ts', svr);

