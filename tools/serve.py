"""python tools/serve.py   Opens the app on this computer at http://localhost:8123

Like `python -m http.server`, but it can also send part of a file, so you can jump ahead in a video."""
import io, os, re, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # the usual 5 refuses some files when a page asks for many at once

    def handle_error(self, request, client_address):
        if not isinstance(sys.exception(), ConnectionError):  # the browser moved on: nothing to report
            super().handle_error(request, client_address)


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        path, want = self.translate_path(self.path), re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if not want or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        start, end = int(want[1]), min(int(want[2] or size - 1), size - 1)
        if start > end:
            self.send_error(416)
            return None
        with open(path, "rb") as f:
            f.seek(start)
            part = f.read(end - start + 1)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(len(part)))
        self.end_headers()
        return io.BytesIO(part)

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    site = Path(__file__).parent.parent / "site"
    print("Open http://localhost:8123 in your browser. Press Ctrl+C to stop.", flush=True)
    try:
        Server(("127.0.0.1", 8123), partial(Handler, directory=str(site))).serve_forever()
    except KeyboardInterrupt:
        pass
