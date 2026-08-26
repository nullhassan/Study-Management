const fs = require('fs');

let content = fs.readFileSync('src/components/Quizzes.tsx', 'utf8');

content = content.replace(
  `  const getNormalizedStatus = (quiz: Quiz) => {
    if (quiz.status === 'Completed' || quiz.status === 'Submitted') return 'Completed';
    const isPast = new Date(quiz.start_time).getTime() < new Date().getTime();
    return isPast ? 'Completed' : 'Pending';
  };`,
  `  const getNormalizedStatus = (quiz: Quiz) => {
    if (quiz.status === 'Completed' || quiz.status === 'Submitted') return 'Completed';
    return 'Pending';
  };`
);

fs.writeFileSync('src/components/Quizzes.tsx', content);
