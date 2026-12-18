#!/usr/bin/env node
// IRONCRYPT progress screenshot capture (1920x1080 real game frames).
// Usage: node scripts/progress_shot.mjs [outDir] [distDir]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const outDir = path.resolve(process.argv[2] || '/tmp/ironcrypt-progress');
const distDir = path.resolve(process.argv[3] || path.join(process.cwd(), 'dist'));
const port = 8900 + Math.floor(Math.random() * 200);
const cdpPort = 9400 + Math.floor(Math.random() * 200);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-prof-progress-'));
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn('python3', ['-m', 'http.server', String(port), '--directory', distDir], { stdio: 'ignore' });
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

async function cleanup(code = 0) {
  try { chrome.kill(); } catch {}
  try { server.kill(); } catch {}
  await sleep(200);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(code);
}

try {
  await sleep(1500);
  const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  const evalJs = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };
  const key = async (k, code, vk) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); const p = path.join(outDir, name); fs.writeFileSync(p, Buffer.from(r.result.data, 'base64')); console.log(p); };
  const clickBtn = async (text) => evalJs(`(()=>{const b=Array.from(document.querySelectorAll('button')).find(b=>b.innerText.includes(${JSON.stringify(text)})); if(!b) return false; b.click(); return true;})()`);
  const url = `http://127.0.0.1:${port}/`;
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(2600);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  // English language default
  await shot(`title-${stamp}.png`);
  await clickBtn('Sanctuary Hub');
  await sleep(2200);
  await shot(`sanctuary-${stamp}.png`);
  await send('Page.navigate', { url });
  await sleep(2400);
  await clickBtn('Start Run');
  await sleep(3600);
  await shot(`gameplay-${stamp}.png`);
  await key('d', 'KeyD', 68); await sleep(450);
  await key('w', 'KeyW', 87); await sleep(350);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1300, y: 520 });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 1300, y: 520, button: 'left', clickCount: 1 });
  await sleep(700);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1300, y: 520, button: 'left', clickCount: 1 });
  await sleep(500);
  await shot(`combat-${stamp}.png`);
  await key('Escape', 'Escape', 27);
  await sleep(600);
  await shot(`pause-or-modal-${stamp}.png`);
  ws.close();
  await cleanup(0);
} catch (e) {
  console.error('progress_shot error:', e?.message || e);
  await cleanup(1);
}
