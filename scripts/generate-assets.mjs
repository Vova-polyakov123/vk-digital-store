import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const coversDir = path.join(root, 'public', 'covers');
const demoDir = path.join(root, 'public', 'demo');
fs.mkdirSync(coversDir, { recursive: true });
fs.mkdirSync(demoDir, { recursive: true });

const gold = '#D4AF37';
const lightGold = '#F3E5AB';

function cover({ file, kicker, title, subtitle, accent = gold, art }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#141821"/>
      <stop offset="0.55" stop-color="#0B0D12"/>
      <stop offset="1" stop-color="#07080B"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${lightGold}"/>
      <stop offset="0.5" stop-color="${gold}"/>
      <stop offset="1" stop-color="#8C6410"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.78" cy="0.18" r="0.65">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.28"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M 60 0 L 0 0 0 60" fill="none" stroke="${gold}" stroke-opacity="0.07" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="800" fill="url(#bg)"/>
  <rect width="1200" height="800" fill="url(#grid)"/>
  <rect width="1200" height="800" fill="url(#glow)"/>
  <rect x="42" y="42" width="1116" height="716" rx="20" fill="none" stroke="${gold}" stroke-opacity="0.28"/>
  <rect x="58" y="58" width="1084" height="684" rx="12" fill="none" stroke="${gold}" stroke-opacity="0.1"/>
  <g opacity="0.9">${art}</g>
  <text x="92" y="128" fill="${gold}" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" letter-spacing="8">${kicker}</text>
  <text x="92" y="258" fill="#FFFFFF" font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="700">${title}</text>
  <text x="96" y="318" fill="#B8BEC9" font-family="Arial, Helvetica, sans-serif" font-size="24" letter-spacing="2">${subtitle}</text>
  <line x1="92" y1="650" x2="360" y2="650" stroke="url(#gold)" stroke-width="3"/>
  <text x="92" y="705" fill="${gold}" font-family="Arial, Helvetica, sans-serif" font-size="18" letter-spacing="6">AURUM · PRIVATE DIGITAL CLUB</text>
  <text x="1060" y="705" fill="#6E7480" font-family="Arial, Helvetica, sans-serif" font-size="16" text-anchor="end" letter-spacing="3">EST. 2026</text>
</svg>`;
  fs.writeFileSync(path.join(coversDir, file), svg, 'utf8');
}

cover({
  file: 'capital-blueprint.svg',
  kicker: 'PRIVATE WEALTH SYSTEM',
  title: 'Capital Blueprint',
  subtitle: 'АРХИТЕКТУРА ЛИЧНОГО КАПИТАЛА',
  art: `
    <g transform="translate(760 240)">
      <rect x="0" y="210" width="70" height="180" rx="4" fill="${gold}" opacity="0.22"/>
      <rect x="95" y="160" width="70" height="230" rx="4" fill="${gold}" opacity="0.36"/>
      <rect x="190" y="105" width="70" height="285" rx="4" fill="${gold}" opacity="0.58"/>
      <rect x="285" y="44" width="70" height="346" rx="4" fill="url(#gold)" opacity="0.95"/>
      <path d="M20 190 L125 140 L220 90 L315 30" fill="none" stroke="${lightGold}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="315" cy="30" r="11" fill="${lightGold}"/>
      <path d="M0 430 H380" stroke="${gold}" stroke-opacity="0.35"/>
    </g>
  `,
});

cover({
  file: 'private-checklist.svg',
  kicker: '100 CONTROL POINTS',
  title: 'Private Checklist',
  subtitle: 'ЕЖЕКВАРТАЛЬНЫЙ АУДИТ КАПИТАЛА',
  art: `
    <g transform="translate(760 170)" fill="none" stroke="${gold}">
      <rect x="0" y="0" width="330" height="430" rx="18" stroke-opacity="0.35"/>
      <rect x="20" y="20" width="290" height="390" rx="10" stroke-opacity="0.14"/>
      ${Array.from({ length: 7 }, (_, i) => {
        const y = 86 + i * 46;
        return `<g><rect x="44" y="${y - 14}" width="22" height="22" rx="5" stroke-opacity="0.5"/><path d="M49 ${y - 3} L55 ${y + 3} L64 ${y - 9}" stroke="${lightGold}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><line x1="86" y1="${y}" x2="272" y2="${y}" stroke-opacity="0.24" stroke-width="6"/></g>`;
      }).join('')}
    </g>
  `,
});

cover({
  file: 'lut-vault.svg',
  kicker: 'CINEMATIC COLOR COLLECTION',
  title: 'LUT Vault',
  subtitle: '42 ПРОФИЛЯ ДЛЯ ЗАКРЫТЫХ СЪЁМОК',
  accent: '#B8892E',
  art: `
    <g transform="translate(710 190)">
      <rect x="0" y="0" width="390" height="420" rx="18" fill="#0E1118" stroke="${gold}" stroke-opacity="0.3"/>
      <rect x="24" y="26" width="150" height="168" rx="8" fill="#1C2430"/>
      <rect x="186" y="26" width="180" height="168" rx="8" fill="#3A2D1C"/>
      <rect x="24" y="206" width="180" height="188" rx="8" fill="#19302F"/>
      <rect x="216" y="206" width="150" height="188" rx="8" fill="#2A1F2E"/>
      <circle cx="99" cy="110" r="42" fill="${lightGold}" opacity="0.18"/>
      <circle cx="276" cy="110" r="42" fill="${gold}" opacity="0.28"/>
      <path d="M24 330 Q90 280 150 320 T204 300" fill="none" stroke="${lightGold}" stroke-width="4" opacity="0.7"/>
      <path d="M216 320 Q280 270 366 330" fill="none" stroke="${gold}" stroke-width="4" opacity="0.7"/>
    </g>
  `,
});

cover({
  file: 'founder-deck.svg',
  kicker: 'INVESTOR NARRATIVE',
  title: 'Founder Deck',
  subtitle: '14 СЛАЙДОВ, КОТОРЫЕ ЗАКРЫВАЮТ РАУНД',
  art: `
    <g transform="translate(748 180)">
      <rect x="0" y="0" width="350" height="220" rx="14" fill="#11151D" stroke="${gold}" stroke-opacity="0.4"/>
      <rect x="26" y="28" width="298" height="164" rx="8" fill="none" stroke="${gold}" stroke-opacity="0.16"/>
      <rect x="50" y="52" width="120" height="12" rx="6" fill="${gold}" opacity="0.9"/>
      <rect x="50" y="82" width="190" height="8" rx="4" fill="#6D7480" opacity="0.5"/>
      <rect x="50" y="102" width="160" height="8" rx="4" fill="#6D7480" opacity="0.35"/>
      <rect x="50" y="140" width="72" height="30" rx="6" fill="${gold}" opacity="0.22"/>
      <rect x="132" y="140" width="72" height="30" rx="6" fill="${gold}" opacity="0.14"/>
      <rect x="28" y="248" width="294" height="180" rx="14" fill="#0E1118" stroke="${gold}" stroke-opacity="0.22"/>
      <path d="M52 380 L110 330 L160 350 L214 286 L292 306" fill="none" stroke="${lightGold}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="292" cy="306" r="9" fill="${lightGold}"/>
    </g>
  `,
});

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3E5AB"/><stop offset="0.5" stop-color="#D4AF37"/><stop offset="1" stop-color="#8C6410"/></linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="#0B0D12"/>
  <rect x="3" y="3" width="58" height="58" rx="13" fill="none" stroke="#D4AF37" stroke-opacity="0.45"/>
  <path d="M20 46 L32 16 L44 46 M25 36 H39" fill="none" stroke="url(#g)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
fs.writeFileSync(path.join(root, 'public', 'favicon.svg'), favicon, 'utf8');

function pdf({ file, title, subtitle, lines }) {
  const escapePdf = (value) => value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const contentLines = [
    '0.043 0.051 0.071 rg',
    '0 0 595 842 re f',
    '0.831 0.686 0.216 RG 0.9 w',
    '36 36 m 559 36 l S',
    '36 806 m 559 806 l S',
    `0.953 0.898 0.671 rg BT /F1 28 Tf 52 748 Td (${escapePdf(title)}) Tj ET`,
    `0.737 0.749 0.784 rg BT /F1 11 Tf 52 724 Td (${escapePdf(subtitle)}) Tj ET`,
    '0.831 0.686 0.216 rg BT /F1 10 Tf 52 690 Td (AURUM PRIVATE DIGITAL CLUB) Tj ET',
  ];
  lines.forEach((line, index) => {
    contentLines.push(
      `0.784 0.808 0.847 rg BT /F1 11 Tf 52 ${640 - index * 22} Td (${escapePdf(line)}) Tj ET`,
    );
  });
  contentLines.push(
    '0.545 0.573 0.627 rg BT /F1 9 Tf 52 86 Td (Demo asset. Paid access is delivered through the secured vault.) Tj ET',
  );
  const stream = contentLines.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ];
  let output = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(output, 'latin1'));
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(output, 'latin1');
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    output += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  fs.writeFileSync(path.join(demoDir, file), Buffer.from(output, 'latin1'));
}

pdf({
  file: 'capital-blueprint.pdf',
  title: 'Capital Blueprint',
  subtitle: 'PRIVATE WEALTH ARCHITECTURE / 2026 EDITION',
  lines: [
    '01. Reserve contour: liquidity, obligations, insurance.',
    '02. Protected capital: low-volatility core and legal structure.',
    '03. Growth block: diversified equity, venture and real assets.',
    '04. Rebalancing rules: quarterly review, risk budget, decision log.',
    '05. Personal financial plan: cashflow map and capital allocation table.',
    '06. Investment idea checklist: thesis, downside, horizon, exit.',
    '',
    'This demo file confirms the delivery pipeline. The full edition is',
    'issued to the buyer through the secured download endpoint.',
  ],
});

pdf({
  file: 'private-checklist.pdf',
  title: 'Private Checklist 100',
  subtitle: 'QUARTERLY CAPITAL AUDIT / PRINT EDITION',
  lines: [
    'Risk: concentration, currency, counterparty, liquidity, legal.',
    'Taxes: residency, reporting, withholding, exit scenarios.',
    'Family: governance, succession, insurance, emergency access.',
    'Goals: horizon, target return, drawdown limit, review cadence.',
    'Discipline: decision journal, independent check, cooling period.',
    '',
    '100 control points are grouped into 7 blocks. Print A4 or use',
    'the iPad edition for a quarterly portfolio review.',
  ],
});

pdf({
  file: 'vault-access-note.pdf',
  title: 'Vault Access Note',
  subtitle: 'SECURE DELIVERY / LICENSE TERMS',
  lines: [
    'Your purchase is linked to your VK account.',
    'The download token is personal and must not be shared.',
    'Files are delivered only after payment confirmation.',
    'Support: use the Help tab inside the mini app.',
  ],
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zip({ file, entries }) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const data = Buffer.from(entry.data, 'utf8');
    const compressed = zlib.deflateRawSync(data);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);

    offset += local.length + name.length + compressed.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  fs.writeFileSync(path.join(demoDir, file), Buffer.concat([...localParts, ...centralParts, end]));
}

zip({
  file: 'cinematic-lut-vault.zip',
  entries: [
    {
      name: 'README.txt',
      data: 'AURUM / Cinematic LUT Vault\n\n42 profiles for DaVinci Resolve, Premiere Pro, Final Cut Pro and Lightroom.\nThis demo archive proves secure ZIP delivery.\n',
    },
    {
      name: 'LUTs/Nocturne.cube',
      data: 'TITLE "Nocturne"\nLUT_3D_SIZE 2\n0.04 0.05 0.07\n0.64 0.42 0.12\n0.12 0.18 0.24\n0.92 0.82 0.58\n0.04 0.05 0.07\n0.64 0.42 0.12\n0.12 0.18 0.24\n0.92 0.82 0.58\n',
    },
  ],
});

zip({
  file: 'founder-deck-framework.zip',
  entries: [
    {
      name: 'README.txt',
      data: 'AURUM / Founder Deck Framework\n\n14 slides, narrative prompts, due diligence checklist and a demo case.\nThis archive confirms secure ZIP delivery.\n',
    },
    {
      name: 'slides-outline.md',
      data: '# Founder Deck\n\n1. One-line thesis\n2. Problem\n3. Insight\n4. Product\n5. Market\n6. Traction\n7. Business model\n8. Unit economics\n9. Competition\n10. Moat\n11. Team\n12. Roadmap\n13. Ask\n14. Appendix\n',
    },
  ],
});

console.log('Assets generated.');
