import http.server, os, sys, json
root, port, log = sys.argv[1], int(sys.argv[2]), sys.argv[3]
os.chdir(root)
SPY = b"""<script>(()=>{const L=[];const f=()=>{const e=document.querySelector('.entries li,.photo');L.push([Date.now(),scrollY,e?Math.round(e.getBoundingClientRect().top*10)/10:null,innerHeight]);requestAnimationFrame(f)};requestAnimationFrame(f);setInterval(()=>{if(L.length)fetch('/__log',{method:'POST',body:JSON.stringify({p:location.pathname,ua:navigator.userAgent,c:document.documentElement.className,L:L.splice(0)})})},500);addEventListener('error',e=>fetch('/__log',{method:'POST',body:JSON.stringify({err:e.message})}))})()</script></head>"""
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(s):
        d = s.rfile.read(int(s.headers['Content-Length']))
        with open(log, 'ab') as f: f.write(d + b'\n')
        s.send_response(204); s.end_headers()
    def do_GET(s):
        p = s.path.split('?')[0]
        name = 'index.html' if p == '/' else p.strip('/') + '.html'
        if os.path.exists(name):
            b = open(name, 'rb').read().replace(b'</head>', SPY, 1)
            s.send_response(200); s.send_header('Content-Type', 'text/html; charset=utf-8'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
        else: super().do_GET()
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(s, *a): pass
http.server.ThreadingHTTPServer(('', port), H).serve_forever()
