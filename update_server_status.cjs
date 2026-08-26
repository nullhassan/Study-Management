const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /const progress = totalExpected > 0 \? Math\.min\(100, Math\.round\(\(totalCompleted \/ totalExpected\) \* 100\)\) : 0;\s*return \{ \.\.\.s, progress \};/g,
  `const progress = totalExpected > 0 ? Math.min(100, Math.round((totalCompleted / totalExpected) * 100)) : 0;
        const derivedStatus = progress === 100 ? 'Completed' : s.status;
        return { ...s, progress, status: derivedStatus };`
);

fs.writeFileSync('server.ts', code);
