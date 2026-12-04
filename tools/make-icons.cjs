// アプリのアイコン（icon-192.png・icon-512.png）を作る。紺の地に、斜めに流れる3本の流れ星（流星群）。
// 使い方: node tools/make-icons.cjs（qa/ の playwright を使う）
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "qa", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#123554"/><g stroke="#f6d77a" stroke-linecap="round"><line x1="22" y1="20" x2="62" y2="60" stroke-width="5"/><line x1="44" y1="14" x2="76" y2="46" stroke-width="3.5" opacity="0.85"/><line x1="16" y1="46" x2="44" y2="74" stroke-width="3.5" opacity="0.85"/></g><circle cx="64" cy="62" r="6" fill="#fff6d0"/><circle cx="77" cy="47" r="4" fill="#fff6d0"/><circle cx="45" cy="75" r="4" fill="#fff6d0"/></svg></body>`);
    await p.screenshot({ path: path.join(__dirname, "..", `icon-${s}.png`), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
})();
