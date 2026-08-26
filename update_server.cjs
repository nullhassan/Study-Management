const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
code = code.replace(
  /(\(SELECT COUNT\(\*\) FROM quizzes q WHERE q\.subject_id = s\.id AND )q\.start_time < \?\)/,
  "$1q.status = 'Completed')"
);
code = code.replace(
  /(\(SELECT COUNT\(\*\) FROM tasks t WHERE t\.project_id = s\.id AND )t\.task_type = 'Project' AND t\.completed = 1\)/,
  "$1(t.status = 'Completed' OR t.completed = 1))"
);
// Remove the ? parameter from the query .all(new Date().toISOString()) -> .all()
code = code.replace(
  /\.all\(new Date\(\)\.toISOString\(\)\);/,
  ".all();"
);
fs.writeFileSync('server.ts', code);
