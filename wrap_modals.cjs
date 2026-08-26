const fs = require('fs');

const files = [
  'src/components/Assignments.tsx',
  'src/components/Quizzes.tsx',
  'src/components/Tasks.tsx',
  'src/components/Notes.tsx',
  'src/components/Subjects.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  if (!content.includes("import Portal from")) {
    content = content.replace("import React", "import Portal from './common/Portal';\nimport React");
  }

  // Find all `<div className="fixed inset-0`
  // We can just use a trick: 
  // Replace `<div className="fixed inset-0 z-50` with `<Portal>\n<div className="fixed inset-0 z-50`
  // Replace `<div className="fixed inset-0 z-[60]` with `<Portal>\n<div className="fixed inset-0 z-[60]`
  // And to close it, it's hard. So let's just write a simple stack-based parser to find the matching `</div>`
  
  let newContent = "";
  let inModal = false;
  let divDepth = 0;
  
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (line.includes('<div className="fixed inset-0') && (line.includes('z-50') || line.includes('z-[60]') || line.includes('z-[9999]') || line.includes('z-[100]'))) {
      inModal = true;
      divDepth = 0;
      
      const indentation = line.match(/^\s*/)[0];
      newContent += indentation + '<Portal>\n';
    }
    
    if (inModal) {
      // count open and close divs
      const openDivs = (line.match(/<div\b/g) || []).length;
      const closeDivs = (line.match(/<\/div>/g) || []).length;
      divDepth += openDivs - closeDivs;
      
      newContent += line + '\n';
      
      if (divDepth === 0) {
        inModal = false;
        const indentation = line.match(/^\s*/)[0];
        newContent += indentation + '</Portal>\n';
      }
    } else {
      newContent += line + '\n';
    }
  }

  // Also remove trailing newline if it wasn't there
  fs.writeFileSync(file, newContent.trimEnd() + '\n');
});
