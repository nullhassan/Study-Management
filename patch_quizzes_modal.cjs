const fs = require('fs');
let code = fs.readFileSync('src/components/Quizzes.tsx', 'utf8');

code = code.replace(
  `{new Date(viewingQuiz.start_time) < new Date() ? (`,
  `{getNormalizedStatus(viewingQuiz) === 'Completed' ? (`
);

fs.writeFileSync('src/components/Quizzes.tsx', code);
