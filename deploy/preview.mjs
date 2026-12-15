// 本机静态预览。直接使用 Node 内置模块，不需要安装依赖。
import { createServer } from 'node:http';
import { existsSync, createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const local = fileURLToPath(new URL('./dist', import.meta.url));
const root = existsSync(join(local, 'index.html')) ? local : fileURLToPath(new URL('../frontend/dist', import.meta.url));
if (!existsSync(join(root, 'index.html'))) throw new Error('未找到 dist/index.html。请将整个交付包解压后打开。');
const mime = {
  '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.geojson': 'application/geo+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png',
  '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};

const server = createServer(async (req, res) => {
  const fail = (status) => { res.writeHead(status); res.end(); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405);
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const segments = pathname === '/' ? ['index.html'] : pathname.slice(1).split('/');
    if (segments.some(name => !name || name.startsWith('.') || /[\\:\x00]/.test(name))) return fail(404);
    const path = join(root, ...segments);
    const type = mime[extname(path).toLowerCase()];
    if (!type) return fail(404);
    const file = await stat(path);
    if (!file.isFile()) return fail(404);
    res.writeHead(200, {
      'Content-Type': type, 'Content-Length': file.size,
      'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(path);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch {
    fail(404);
  }
});

let port = 4175;
server.on('error', error => {
  if (error.code !== 'EADDRINUSE' || !port) throw error;
  port = 0;
  server.listen(port, '127.0.0.1');
});
server.on('listening', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  console.log('《徐霞客游记 · 舆图志》  ' + url);
  console.log('在浏览器打开上方地址。演示时请保留此窗口，按 Ctrl+C 结束预览。');
  if (process.argv.includes('--open') && process.platform === 'win32') {
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true, stdio: 'ignore' });
    browser.on('error', () => console.log('请复制预览地址到浏览器。'));
    browser.unref();
  }
});
server.listen(port, '127.0.0.1');
