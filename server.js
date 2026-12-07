// Servidor de Plan Minas 2027: sirve la app y guarda los datos en un archivo JSON.
// Sin dependencias. En Railway, montar un volumen en /app/data para que los datos persistan.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(ROOT, 'data');
const FILE = path.join(DATA_DIR, 'state.json');
const TYPES = {'.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript'};
const STATIC = new Set(['/index.html', '/manifest.json', '/icon.svg', '/icon-192.png', '/icon-512.png']);

fs.mkdirSync(DATA_DIR, {recursive: true});
let state = {hash: null, docs: {}};
try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}

let writing = Promise.resolve();
function persist() {
  writing = writing.then(() => new Promise(res => {
    const tmp = FILE + '.tmp';
    fs.writeFile(tmp, JSON.stringify(state), err => { if (err) return res(); fs.rename(tmp, FILE, () => res()); });
  }));
  return writing;
}
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
function authed(req) {
  if (!state.hash) return false;
  const k = req.headers['x-key'] || '';
  const a = Buffer.from(sha(k)), b = Buffer.from(state.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function send(res, code, obj) {
  res.writeHead(code, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise((ok, bad) => {
    let n = 0, chunks = [];
    req.on('data', c => { n += c.length; if (n > 300000) { bad(new Error('grande')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { bad(e); } });
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/state' && req.method === 'GET') return send(res, 200, {claimed: !!state.hash});
    if (p === '/api/claim' && req.method === 'POST') {
      if (state.hash) return send(res, 409, {error: 'ya tiene clave'});
      const {key} = await body(req);
      if (!key || String(key).length < 6) return send(res, 400, {error: 'la clave debe tener al menos 6 caracteres'});
      state.hash = sha(key); await persist(); return send(res, 200, {ok: true});
    }
    if (p === '/api/data' && req.method === 'GET') {
      if (!authed(req)) return send(res, 401, {error: 'clave incorrecta', claimed: !!state.hash});
      return send(res, 200, {docs: state.docs});
    }
    const m = p.match(/^\/api\/doc\/([a-z0-9-]{1,40})$/);
    if (m && req.method === 'PUT') {
      if (!authed(req)) return send(res, 401, {error: 'clave incorrecta'});
      const v = await body(req);
      if (!v || typeof v !== 'object' || Array.isArray(v)) return send(res, 400, {error: 'dato inválido'});
      const old = state.docs[m[1]];
      if (!old || (v.ts || 0) >= (old.ts || 0)) state.docs[m[1]] = v;
      await persist(); return send(res, 200, {ok: true});
    }
    if (p.startsWith('/api/')) return send(res, 404, {error: 'no existe'});
    const f = p === '/' ? '/index.html' : p;
    if (!STATIC.has(f)) { res.writeHead(404); return res.end('No encontrado'); }
    fs.readFile(path.join(ROOT, f), (err, data) => {
      if (err) { res.writeHead(404); return res.end('No encontrado'); }
      res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': f === '/index.html' ? 'no-cache' : 'max-age=3600'});
      res.end(data);
    });
  } catch (e) { send(res, 400, {error: 'pedido inválido'}); }
}).listen(PORT, () => console.log('Plan Minas en el puerto ' + PORT + ', datos en ' + DATA_DIR));
