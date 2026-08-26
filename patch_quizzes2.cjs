const fs = require('fs');
let code = fs.readFileSync('src/components/Quizzes.tsx', 'utf8');

code = code.replace(
  `    const isCompleted = quiz.status === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) {
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      if (quiz.status === 'Submitted') {
         return { border: 'border-blue-100', bg: 'bg-blue-50/75', text: 'text-blue-500', icon: 'hourglass_top' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'schedule' };
    };`,
  `    const normalizedStatus = getNormalizedStatus(quiz);
    const isCompleted = normalizedStatus === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) {
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'schedule' };
    };`
);

code = code.replace(
  `{quiz.status === 'Pending' ? (`,
  `{normalizedStatus === 'Pending' ? (`
);

fs.writeFileSync('src/components/Quizzes.tsx', code);
