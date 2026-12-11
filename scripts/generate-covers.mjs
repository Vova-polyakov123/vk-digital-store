import fs from 'node:fs';

const dir = 'public/covers';
fs.mkdirSync(dir, { recursive: true });

const covers = [
  { name: 'ai-prompts.svg', title: 'Нейросети и промптинг', sub: 'Рабочая система', c1: '#1a1630', c2: '#5b4bd6', accent: '#d8b36a' },
  { name: 'vk-automation.svg', title: 'Автоматизация ВК', sub: 'Контент и продажи', c1: '#101a2a', c2: '#2f7dd6', accent: '#7ee0b8' },
  { name: 'vk-miniapp.svg', title: 'VK Mini App', sub: 'Запуск магазина', c1: '#1a1320', c2: '#a050c8', accent: '#f3d9a2' },
  { name: 'content-money.svg', title: 'Монетизация контента', sub: 'От аудитории к продажам', c1: '#1f1a10', c2: '#c88a2a', accent: '#ffe3a3' },
  { name: 'productivity.svg', title: 'Личная продуктивность', sub: 'Система без выгорания', c1: '#10201a', c2: '#2fa87a', accent: '#d8f3a2' },
];

for (const c of covers) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c.c1}"/><stop offset="100%" stop-color="${c.c2}"/></linearGradient>
    <radialGradient id="r" cx="80%" cy="20%" r="60%"><stop offset="0%" stop-color="${c.accent}" stop-opacity="0.55"/><stop offset="100%" stop-color="${c.accent}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#g)"/>
  <rect width="1200" height="750" fill="url(#r)"/>
  <circle cx="980" cy="120" r="220" fill="${c.accent}" fill-opacity="0.08"/>
  <circle cx="180" cy="640" r="260" fill="#ffffff" fill-opacity="0.04"/>
  <rect x="70" y="70" width="1060" height="610" rx="28" fill="none" stroke="${c.accent}" stroke-opacity="0.35"/>
  <text x="90" y="140" font-family="Arial, sans-serif" font-size="28" fill="${c.accent}" letter-spacing="8">VK DIGITAL STORE</text>
  <text x="90" y="320" font-family="Arial, sans-serif" font-size="78" font-weight="700" fill="#f5f1e8">${c.title}</text>
  <text x="90" y="395" font-family="Arial, sans-serif" font-size="38" fill="#d7deea">${c.sub}</text>
  <rect x="90" y="470" rx="18" ry="18" width="180" height="54" fill="${c.accent}" fill-opacity="0.18" stroke="${c.accent}" stroke-opacity="0.45"/>
  <text x="120" y="505" font-family="Arial, sans-serif" font-size="24" fill="${c.accent}">PDF-гайд</text>
  <rect x="290" y="470" rx="18" ry="18" width="210" height="54" fill="#ffffff" fill-opacity="0.06" stroke="#ffffff" stroke-opacity="0.18"/>
  <text x="320" y="505" font-family="Arial, sans-serif" font-size="24" fill="#f5f1e8">Практика</text>
  <text x="90" y="640" font-family="Arial, sans-serif" font-size="24" fill="#c7cfdd">Премиальный материал • Мгновенная выдача</text>
</svg>`;
  fs.writeFileSync(dir + '/' + c.name, svg, 'utf8');
}

const previews = [
  { name: 'preview-1.svg', label: 'Содержание и структура', color: '#2a3558' },
  { name: 'preview-2.svg', label: 'Практические шаги', color: '#3a2a52' },
  { name: 'preview-3.svg', label: 'Чек-лист внедрения', color: '#244a3d' },
];

for (const p of previews) {
  const lines = [0,1,2,3,4,5,6,7,8].map((i) => `<rect x="70" y="${320 + i * 78}" width="${740 - (i % 3) * 80}" height="16" rx="8" fill="#ddd4c3"/>`).join('\n  ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
  <rect width="900" height="1200" fill="#f8f5ef"/>
  <rect x="40" y="40" width="820" height="1120" rx="18" fill="none" stroke="#d8c9a8"/>
  <rect x="0" y="0" width="900" height="160" fill="${p.color}"/>
  <text x="70" y="95" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#f5f1e8">${p.label}</text>
  <text x="70" y="240" font-family="Arial, sans-serif" font-size="28" fill="#8a6528">VK DIGITAL STORE</text>
  ${lines}
  <rect x="70" y="1020" width="760" height="110" rx="16" fill="#fbf1da" stroke="#ecdcb8"/>
  <text x="100" y="1070" font-family="Arial, sans-serif" font-size="28" fill="#8a6528">Чек-лист: применяйте сразу</text>
  <text x="100" y="1108" font-family="Arial, sans-serif" font-size="22" fill="#5f6778">Практика + структура + результат</text>
</svg>`;
  fs.writeFileSync(dir + '/' + p.name, svg, 'utf8');
}

console.log('covers ok');
