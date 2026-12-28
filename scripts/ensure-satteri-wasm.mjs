// scripts/ensure-satteri-wasm.mjs
// Astro 7 的 Markdown 處理器 Sätteri 預設載入原生檔案（.node），
// 但 Windows「智慧型應用程式控制」會擋下這個沒有簽章的檔案，導致 npm run dev / build 無法啟動。
// Sätteri 在原生檔案載入失敗時，會改用 WebAssembly 版本（@bruits/satteri-wasm32-wasi），
// 而 WebAssembly 由 Node.js 執行，不會被擋。npm 預設不安裝這個版本，所以由這支腳本在需要時補裝。
// 只在 Windows 上執行；Vercel（Linux）會直接跳過。
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

if (process.platform !== 'win32') process.exit(0);

const wasmPkg = '@bruits/satteri-wasm32-wasi';

// 從 Astro 實際使用的 satteri 取得版本，讓 WebAssembly 版與它一致
// （@astrojs/markdown-satteri 沒有開放 require.resolve 讀 package.json，所以直接看資料夾）
const satteriPkg = [
  'node_modules/@astrojs/markdown-satteri/node_modules/satteri/package.json',
  'node_modules/satteri/package.json',
].find(existsSync);
if (!satteriPkg) process.exit(0); // 找不到 satteri（例如 Astro 改版不再使用）就不用處理
const satteriVersion = JSON.parse(readFileSync(satteriPkg, 'utf8')).version;

const installed = `node_modules/${wasmPkg}/package.json`;
if (existsSync(installed) && JSON.parse(readFileSync(installed, 'utf8')).version === satteriVersion) process.exit(0);

console.log(`安裝 ${wasmPkg}@${satteriVersion}（避免 Windows 智慧型應用程式控制擋下 Markdown 處理器）…`);
// --no-save：不寫進 package.json；--force：這個套件標示為 wasm32 平台，npm 預設會拒絕安裝
execSync(`npm install --no-save --force ${wasmPkg}@${satteriVersion}`, { stdio: 'inherit' });
