import fs from 'fs';
import path from 'path';

const quizzesPath = path.join(process.cwd(), 'src', 'components', 'Quizzes.tsx');

let content = fs.readFileSync(quizzesPath, 'utf-8');

// Colors
content = content.replace(/bg-black\/50/g, 'bg-white');
content = content.replace(/bg-white\/5/g, 'bg-slate-50');
content = content.replace(/text-slate-400/g, 'text-slate-500');
content = content.replace(/text-white/g, 'text-slate-900');
content = content.replace(/bg-electric-blue\/10/g, 'bg-orange-50');
content = content.replace(/text-electric-blue/g, 'text-orange-600');
content = content.replace(/hover:text-white/g, 'hover:text-slate-900');
content = content.replace(/hover:bg-electric-blue\/20/g, 'hover:bg-orange-100');
content = content.replace(/bg-black\/20/g, 'bg-slate-50');
content = content.replace(/bg-slate-900\/50/g, 'bg-slate-100');
content = content.replace(/bg-white\/10/g, 'bg-slate-100');
content = content.replace(/hover:bg-white\/20/g, 'hover:bg-slate-200');
content = content.replace(/bg-\[\#111\]/g, 'bg-white');
content = content.replace(/bg-black/g, 'bg-white');
content = content.replace(/border-electric-blue\/30/g, 'border-orange-200');
content = content.replace(/shadow-blue-glow/g, 'shadow-md');
content = content.replace(/bg-electric-blue/g, 'bg-orange-500');
content = content.replace(/text-black/g, 'text-white');
content = content.replace(/hover:bg-electric-blue\/90/g, 'hover:bg-orange-600');
content = content.replace(/border-red-500\/20/g, 'border-red-200');
content = content.replace(/bg-red-500\/20/g, 'bg-red-50');
content = content.replace(/text-red-400/g, 'text-red-600');
content = content.replace(/hover:bg-red-500/g, 'hover:bg-red-600');
content = content.replace(/bg-\[\#1a1a1a\]/g, 'bg-white');
content = content.replace(/bg-black\/30/g, 'bg-slate-50');
content = content.replace(/bg-black\/80/g, 'bg-slate-900\/50');
content = content.replace(/bg-black\/60/g, 'bg-slate-900\/50');
content = content.replace(/border-white\/10/g, 'border-slate-200');
content = content.replace(/border-white\/5/g, 'border-slate-200');
content = content.replace(/border-white\/20/g, 'border-slate-200');
content = content.replace(/text-slate-300/g, 'text-slate-600');
content = content.replace(/text-slate-600/g, 'text-slate-500');
content = content.replace(/hover:bg-white\/5/g, 'hover:bg-slate-100');
content = content.replace(/hover:bg-white\/10/g, 'hover:bg-slate-100');
content = content.replace(/border-electric-blue\/50/g, 'border-orange-300');
content = content.replace(/border-electric-blue\/20/g, 'border-orange-200');
content = content.replace(/text-white\/90/g, 'text-slate-800');
content = content.replace(/hover:text-electric-blue/g, 'hover:text-orange-600');
content = content.replace(/bg-white\/\[0\.02\]/g, 'bg-white');
content = content.replace(/hover:bg-white\/\[0\.04\]/g, 'hover:bg-slate-50');
content = content.replace(/bg-black\/40/g, 'bg-slate-50');
content = content.replace(/bg-electric-blue\/5/g, 'bg-orange-50');
content = content.replace(/ring-electric-blue\/50/g, 'ring-orange-300');
content = content.replace(/from-purple-500\/20/g, 'from-orange-100');
content = content.replace(/to-electric-blue\/20/g, 'to-orange-50');
content = content.replace(/border-electric-blue\/40/g, 'border-orange-200');

// Shadows and Radiuses
content = content.replace(/rounded-2xl/g, 'rounded-3xl');
content = content.replace(/rounded-xl/g, 'rounded-2xl');
content = content.replace(/rounded-lg/g, 'rounded-xl');
content = content.replace(/shadow-2xl/g, 'shadow-xl');

fs.writeFileSync(quizzesPath, content, 'utf-8');
console.log('Quizzes.tsx updated successfully.');
