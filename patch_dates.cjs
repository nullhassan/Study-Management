const fs = require('fs');

function replaceFile(path, replacerFn) {
  let content = fs.readFileSync(path, 'utf8');
  let original = content;
  content = replacerFn(content);
  if (content !== original) {
    fs.writeFileSync(path, content);
    console.log(`Updated dates in ${path}`);
  }
}

const importStatement = `import { formatAppDate, formatAppDateTime } from '../utils/date';\n`;

replaceFile('src/components/Assignments.tsx', (content) => {
  if (!content.includes('formatAppDate')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/new Date\(assignment\.due_date\)\.toLocaleDateString\('en-US', \{ day: 'numeric', month: 'short', year: 'numeric' \}\)/g, `formatAppDate(assignment.due_date)`);
  content = content.replace(/new Date\(new Date\(assignment\.due_date\)\.getTime\(\) - 2 \* 86400000\)\.toLocaleDateString\('en-US', \{ day: 'numeric', month: 'short', year: 'numeric' \}\)/g, `formatAppDate(new Date(new Date(assignment.due_date).getTime() - 2 * 86400000).toISOString())`);
  return content;
});

replaceFile('src/components/Dashboard.tsx', (content) => {
  if (!content.includes('formatAppDateTime')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/new Date\(reminder\.due_date\)\.toLocaleString\(\[\], \{ month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' \}\)/g, `formatAppDateTime(reminder.due_date)`);
  return content;
});

replaceFile('src/components/Notes.tsx', (content) => {
  if (!content.includes('formatAppDate')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/new Date\(note\.created_at \|\| Date\.now\(\)\)\.toLocaleDateString\('en-US', \{ month: 'short', day: 'numeric', year: 'numeric' \}\)/g, `formatAppDate(note.created_at || new Date().toISOString())`);
  content = content.replace(/new Date\(note\.updated_at \|\| note\.created_at \|\| Date\.now\(\)\)\.toLocaleDateString\('en-US', \{ month: 'short', day: 'numeric', year: 'numeric' \}\)/g, `formatAppDate(note.updated_at || note.created_at || new Date().toISOString())`);
  content = content.replace(/formatDate\(/g, `formatAppDate(`);
  content = content.replace(/const formatDate = \(dateString: string\) => \{[^}]+\};/s, '');
  return content;
});

replaceFile('src/components/NotificationBell.tsx', (content) => {
  if (!content.includes('formatAppDateTime')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/new Date\(notif\.created_at\)\.toLocaleString\(\[\], \{ month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' \}\)/g, `formatAppDateTime(notif.created_at)`);
  content = content.replace(/new Date\(selectedNotification\.created_at\)\.toLocaleString\(\[\], \{ month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' \}\)/g, `formatAppDateTime(selectedNotification.created_at)`);
  return content;
});

replaceFile('src/components/Quizzes.tsx', (content) => {
  if (!content.includes('formatAppDateTime')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/new Date\(viewingQuiz\.start_time\)\.toLocaleString\(\[\], \{\s*month: 'short',\s*day: 'numeric',\s*hour: '2-digit',\s*minute: '2-digit',\s*year: 'numeric'\s*\}\)/s, `formatAppDateTime(viewingQuiz.start_time)`);
  
  // also check for formatDate in quizzes
  content = content.replace(/formatDate\(/g, `formatAppDate(`);
  content = content.replace(/const formatDate = \(dateString: string\) => \{[^}]+\};/s, '');
  return content;
});

replaceFile('src/components/SubjectDetail.tsx', (content) => {
  if (!content.includes('formatAppDate')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/new Date\(item\.created_at \|\| Date\.now\(\)\)\.toLocaleDateString\('en-US', \{ month: 'short', day: 'numeric', year: 'numeric' \}\)/g, `formatAppDate(item.created_at || new Date().toISOString())`);
  content = content.replace(/new Date\(resource\.created_at \|\| Date\.now\(\)\)\.toLocaleDateString\('en-US', \{ month: 'short', day: 'numeric', year: 'numeric' \}\)/g, `formatAppDate(resource.created_at || new Date().toISOString())`);
  return content;
});

replaceFile('src/components/Tasks.tsx', (content) => {
  if (!content.includes('formatAppDate')) content = content.replace(/(import React.*?;\n)/, `$1${importStatement}`);
  content = content.replace(/formatDate\(/g, `formatAppDate(`);
  content = content.replace(/const formatDate = \(dateString: string\) => \{[\s\S]*?return date\.toLocaleDateString[^}]+\};\s*};/g, '');
  // Because it has nested curlies:
  return content;
});

