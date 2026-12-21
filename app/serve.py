# -*- coding: utf-8 -*-
"""Tiny static server for the PWA build (correct MIME + no-cache), bound to 127.0.0.1 by default.
   Usage: python app/serve.py [port] [--lan]
   With --lan it listens on 0.0.0.0 and prints the LAN URL (open it on your phone on the same Wi-Fi)."""
import os, sys, http.server, socketserver, socket

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pwa')
if not os.path.isdir(ROOT): ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'www')
args = [a for a in sys.argv[1:] if not a.startswith('--')]
LAN = '--lan' in sys.argv
PORT = int(args[0]) if args else 8787

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map)
    extensions_map.update({
        '.webmanifest': 'application/manifest+json',
        '.js': 'application/javascript; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.png': 'image/png',
    })
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Service-Worker-Allowed', '/')
        super().end_headers()
    def log_message(self, fmt, *a):
        sys.stderr.write('[pwa] ' + fmt % a + '\n')

class S(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

if __name__ == '__main__':
    host = '0.0.0.0' if LAN else '127.0.0.1'
    with S((host, PORT), H) as httpd:
        print('serving %s at http://127.0.0.1:%d/' % (ROOT, PORT))
        if LAN:
            try:
                s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('8.8.8.8', 80)); ip = s.getsockname()[0]; s.close()
                print('LAN: http://%s:%d/   (phone on the same Wi-Fi; PWA install needs HTTPS, use APK or a HTTPS host)' % (ip, PORT))
            except Exception:
                pass
        httpd.serve_forever()
