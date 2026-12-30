// Lets the Antigravity web UI run under code-server's /proxy/<port>/ path.
const http = require('http'), net = require('net');
const LISTEN = +(process.env.PROXY_PORT || 18700);
const TARGET = +(process.env.AGY_PORT || 18701);
const PREFIX = `/proxy/${LISTEN}`;

// agy checks Host/Origin, which headers() rewrites, so check them here first.
// Extra names: ALLOWED_HOSTS=a.example,10.0.0.5
const ALLOWED = new Set(['localhost', '127.0.0.1', ...(process.env.ALLOWED_HOSTS || '').split(',')]);
try { ALLOWED.add(new URL(process.env.VSCODE_PROXY_URI.replace('{{port}}', LISTEN)).hostname); } catch {}
const known = url => { try { return ALLOWED.has(new URL(url).hostname); } catch { return false; } };
const allowed = ({ headers: { host, origin } }) => {
  const ok = known(`http://${host}`) && (origin === undefined || known(origin));
  if (!ok) console.log(`blocked: host=${host} origin=${origin}`);
  return ok;
};

// Runs in the browser before the app: the app assumes it lives at "/".
const shim = `<script>(()=>{
const P=${JSON.stringify(PREFIX)};
const fix=u=>{try{const x=new URL(u,location.href);
 if(x.host===location.host&&x.pathname!==P&&!x.pathname.startsWith(P+'/'))x.pathname=P+x.pathname;
 return x.href}catch{return u}};
const f=window.fetch;window.fetch=(i,o)=>i instanceof Request?f(new Request(fix(i.url),i),o):f(fix(i),o);
const open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u,...r){return open.call(this,m,fix(u),...r)};
window.WebSocket=new Proxy(window.WebSocket,{construct:(T,[u,p])=>p===undefined?new T(fix(u)):new T(fix(u),p)});
if(location.pathname.startsWith(P))history.replaceState(history.state,'',(location.pathname.slice(P.length)||'/')+location.search+location.hash);
})()</script>`;

const headers = h => ({ ...h, host: `127.0.0.1:${TARGET}`,
  ...(h.origin && { origin: `http://127.0.0.1:${TARGET}` }), 'accept-encoding': 'identity' });

const server = http.createServer((req, res) => {
  if (!allowed(req)) { res.writeHead(403); return res.end('Host or Origin not allowed, see proxy.log'); }
  const up = http.request({ host: '127.0.0.1', port: TARGET, path: req.url, method: req.method, headers: headers(req.headers) }, r => {
    if (!String(r.headers['content-type']).startsWith('text/html')) { res.writeHead(r.statusCode, r.headers); return r.pipe(res); }
    const chunks = [];
    r.on('data', c => chunks.push(c)).on('end', () => {
      const body = Buffer.from(Buffer.concat(chunks).toString()
        .replace(/(href|src)="\/(?!\/)/g, `$1="${PREFIX}/`).replace('<head>', () => '<head>' + shim));
      const h = { ...r.headers, 'content-length': body.length };
      delete h['transfer-encoding'];
      res.writeHead(r.statusCode, h); res.end(body);
    });
  });
  up.on('error', e => { res.writeHead(502); res.end(`agy is not reachable: ${e.message}`); });
  req.pipe(up);
});

server.on('upgrade', (req, sock, head) => {
  if (!allowed(req)) { sock.on('error', () => {}); return sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); }
  const up = net.connect(TARGET, '127.0.0.1', () => {
    const h = headers(req.headers); delete h['accept-encoding'];
    up.write(`${req.method} ${req.url} HTTP/1.1\r\n` + Object.entries(h).map(([k, v]) => `${k}: ${v}\r\n`).join('') + '\r\n');
    up.write(head); sock.pipe(up).pipe(sock);
  });
  up.on('error', () => sock.destroy()); sock.on('error', () => up.destroy());
});
server.listen(LISTEN, '127.0.0.1', () => console.log(`proxy on 127.0.0.1:${LISTEN} -> agy ${TARGET}`));
