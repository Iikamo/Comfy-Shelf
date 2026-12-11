"""Standalone server (standard library only)."""
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from .api import LOCAL_HOSTS, SECURITY_HEADERS, dispatch, is_loopback
from .store import Gallery

MAX_BODY = 10 * 1024 * 1024


def make_handler(g, allowed_hosts):
    class Handler(BaseHTTPRequestHandler):
        server_version = "ComfyShelf"

        def log_message(self, *a):
            pass

        def _run(self, method):
            u = urllib.parse.urlparse(self.path)
            q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = -1
            if n < 0:
                self.send_error(400)
                return
            if n > MAX_BODY:
                self.send_error(413)
                return
            body = self.rfile.read(n) if n else b""
            r = dispatch(g, method, u.path, q, dict(self.headers.items()), body, allowed_hosts)
            data = r.file.read_bytes() if r.file else r.body
            try:
                self.send_response(r.status)
                self.send_header("Content-Type", r.content_type)
                self.send_header("Content-Length", str(len(data)))
                for k, v in {**SECURITY_HEADERS, **r.headers}.items():
                    self.send_header(k, v)
                self.end_headers()
                self.wfile.write(data)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def do_GET(self):
            self._run("GET")

        def do_POST(self):
            self._run("POST")

    return Handler


def make_server(cfg, host="127.0.0.1", port=8190, fallback_port=False):
    """Index, start auto-indexing and bind the server (not serving yet).

    fallback_port: if the port is taken, take any free port instead of exiting (the window app
    does not need a fixed address)."""
    g = Gallery(cfg)
    g.index_all(verbose=True)
    g.start_auto_index()
    if host in ("0.0.0.0", "::", ""):
        allowed = None  # listening on the network on purpose: any Host name
    else:
        allowed = set(LOCAL_HOSTS) | {host.lower()}
    if not cfg.check_host:
        allowed = None

    class Server(ThreadingHTTPServer):
        # on Windows SO_REUSEADDR lets a second copy bind the same port silently; fail loudly instead
        allow_reuse_address = sys.platform != "win32"

    try:
        srv = Server((host, port), make_handler(g, allowed))
    except OSError as e:
        if not fallback_port:
            raise SystemExit(f"[comfy-shelf] cannot listen on {host}:{port} ({e}). Is it already running? Try --port.")
        print(f"[comfy-shelf] port {port} is in use, taking a free one")
        srv = Server((host, 0), make_handler(g, allowed))
    if not is_loopback(host):
        print(f"[comfy-shelf] WARNING: listening on {host or 'all interfaces'}. There is no login: anyone who can "
              "reach this port can view, re-generate and delete your images.")
    return srv


def server_url(srv, host):
    shown = "127.0.0.1" if host in ("0.0.0.0", "::", "") else host
    return f"http://{shown}:{srv.server_address[1]}/"


def serve(cfg, host="127.0.0.1", port=8190):
    srv = make_server(cfg, host, port)
    print(f"[comfy-shelf] {server_url(srv, host)}  (Ctrl+C to stop)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
