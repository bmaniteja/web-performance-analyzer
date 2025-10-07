// lib/patterns.ts
export interface Pattern {
  id: string;
  name: string;
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  regex: RegExp;
  description: string;
  suggestion: string;
}

export const patterns: Pattern[] = [
  {
    id: 'sequential-await',
    name: 'Sequential Awaits',
    category: 'performance',
    severity: 'high',
    regex: /await\s+\w+\([^)]*\);?\s*\n\s*await\s+\w+\([^)]*\);/g,
    description: 'Sequential await calls block execution',
    suggestion: 'Use Promise.all() for parallel execution',
  },
  {
    id: 'large-gsp',
    name: 'Bloated getServerSideProps',
    category: 'performance',
    severity: 'high',
    regex: /getServerSideProps[\s\S]{500,}/g,
    description: 'Large getServerSideProps blocks page rendering',
    suggestion: 'Split logic or use getStaticProps with ISR',
  },
  {
    id: 'lodash-import',
    name: 'Full Lodash Import',
    category: 'bundle',
    severity: 'medium',
    regex: /import\s+_\s+from\s+['"]lodash['"]/g,
    description: 'Importing entire lodash increases bundle size',
    suggestion: 'Import specific functions: import { debounce } from "lodash"',
  },
  {
    id: 'missing-memo',
    name: 'Missing React.memo',
    category: 'performance',
    severity: 'medium',
    regex: /export\s+(default\s+)?function\s+\w+\s*\([^)]*\)\s*{[\s\S]*?return\s*\(/g,
    description: 'Component may re-render unnecessarily',
    suggestion: 'Wrap with React.memo() if props are stable',
  },
  {
    id: 'missing-next-image',
    name: 'Regular img Tag',
    category: 'performance',
    severity: 'medium',
    regex: /<img\s+[^>]*src=/g,
    description: 'Using img instead of Next.js Image component',
    suggestion: 'Use next/image for automatic optimization',
  },
  {
    id: 'useeffect-object-dep',
    name: 'useEffect Object Dependency',
    category: 'performance',
    severity: 'medium',
    regex: /useEffect\s*\([^,]+,\s*\[[^\]]*\{[^\]]*\]\s*\)/g,
    description: 'Object in useEffect deps causes infinite loops',
    suggestion: 'Use useMemo for object deps or extract primitives',
  },
  {
    id: 'heavy-computation',
    name: 'Heavy Computation in Render',
    category: 'performance',
    severity: 'high',
    regex: /return\s*\([^)]*(\bfor\s*\(|\bwhile\s*\(|\.map\([^)]*\.map\()/g,
    description: 'Expensive computation runs on every render',
    suggestion: 'Move to useMemo or useCallback',
  },
  {
    id: 'moment-import',
    name: 'Moment.js Import',
    category: 'bundle',
    severity: 'high',
    regex: /import\s+.*\s+from\s+['"]moment['"]/g,
    description: 'Moment.js is large (67KB minified)',
    suggestion: 'Use date-fns or native Intl.DateTimeFormat',
  },
  {
    id: 'console-log',
    name: 'Console Logs in Production',
    category: 'best-practice',
    severity: 'low',
    regex: /console\.(log|debug|info)\(/g,
    description: 'Console logs left in production code',
    suggestion: 'Remove or use proper logging service',
  },
  {
    id: 'env-client-exposure',
    name: 'Server Env in Client',
    category: 'security',
    severity: 'critical',
    regex: /process\.env\.(?!NEXT_PUBLIC_)\w+/g,
    description: 'Server-only env var exposed to client',
    suggestion: 'Use NEXT_PUBLIC_ prefix for client vars',
  },
];