const fs = require('fs');

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Remove state
content = content.replace(/  const \[inspiration, setInspiration\] = useState\(\{[\s\S]*?\}\);\n/g, '');

// Remove fetch
content = content.replace(/    const fetchInspiration = \(\) => \{[\s\S]*?clearInterval\(interval\);\n/g, '');

// Remove header
content = content.replace(/      \{\/\* Inspired Wisdom Banner[\s\S]*?<\/header>/g, '');

fs.writeFileSync('src/components/Dashboard.tsx', content);
