const fs = require('fs');

let content = fs.readFileSync('src/components/Assignments.tsx', 'utf8');

// We need to move the status check above the title check.
// Find the getAssignmentIcon function
const oldIconFunc = `  const getAssignmentIcon = (assignment: Assignment, subjectName: string) => {
    const name = (subjectName || '').toLowerCase();
    const title = (assignment.title || '').toLowerCase();
    
    if (title.includes('problem set') || title.includes('calculus')) {
      return { icon: 'schedule', color: 'text-orange-500', bg: 'bg-orange-50/75', border: 'border-orange-100' };
    }
    if (name.includes('physic') || title.includes('lab') || title.includes('thermo')) {
      return { icon: 'science', color: 'text-purple-500', bg: 'bg-purple-50/75', border: 'border-purple-100' };
    }
    if (title.includes('essay') || title.includes('hamlet') || name.includes('english')) {
      return { icon: 'hourglass_empty', color: 'text-blue-500', bg: 'bg-blue-50/75', border: 'border-blue-100' };
    }
    
    switch (assignment.status) {
      case 'Completed':
        return { icon: 'check_circle', color: 'text-emerald-500', bg: 'bg-emerald-50/75', border: 'border-emerald-100' };
      case 'Submitted':
        return { icon: 'hourglass_top', color: 'text-blue-500', bg: 'bg-blue-50/75', border: 'border-blue-100' };
      default:
        return { icon: 'schedule', color: 'text-orange-500', bg: 'bg-orange-50/75', border: 'border-orange-100' };
    }
  };`;

const newIconFunc = `  const getAssignmentIcon = (assignment: Assignment, subjectName: string) => {
    const name = (subjectName || '').toLowerCase();
    const title = (assignment.title || '').toLowerCase();
    
    switch (assignment.status) {
      case 'Completed':
        return { icon: 'check_circle', color: 'text-emerald-500', bg: 'bg-emerald-50/75', border: 'border-emerald-100' };
      case 'Submitted':
        return { icon: 'hourglass_top', color: 'text-blue-500', bg: 'bg-blue-50/75', border: 'border-blue-100' };
      default:
        break;
    }

    if (title.includes('problem set') || title.includes('calculus')) {
      return { icon: 'schedule', color: 'text-orange-500', bg: 'bg-orange-50/75', border: 'border-orange-100' };
    }
    if (name.includes('physic') || title.includes('lab') || title.includes('thermo')) {
      return { icon: 'science', color: 'text-purple-500', bg: 'bg-purple-50/75', border: 'border-purple-100' };
    }
    if (title.includes('essay') || title.includes('hamlet') || name.includes('english')) {
      return { icon: 'hourglass_empty', color: 'text-blue-500', bg: 'bg-blue-50/75', border: 'border-blue-100' };
    }
    
    return { icon: 'assignment', color: 'text-orange-500', bg: 'bg-orange-50/75', border: 'border-orange-100' };
  };`;

content = content.replace(oldIconFunc, newIconFunc);
fs.writeFileSync('src/components/Assignments.tsx', content);
