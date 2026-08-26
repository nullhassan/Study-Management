const fs = require('fs');
let code = fs.readFileSync('src/components/common/SubjectBadge.tsx', 'utf-8');

const replacement = `
      case 'orange':
        return {
          wrapper: 'bg-orange-500/[0.1] border-orange-500/20 shadow-none',
          text: 'text-orange-700',
          icon: 'text-orange-500',
          dot: 'bg-orange-500'
        };
      case 'purple':
        return {
          wrapper: 'bg-purple-500/[0.1] border-purple-500/20 shadow-none',
          text: 'text-purple-700',
          icon: 'text-purple-500',
          dot: 'bg-purple-500'
        };
      case 'blue':
        return {
          wrapper: 'bg-blue-500/[0.1] border-blue-500/20 shadow-none',
          text: 'text-blue-700',
          icon: 'text-blue-500',
          dot: 'bg-blue-500'
        };
      case 'teal':
        return {
          wrapper: 'bg-teal-500/[0.1] border-teal-500/20 shadow-none',
          text: 'text-teal-700',
          icon: 'text-teal-500',
          dot: 'bg-teal-500'
        };
      case 'emerald':
        return {
          wrapper: 'bg-emerald-500/[0.1] border-emerald-500/20 shadow-none',
          text: 'text-emerald-700',
          icon: 'text-emerald-500',
          dot: 'bg-emerald-500'
        };
      case 'rose':
        return {
          wrapper: 'bg-rose-500/[0.1] border-rose-500/20 shadow-none',
          text: 'text-rose-700',
          icon: 'text-rose-500',
          dot: 'bg-rose-500'
        };
      case 'cyan':
        return {
          wrapper: 'bg-cyan-500/[0.1] border-cyan-500/20 shadow-none',
          text: 'text-cyan-700',
          icon: 'text-cyan-500',
          dot: 'bg-cyan-500'
        };
      default:
        return {
          wrapper: 'bg-slate-500/[0.1] border-slate-500/20 shadow-none',
          text: 'text-slate-700',
          icon: 'text-slate-500',
          dot: 'bg-slate-500'
        };
`;

code = code.replace(/case 'orange':[\s\S]*?default:[\s\S]*?};/, replacement.trim());

// Text styling:
code = code.replace(/text-\[9\.5px\] font-black uppercase tracking-widest \$\{styles\.text\}/, 'text-[10px] font-bold uppercase tracking-wider ${styles.text}');
code = code.replace(/bg-gradient-to-br.*?bg-clip-text text-transparent/g, ''); // we removed it in text:, but in case

// Drop the shadow-sm hover translations from wrapper?
code = code.replace(
  /className={\`relative flex items-center gap-1\.5 px-2\.5 py-0\.5 rounded-full border backdrop-blur-sm group transition-all duration-300 hover:-translate-y-0\.5 hover:shadow-md \$\{styles\.wrapper\} \$\{className\}\`}/,
  'className={`relative flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--radius-chip)] border group transition-all duration-300 ${styles.wrapper} ${className}`}'
);

fs.writeFileSync('src/components/common/SubjectBadge.tsx', code);
