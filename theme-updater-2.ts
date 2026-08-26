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
  
  // Bump border radiuses for a friendlier, more modern look
  content = content.replace(/rounded-(md|lg|xl|2xl)/g, (match, p1) => {
    if (p1 === 'md') return 'rounded-lg';
    if (p1 === 'lg') return 'rounded-xl';
    if (p1 === 'xl') return 'rounded-2xl';
    if (p1 === '2xl') return 'rounded-3xl';
    return match;
  });

  // Make sure we don't have weird artifacts like rounded-3xl-something
  
  fs.writeFileSync(file, content, 'utf8');
});

console.log('Border radiuses bumped successfully!');
