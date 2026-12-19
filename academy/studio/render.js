// רינדור פרק לקובץ וידאו: node render.js senses-1 [fps]
// דורש playwright (Chromium) ו-ffmpeg. יוצר academy/video/<name>.mp4 ותמונת שער academy/img/<name>.jpg
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path'), fs = require('fs');
const name = process.argv[2], fps = +(process.argv[3] || 30);
const dir = __dirname, out = path.join(dir, '..', 'video'), img = path.join(dir, '..', 'img'), tmp = path.join(require('os').tmpdir(), 'kb-' + name);
fs.mkdirSync(tmp, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('page error:', e.message));
  await p.goto('file://' + path.join(dir, name + '.html') + '?render');
  const total = await p.evaluate(() => window.__ready);
  const cues = await p.evaluate(() => window.__cues), [w, h] = await p.evaluate(() => window.__size), bpm = await p.evaluate(() => window.__bpm);
  await p.setViewportSize({ width: w, height: h });
  fs.writeFileSync(path.join(tmp, 'cues.json'), JSON.stringify({ total, cues, bpm }));
  const cdp = await p.context().newCDPSession(p);
  const silent = path.join(tmp, 'silent.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '24', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(total * fps);
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => window.__seek(t), i / fps);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
    const buf = Buffer.from(data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % (fps * 10) === 0) console.log(`${name}: ${(i / fps).toFixed(0)}s / ${total}s`);
  }
  // תמונת שער: פריים מהפתיחה, אחרי שכל הכותרות נכנסו
  await p.evaluate(t => window.__seek(t), +(process.argv[4] || 4.2));
  await p.screenshot({ path: path.join(tmp, 'poster.png') });
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  execFileSync('python3', [path.join(dir, 'music.py'), path.join(tmp, 'cues.json'), path.join(tmp, 'music.wav')], { stdio: 'inherit' });
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(img, { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', path.join(tmp, 'music.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', path.join(out, name + '.mp4')]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(tmp, 'poster.png'), '-vf', w > h ? 'scale=1280:-1' : 'scale=720:-1', '-q:v', '4', path.join(img, name + '.jpg')]);
  console.log('done', path.join(out, name + '.mp4'));
})();
