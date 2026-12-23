"""Serve the site locally, with the partial downloads a video needs to jump about. Usage: serve.py [PORT] [FOLDER]"""
import functools, http.server, os, re, sys
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        f = self.translate_path(self.path); m = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if not m or not os.path.isfile(f): return super().do_GET()
        n = os.path.getsize(f); a = int(m[1]); z = min(int(m[2] or n - 1), n - 1)
        if a > z: self.send_error(416); return
        self.send_response(206); self.send_header("Content-Type", self.guess_type(f)); self.send_header("Accept-Ranges", "bytes"); self.send_header("Content-Range", f"bytes {a}-{z}/{n}"); self.send_header("Content-Length", str(z - a + 1)); self.end_headers()
        with open(f, "rb") as s:
            s.seek(a); left = z - a + 1
            while left > 0:
                b = s.read(min(65536, left)); left -= len(b)
                try: self.wfile.write(b)
                except ConnectionError: return
class S(http.server.ThreadingHTTPServer): request_queue_size = 128  # several browsers at once
if __name__ == "__main__": S(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8123), functools.partial(H, directory=sys.argv[2] if len(sys.argv) > 2 else ".")).serve_forever()
