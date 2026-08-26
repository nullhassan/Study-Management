const fs = require('fs');

const confirmDeleteImport = `import ConfirmDeleteModal from './common/ConfirmDeleteModal';\n`;

function replaceModal(file, toDeleteVar, setDeleteVar, deleteFunc, itemType) {
  let content = fs.readFileSync(file, 'utf8');
  
  // Add import if not present
  if (!content.includes('ConfirmDeleteModal')) {
    content = content.replace(/(import React.*?;\n)/, `$1${confirmDeleteImport}`);
  }

  // Define regexes to find the inline delete modal.
  // We'll replace it with the ConfirmDeleteModal component.
  // They usually look like: `{assignmentToDelete && (<Portal>...</div></Portal>)}`
  const regexes = [
    new RegExp(`\\{\\s*${toDeleteVar}\\s*&&\\s*\\(\\s*<Portal>[\\s\\S]*?<\\/Portal>\\s*\\)`, 'g'),
    new RegExp(`\\{\\s*${toDeleteVar}\\s*&&\\s*\\([\\s\\S]*?<!-- Delete Modal -->[\\s\\S]*?<\\/div>\\s*\\)`, 'g')
  ];

  let replaced = false;
  for (const regex of regexes) {
    if (regex.test(content)) {
      content = content.replace(regex, `{${toDeleteVar} && (
        <ConfirmDeleteModal
          isOpen={!!${toDeleteVar}}
          onClose={() => ${setDeleteVar}(null)}
          onConfirm={${deleteFunc}}
          title="Delete ${itemType}"
          message="Are you sure you want to delete this ${itemType.toLowerCase()}? This action cannot be undone."
          itemType="${itemType.toLowerCase()}"
        />
      )}`);
      replaced = true;
      break;
    }
  }

  // Wait, let's just use string replacement on the exact blocks by finding `{taskToDelete &&` etc.
  // Actually, standard regex might fail due to nested divs. Let's do a more robust approach.
  
  if (replaced) {
    fs.writeFileSync(file, content);
    console.log(`Patched ${file}`);
  } else {
    console.log(`Could not find delete modal in ${file}`);
  }
}

replaceModal('src/components/Assignments.tsx', 'assignmentToDelete', 'setAssignmentToDelete', 'handleDeleteAssignment', 'Assignment');
replaceModal('src/components/Tasks.tsx', 'taskToDelete', 'setTaskToDelete', 'handleDeleteTask', 'Task');
replaceModal('src/components/Quizzes.tsx', 'quizToDelete', 'setQuizToDelete', 'handleDeleteQuiz', 'Quiz');
replaceModal('src/components/Notes.tsx', 'noteToDelete', 'setNoteToDelete', 'handleDeleteNote', 'Note');
replaceModal('src/components/Subjects.tsx', 'subjectToDelete', 'setSubjectToDelete', 'handleDeleteSubject', 'Subject');

