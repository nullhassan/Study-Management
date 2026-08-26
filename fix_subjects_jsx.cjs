const fs = require('fs');
let code = fs.readFileSync('src/components/Subjects.tsx', 'utf8');

// Replace "Next Class" slide with "Pending Work"
code = code.replace(
  /<p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0\.5">\s*Next Class\s*<\/p>\s*<p className="text-xs text-slate-900 font-extrabold leading-tight truncate">\s*\{getSubjectClassInfo\(subject\)\.nextClass\}\s*<\/p>/g,
  `<p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">
    Pending Work
  </p>
  <p className="text-xs text-slate-900 font-extrabold leading-tight truncate">
    {getSubjectClassInfo(subject).pendingWorkStr}
  </p>`
);

// We should also replace the icon from "schedule" to something else if we want.
// For now, let's leave the icon as schedule (it makes sense for pending work?) or maybe "pending_actions"
code = code.replace(
  /<span className="material-symbols-outlined text-\[13px\] block">\s*schedule\s*<\/span>/g,
  `<span className="material-symbols-outlined text-[13px] block">
    pending_actions
  </span>`
);

// We need to also replace "Assignments" and "Quiz Due" on the rotating slide with "Upcoming"
// Let's replace the whole rotating section. Or let's just make the "Assignments" slide show the 'upcomingStr'
code = code.replace(
  /<p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0\.5">\s*Assignments\s*<\/p>\s*<p className="text-xs text-slate-900 font-extrabold leading-tight truncate">\s*\{getSubjectClassInfo\(subject\)\.assignmentsStr\}\s*<\/p>/g,
  `<p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">
    Upcoming
  </p>
  <p className="text-xs text-slate-900 font-extrabold leading-tight truncate">
    {getSubjectClassInfo(subject).upcomingStr}
  </p>`
);

// And we can leave the Quiz Due slide as it is or replace it. Since 'upcomingStr' already checks assignments and quizzes, we don't need a carousel, but the user didn't ask to remove the carousel. They said:
// "If the application has no real timetable data, replace the NEXT CLASS metric with a more useful dynamically calculated metric... Preferred replacement: PENDING WORK 6 items... Alternative: UPCOMING Assignment due in 2 days".
// I'll leave the carousel for now, but with "Upcoming" and "Quiz Due" or something similar.

fs.writeFileSync('src/components/Subjects.tsx', code);
