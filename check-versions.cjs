const fs = require('fs');
const pkgs = ['react','react-dom','vite','vite-plugin-pwa','zustand','typescript','@vitejs/plugin-react','terser','workbox-window','@types/react','@types/react-dom','@types/node'];
for (const p of pkgs) {
  try {
    const j = JSON.parse(fs.readFileSync('node_modules/' + p + '/package.json', 'utf8'));
    console.log(p, j.version);
  } catch (e) {
    console.log(p, 'MISSING');
  }
}