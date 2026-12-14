"""Servidor local para gerar as prévias das animações: serve o repositório e grava PNGs enviados pela página.

    python ferramentas/servir_previas.py [porta]      # padrão 8752
    abra http://localhost:8752/ferramentas/previa_acoes.html  -> grava previas/acoes/<Clipe>.png
"""
import http.server, pathlib, sys, urllib.parse

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'previas' / 'acoes'

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(RAIZ), **k)
    def do_POST(self):
        q = urllib.parse.urlparse(self.path)
        nome = pathlib.Path(urllib.parse.parse_qs(q.query).get('nome', ['x.png'])[0]).name
        corpo = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        SAIDA.mkdir(parents=True, exist_ok=True)
        (SAIDA / nome).write_bytes(corpo)
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()

if __name__ == '__main__':
    porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8752
    http.server.ThreadingHTTPServer(('127.0.0.1', porta), H).serve_forever()
