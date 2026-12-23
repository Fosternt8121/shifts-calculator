import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const iconsDir = path.join(root, 'public', 'icons');
await mkdir(iconsDir, { recursive: true });

function buildSvg({ maskable = false } = {}) {
  const scale = maskable ? 0.72 : 1;
  const bgRect = maskable
    ? '<rect width="512" height="512" fill="url(#bg)"/>'
    : '<rect width="512" height="512" rx="116" fill="url(#bg)"/>';

  const rays = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const cx = Math.cos(a);
    const sy = Math.sin(a);
    const x1 = 256 + cx * 150;
    const y1 = 256 + sy * 150;
    rays.push(`<line x1="256" y1="256" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`);

    // веточки на лучах
    const bx = 256 + cx * 96;
    const by = 256 + sy * 96;
    const bl = 38;
    const a1 = a + Math.PI / 3.1;
    const a2 = a - Math.PI / 3.1;
    rays.push(
      `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${(bx + Math.cos(a1) * bl).toFixed(1)}" y2="${(by + Math.sin(a1) * bl).toFixed(1)}"/>`,
    );
    rays.push(
      `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${(bx + Math.cos(a2) * bl).toFixed(1)}" y2="${(by + Math.sin(a2) * bl).toFixed(1)}"/>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4c1d95"/>
      <stop offset="0.45" stop-color="#7c3aed"/>
      <stop offset="0.78" stop-color="#c026d3"/>
      <stop offset="1" stop-color="#fb7185"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.22" cy="0.12" r="0.85">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="heart" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff5c9a"/>
      <stop offset="1" stop-color="#ffb1cf"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#2e1065" flood-opacity="0.35"/>
    </filter>
  </defs>
  ${bgRect}
  <rect width="512" height="512" rx="${maskable ? 0 : 116}" fill="url(#glow)"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g filter="url(#soft)" stroke="#ffffff" stroke-width="17" stroke-linecap="round" fill="none">
      ${rays.join('\n      ')}
    </g>
    <g filter="url(#soft)">
      <path d="M256 330 C 206 294, 170 262, 170 222 C 170 196, 190 178, 214 178 C 233 178, 248 190, 256 206 C 264 190, 279 178, 298 178 C 322 178, 342 196, 342 222 C 342 262, 306 294, 256 330 Z"
            fill="url(#heart)" stroke="#ffffff" stroke-width="12" stroke-linejoin="round"/>
    </g>
  </g>
</svg>`;
}

const standard = Buffer.from(buildSvg());
const maskable = Buffer.from(buildSvg({ maskable: true }));

await Promise.all([
  sharp(standard).resize(192, 192).png().toFile(path.join(iconsDir, 'icon-192.png')),
  sharp(standard).resize(512, 512).png().toFile(path.join(iconsDir, 'icon-512.png')),
  sharp(maskable).resize(512, 512).png().toFile(path.join(iconsDir, 'icon-maskable-512.png')),
  sharp(standard).resize(180, 180).png().toFile(path.join(iconsDir, 'apple-touch-icon.png')),
]);

console.log('Icons generated in public/icons');
