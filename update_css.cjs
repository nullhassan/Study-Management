const fs = require('fs');
let code = fs.readFileSync('src/index.css', 'utf-8');

code = code.replace(
  /@theme {/,
  `@theme {
  --color-border-subtle: rgba(17, 24, 39, 0.08);
  --color-border-card: rgba(17, 24, 39, 0.06);
  --color-text-meta: #4B5563;
  --color-icon-meta: #6B7280;
  --radius-card: 12px;
  --radius-chip: 8px;
  --shadow-card: 0 0 0 1px rgba(17,24,39,0.06), 0 1px 3px rgba(17,24,39,0.05);
`
);

fs.writeFileSync('src/index.css', code);
