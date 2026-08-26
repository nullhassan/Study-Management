import fs from 'fs';
import path from 'path';

function walk(dir: string) {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // 1. Swap gray for slate (cooler, more professional neutral)
  content = content.replace(/gray-/g, 'slate-');
  
  // 2. Enhance shadows for a softer, floating effect
  content = content.replace(/shadow-sm/g, 'shadow-[0_2px_8px_rgba(0,0,0,0.04)]');
  content = content.replace(/shadow-md/g, 'shadow-[0_4px_20px_rgba(0,0,0,0.05)]');
  content = content.replace(/shadow-lg/g, 'shadow-[0_8px_30px_rgba(0,0,0,0.08)]');
  content = content.replace(/shadow-xl/g, 'shadow-[0_20px_40px_rgba(0,0,0,0.08)]');
  
  // 3. Soften borders
  content = content.replace(/border-slate-200/g, 'border-slate-200/70');
  
  // 4. Crisp typography for headings
  content = content.replace(/text-slate-900/g, 'text-slate-900 tracking-tight');
  content = content.replace(/tracking-tight tracking-tight/g, 'tracking-tight'); // Deduplicate
  
  // 5. Premium Orange Buttons (colored shadows)
  // We only target specific button-like combinations to avoid breaking random elements
  content = content.replace(/bg-orange-500 text-white/g, 'bg-orange-500 text-white shadow-[0_4px_14px_0_rgba(249,115,22,0.39)] hover:shadow-[0_6px_20px_rgba(249,115,22,0.23)] hover:bg-orange-600');
  
  // Clean up any double shadows if they existed
  content = content.replace(/shadow-\[0_4px_14px_0_rgba\(249,115,22,0\.39\)\] shadow-\[0_4px_14px_0_rgba\(249,115,22,0\.39\)\]/g, 'shadow-[0_4px_14px_0_rgba(249,115,22,0.39)]');

  fs.writeFileSync(file, content, 'utf8');
});

console.log('Theme updated successfully!');
