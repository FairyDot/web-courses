
const TECH = [
  [/typescript|\bts\b/, { label: 'ts', bg: '#3178c6', fg: '#ffffff' }],
  [/react|jsx/, { label: 'react', bg: '#1d7f9e', fg: '#ffffff' }],
  [/node\.?js|\bnode\b|express/, { label: 'node', bg: '#3f7f3a', fg: '#ffffff' }],
  [/javascript|\bjs\b|ecmascript|скрипт|dom\b/, { label: 'js', bg: '#f0c419', fg: '#2b2111' }],
  [/html|разметк|вёрстк|верстк|\bтег/, { label: 'html', bg: '#e04e27', fg: '#ffffff' }],
  [/css|стил|flex|grid|sass|scss|селектор/, { label: 'css', bg: '#2a62d8', fg: '#ffffff' }],
  [/c\+\+|cpp|плюсы/, { label: 'c++', bg: '#00599c', fg: '#ffffff' }],
  [/c#|csharp|\.net/, { label: 'c#', bg: '#68217a', fg: '#ffffff' }],
  [/python|питон|\bpy\b|django/, { label: 'py', bg: '#2f5f8a', fg: '#ffd84a' }],
  [/\bjava\b|джава|spring/, { label: 'java', bg: '#b0382b', fg: '#ffffff' }],
  [/kotlin/, { label: 'kt', bg: '#6b45d9', fg: '#ffffff' }],
  [/swift/, { label: 'swift', bg: '#e1502c', fg: '#ffffff' }],
  [/\bgo\b|golang/, { label: 'go', bg: '#007d9c', fg: '#ffffff' }],
  [/rust/, { label: 'rust', bg: '#a5451f', fg: '#ffffff' }],
  [/php|laravel/, { label: 'php', bg: '#5f6aa6', fg: '#ffffff' }],
  [/sql|баз[аыу] данных|postgres|mysql/, { label: 'sql', bg: '#336791', fg: '#ffffff' }],
  [/\bgit\b|github|версий/, { label: 'git', bg: '#c9472a', fg: '#ffffff' }],
  [/bash|linux|терминал|shell|консол/, { label: 'bash', bg: '#2d2a26', fg: '#f3e9d8' }],
  [/анализ данных|статистик|pandas|\bdata\b|выборк|медиан/, { label: 'data', bg: '#6d4a8f', fg: '#ffffff' }],
];

const FALLBACK = [
  { label: '{ }', bg: '#b4532f', fg: '#fff8ee' },
  { label: '</>', bg: '#4f7a52', fg: '#fff8ee' },
  { label: '#', bg: '#8a5a2b', fg: '#fff8ee' },
  { label: 'λ', bg: '#7d4e7a', fg: '#fff8ee' },
  { label: '=>', bg: '#2f6f7e', fg: '#fff8ee' },
  { label: '::', bg: '#9b3d35', fg: '#fff8ee' },
];

export function detectTech(text) {
  const s = String(text ?? '').toLowerCase();
  for (const [re, tech] of TECH) if (re.test(s)) return tech;
  return null;
}

export const techOf = (text, fallbackIndex = 0) =>
  detectTech(text) ?? FALLBACK[Math.abs(fallbackIndex) % FALLBACK.length];

export const moduleTech = (module, index) =>
  detectTech(module.name) ??
  detectTech((module.lessons ?? []).map((l) => l.name).join(' ')) ??
  FALLBACK[index % FALLBACK.length];
