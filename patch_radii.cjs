const fs = require('fs');
const path = require('path');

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
  // Standardize border radii
  // Replace odd combinations like rounded-[24px], rounded-2xl to unified rounded-3xl for cards/large containers
  content = content.replace(/rounded-\[24px\]/g, 'rounded-3xl');
  content = content.replace(/rounded-\[20px\]/g, 'rounded-2xl');
  content = content.replace(/rounded-\[32px\]/g, 'rounded-3xl');
  
  // Update hover effects for the cards to be consistent
  // Some use shadow-sm hover:shadow-md hover:border-orange-200/80
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log(`Updated border-radius in ${file}`);
  }
});
