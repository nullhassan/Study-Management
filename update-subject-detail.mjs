import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src/components/SubjectDetail.tsx');
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(/glass-card rounded-xl/g, 'glass-card rounded-3xl');
content = content.replace(/rounded-xl bg-slate-50/g, 'rounded-2xl bg-slate-50');

fs.writeFileSync(filePath, content);
console.log('Updated SubjectDetail.tsx');
