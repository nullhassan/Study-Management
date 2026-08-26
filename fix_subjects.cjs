const fs = require('fs');
let code = fs.readFileSync('src/components/Subjects.tsx', 'utf8');

// The `getSubjectClassInfo` is where the mock is.
// I will replace it.
code = code.replace(
  /const getSubjectClassInfo = \(subject: Subject\) => \{[\s\S]*?return \{ nextClass, assignmentsStr, quizStr \};\n  \};/,
  `const getSubjectClassInfo = (subject: Subject) => {
    const subjectAssignments = assignments.filter(
      (a) => a.subject_id === subject.id && a.status === "Pending",
    );
    const subjectQuizzes = quizzes.filter(
      (q) => q.subject_id === subject.id && q.status !== "Completed" && q.status !== "Submitted"
    );
    
    const pendingCount = subjectAssignments.length + subjectQuizzes.length;
    const pendingWorkStr = pendingCount > 0 ? \`\${pendingCount} item\${pendingCount !== 1 ? 's' : ''}\` : 'No pending work';

    // Find nearest deadline
    let nearestDeadline: Date | null = null;
    let nearestType = "";
    
    subjectAssignments.forEach(a => {
      if (a.due_date) {
        const d = new Date(a.due_date);
        if (!nearestDeadline || d < nearestDeadline) {
          nearestDeadline = d;
          nearestType = "Assignment";
        }
      }
    });
    
    subjectQuizzes.forEach(q => {
      if (q.start_time) {
        const d = new Date(q.start_time);
        if (!nearestDeadline || d < nearestDeadline) {
          nearestDeadline = d;
          nearestType = "Quiz";
        }
      }
    });

    let upcomingStr = "No upcoming deadlines";
    if (nearestDeadline) {
      const now = new Date();
      const diffMs = (nearestDeadline as Date).getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      
      if (diffDays < 0) {
        upcomingStr = \`\${nearestType} overdue\`;
      } else if (diffDays === 0) {
        upcomingStr = \`\${nearestType} due today\`;
      } else if (diffDays === 1) {
        upcomingStr = \`\${nearestType} due tomorrow\`;
      } else {
        upcomingStr = \`\${nearestType} in \${diffDays} days\`;
      }
    }
    
    return { 
      pendingWorkStr, 
      upcomingStr,
      assignmentsStr: subjectAssignments.length > 0 ? \`\${subjectAssignments.length} due soon\` : '0 due this week',
      quizStr: subjectQuizzes.length > 0 ? \`\${subjectQuizzes.length} upcoming\` : '0 quizzes scheduled'
    };
  };`
);
fs.writeFileSync('src/components/Subjects.tsx', code);
