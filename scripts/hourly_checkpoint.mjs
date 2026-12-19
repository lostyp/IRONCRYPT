#!/usr/bin/env node
// IRONCRYPT hourly playable checkpoint.
//
// Verifies the committed HEAD in an isolated checkout (work1's in-progress
// working tree is never touched), takes real 1920x1080 screenshots, and when
// everything passes creates + pushes an annotated tag `hourly-<YYYYMMDD-HHMM>`
// so the owner / bigger / work1 can inspect exactly what was playable.
//
// Usage: node scripts/hourly_checkpoint.mjs [repoDir] [outDir]
// Output: last stdout line is a JSON summary (also written to <outDir>/hourly_checkpoint.json).

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(process.argv[2] || process.cwd());
const OUT = path.resolve(process.argv[3] || '/tmp/ironcrypt-progress');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function sh(cmd, args, opts = {}) {
  try {
    const out = execFileSync(cmd, args, {
      cwd: opts.cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 128 * 1024 * 1024, timeout: opts.timeout ?? 300000,
    });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}`, status: e.status ?? -1 };
  }
}

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
const tag = `hourly-${stamp}`;

const result = {
  time: now.toISOString(),
  repo: REPO,
  head: null, headSubject: null, dirtyFiles: 0,
  test: null, build: null, smoke: null, tag: null, tagPushed: false,
  playable: false, failures: [], shots: {},
};

function finish(code = 0) {
  const jsonPath = path.join(OUT, 'hourly_checkpoint.json');
  try { fs.writeFileSync(jsonPath, JSON.stringify(result, null, 2)); } catch {}
  console.log(JSON.stringify(result));
  process.exit(code);
}

// ---------------------------------------------------------------- git state
{
  const h = sh('git', ['-C', REPO, 'rev-parse', 'HEAD']);
  if (!h.ok) { result.failures.push('git rev-parse HEAD failed'); finish(1); }
  result.head = h.out.trim();
  const s = sh('git', ['-C', REPO, 'log', '-1', '--format=%s', 'HEAD']);
  result.headSubject = s.ok ? s.out.trim() : '';
  const st = sh('git', ['-C', REPO, 'status', '--porcelain']);
  result.dirtyFiles = st.ok ? st.out.split('\n').filter(Boolean).length : -1;
}

// ------------------------------------------------- isolated checkout of HEAD
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ironcrypt-gate-'));
let chrome = null, server = null, profile = null;
async function cleanup() {
  try { chrome?.kill(); } catch {}
  try { server?.kill(); } catch {}
  await sleep(180);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  try { if (profile) fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}

try {
  const archive = spawnSync('bash', ['-c', `git -C ${JSON.stringify(REPO)} archive HEAD | tar -x -C ${JSON.stringify(tmp)}`], { encoding: 'utf8' });
  if (archive.status !== 0) { result.failures.push('git archive HEAD failed: ' + (archive.stderr || '').slice(0, 200)); await cleanup(); finish(1); }
  const nm = path.join(REPO, 'node_modules');
  if (fs.existsSync(nm)) fs.symlinkSync(nm, path.join(tmp, 'node_modules'), 'dir');

  // ------------------------------------------------------------- unit tests
  const testRun = sh('npm', ['test'], { cwd: tmp, timeout: 180000 });
  const testOut = testRun.out || '';
  const tests = Number((testOut.match(/^ℹ tests (\d+)/m) || [])[1] || 0);
  const pass = Number((testOut.match(/^ℹ pass (\d+)/m) || [])[1] || 0);
  const fail = Number((testOut.match(/^ℹ fail (\d+)/m) || [])[1] || 0);
  result.test = { ok: testRun.ok && fail === 0 && tests > 0, tests, pass, fail };
  if (!result.test.ok) result.failures.push(`npm test failed (tests=${tests} pass=${pass} fail=${fail})`);

  // --------------------------------------------------------------- tsc lint
  const lintRun = sh('npm', ['run', 'lint'], { cwd: tmp, timeout: 180000 });
  result.lint = { ok: lintRun.ok };
  if (!lintRun.ok) result.failures.push('npm run lint (tsc) failed');

  // ------------------------------------------------------------------ build
  const buildRun = sh('npx', ['vite', 'build'], { cwd: tmp, timeout: 240000 });
  const dist = path.join(tmp, 'dist');
  result.build = { ok: buildRun.ok && fs.existsSync(path.join(dist, 'index.html')) };
  if (!result.build.ok) result.failures.push('vite build failed');

  // ------------------------------------------------- real-game smoke test
  if (result.build.ok) {
    const port = 8900 + Math.floor(Math.random() * 300);
    const cdpPort = 9400 + Math.floor(Math.random() * 300);
    profile = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-hourly-'));
    server = spawn('python3', ['-m', 'http.server', String(port), '--directory', dist], { stdio: 'ignore' });
    chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
      `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
    await sleep(1800);

    const errors = [];
    let ws = null;
    try {
      const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json();
      const page = targets.find((t) => t.type === 'page');
      if (!page) throw new Error('no chrome page target');
      ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
      let id = 0; const pending = new Map();
      ws.addEventListener('message', (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
        if (m.method === 'Runtime.exceptionThrown') {
          const d = m.params?.exceptionDetails;
          errors.push('exception: ' + (d?.exception?.description || d?.text || 'unknown').slice(0, 300));
        }
        if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') {
          const txt = (m.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300);
          if (txt) errors.push('console.error: ' + txt);
        }
      });
      const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
      const evalJs = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };
      const key = async (k, code, vk) => {
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
      };
      const shot = async (name) => {
        const r = await send('Page.captureScreenshot', { format: 'png' });
        const p = path.join(OUT, `${name}-${tag}.png`);
        fs.writeFileSync(p, Buffer.from(r.result.data, 'base64'));
        return p;
      };
      const clickBtn = async (texts) => evalJs(`(()=>{const ts=${JSON.stringify(texts)}; const b=Array.from(document.querySelectorAll('button')).find(b=>ts.some(t=>b.innerText.includes(t))); if(!b) return false; b.click(); return true;})()`);
      await send('Page.enable'); await send('Runtime.enable');
      await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
      await sleep(3000);

      const canvasInfo = async () => evalJs(`(()=>{const cs=Array.from(document.querySelectorAll('canvas')); let ink=0, maxW=0, maxH=0; for(const c of cs){ if(c.width>maxW) maxW=c.width; if(c.height>maxH) maxH=c.height; try{ const ctx=c.getContext('2d'); if(!ctx) continue; const d=ctx.getImageData(0,0,Math.min(c.width,320),Math.min(c.height,180)).data; for(let i=3;i<d.length;i+=40){ if(d[i]>0) ink++; } }catch(e){} } return {count:cs.length, ink, maxW, maxH, text:(document.body?.innerText||'').slice(0,400)}; })()`);
      const t0 = await canvasInfo();
      result.shots.title = await shot('title');

      const holdSkip = async () => {
        const rect = await evalJs(`(()=>{const b=Array.from(document.querySelectorAll('button')).find(b=>/Skip|跳过/.test(b.innerText)); if(!b) return null; const r=b.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
        if (!rect) return false;
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
        await sleep(1000); // hold-to-skip is 650ms
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
        await sleep(500);
        return true;
      };
      const started = await clickBtn(['Start Run', '开始', '进入', 'New Run', 'Play']);
      await sleep(1400);
      // hold-to-skip the opening story overlay (prologue), up to 3 layers
      for (let i = 0; i < 3; i++) { if (!(await holdSkip())) break; await sleep(400); }
      await sleep(900);
      const t1 = await canvasInfo();
      result.shots.gameplay = await shot('gameplay');

      // move + shoot for a couple of seconds
      await key('d', 'KeyD', 68); await sleep(250);
      await key('w', 'KeyW', 87); await sleep(200);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1280, y: 560 });
      for (let i = 0; i < 4; i++) {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 1280, y: 560, button: 'left', clickCount: 1 });
        await sleep(160);
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1280, y: 560, button: 'left', clickCount: 1 });
        await sleep(260);
      }
      const t2 = await canvasInfo();
      result.shots.combat = await shot('combat');

      // pause / modal
      await key('Escape', 'Escape', 27); await sleep(500);
      result.shots.pause = await shot('pause');

      const alive = t0.count > 0 || t1.count > 0 || t2.count > 0;
      const inkOk = (t0.ink + t1.ink + t2.ink) > 30;
      result.smoke = {
        ok: alive && inkOk && started === true && errors.length === 0,
        started: started === true, canvases: t2.count, ink: t0.ink + t1.ink + t2.ink,
        errors: errors.slice(0, 8),
      };
      if (started !== true) result.failures.push('Start Run button not found / not clickable');
      if (!alive) result.failures.push('no game canvas rendered');
      if (!inkOk) result.failures.push('canvases appear blank');
      if (errors.length) result.failures.push(`browser errors: ${errors.length}`);
      ws.close();
    } catch (e) {
      result.smoke = { ok: false, error: String(e?.message || e) };
      result.failures.push('smoke test error: ' + String(e?.message || e));
    }
  }

  // -------------------------------------------------------------- verdict + tag
  result.playable = result.failures.length === 0 && result.test?.ok && result.build?.ok && result.smoke?.ok;
  if (result.playable) {
    const msg = `IRONCRYPT hourly playable checkpoint ${stamp}: tests ${result.test.pass}/${result.test.tests}, lint+build+real-browser smoke green (${result.head.slice(0, 7)})`;
    const exists = sh('git', ['-C', REPO, 'rev-parse', '-q', '--verify', `refs/tags/${tag}`]);
    if (exists.ok) {
      result.tag = tag; result.tagNote = 'tag already existed';
    } else {
      const t = sh('git', ['-C', REPO, 'tag', '-a', tag, result.head, '-m', msg]);
      if (t.ok) { result.tag = tag; } else { result.failures.push('git tag failed: ' + (t.out || '').slice(0, 200)); }
    }
    if (result.tag) {
      const p = sh('git', ['-C', REPO, 'push', 'origin', `refs/tags/${result.tag}`], { timeout: 60000 });
      result.tagPushed = p.ok;
      if (!p.ok) result.tagPushError = (p.out || '').slice(0, 300);
    }
    result.tagMessage = msg;
  } else {
    result.failures.push('NOT playable — no tag created');
  }
} catch (e) {
  result.failures.push('unexpected: ' + String(e?.message || e));
}

await cleanup();
finish(result.playable ? 0 : 2);
