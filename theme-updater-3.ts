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
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace hardcoded shadows with standard tailwind shadow classes
  content = content.replace(/shadow-\[0_2px_8px_rgba\(0,0,0,0\.04\)\]/g, 'shadow-sm');
  content = content.replace(/shadow-\[0_4px_20px_rgba\(0,0,0,0\.05\)\]/g, 'shadow-md');
  content = content.replace(/shadow-\[0_8px_30px_rgba\(0,0,0,0\.08\)\]/g, 'shadow-lg');
  content = content.replace(/shadow-\[0_20px_40px_rgba\(0,0,0,0\.08\)\]/g, 'shadow-xl');
  
  // Also clean up hover:shadows
  content = content.replace(/hover:shadow-\[0_4px_20px_rgba\(0,0,0,0\.05\)\]/g, 'hover:shadow-md');
  content = content.replace(/hover:shadow-\[0_6px_20px_rgba\(249,115,22,0\.23\)\]/g, 'hover:shadow-lg');
  
  fs.writeFileSync(file, content, 'utf8');
});

console.log('Hardcoded shadows cleaned up successfully!');
