import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src/components/NotificationBell.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Replace dark theme colors with light theme colors
content = content.replace(/bg-\[\#111\]/g, 'bg-white');
content = content.replace(/bg-white\/5/g, 'bg-slate-50');
content = content.replace(/bg-white\/10/g, 'bg-slate-100');
content = content.replace(/border-white\/10/g, 'border-slate-200/70');
content = content.replace(/border-white\/30/g, 'border-slate-300');
content = content.replace(/text-white/g, 'text-slate-900');
content = content.replace(/text-slate-300/g, 'text-slate-600');
content = content.replace(/text-slate-400/g, 'text-slate-500');

// Replace electric-blue with orange-500
content = content.replace(/electric-blue/g, 'orange-500');
content = content.replace(/bg-orange-500\/10/g, 'bg-orange-50');
content = content.replace(/bg-orange-500\/20/g, 'bg-orange-100');
content = content.replace(/border-orange-500\/40/g, 'border-orange-200');

// Replace glass-row and rounded-2xl
content = content.replace(/glass-row/g, 'bg-white border border-slate-200/70');
content = content.replace(/rounded-2xl/g, 'rounded-3xl');
content = content.replace(/rounded-xl/g, 'rounded-xl'); // Keep rounded-xl for inputs

// Specific fixes for NotificationBell
content = content.replace(/ring-white\/10/g, 'ring-slate-200/70');
content = content.replace(/hover:bg-white\/5/g, 'hover:bg-slate-50');

fs.writeFileSync(filePath, content);
console.log('Updated NotificationBell.tsx');
