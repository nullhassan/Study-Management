const fs = require('fs');
let code = fs.readFileSync('src/components/Tasks.tsx', 'utf8');

code = code.replace(
  `{viewingTask.status === 'Completed' ? 'Completed' : formatDate(viewingTask.due_date)}`,
  `{getNormalizedStatus(viewingTask) === 'Completed' ? 'Completed' : formatDate(viewingTask.due_date)}`
);

code = code.replace(
  `                <span className={\`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide \${
                  viewingTask.status === 'Completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                }\`}>
                  {viewingTask.status}
                </span>`,
  `                <span className={\`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide \${
                  getNormalizedStatus(viewingTask) === 'Completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                }\`}>
                  {getNormalizedStatus(viewingTask)}
                </span>`
);

fs.writeFileSync('src/components/Tasks.tsx', code);
