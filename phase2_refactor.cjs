const fs = require('fs');
const path = require('path');

// 1. Fix micro typography
const dir = 'src/components';
const walkSync = (d) => {
  let results = [];
  const list = fs.readdirSync(d);
  list.forEach(file => {
    file = path.resolve(d, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walkSync(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
};

const files = walkSync(dir);
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  const original = content;
  // Replace micro typography with text-xs
  content = content.replace(/text-\[(?:8|8\.5|9|9\.5|10|10\.5|11|11\.5)px\]/g, 'text-xs');
  
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log(`Updated typography in ${file}`);
  }
});
