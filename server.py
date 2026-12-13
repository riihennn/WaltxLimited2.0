"""Local static HTTP server for the mirrored TRIONN Next.js site."""

import http.server
import os
import socketserver
import sys
import urllib.parse
import webbrowser

_positional = [a for a in sys.argv[1:] if not a.startswith("-")]
PORT = int(_positional[0]) if _positional else 8080
ROOT = os.path.dirname(os.path.abspath(__file__))


class CleanUrlHandler(http.server.SimpleHTTPRequestHandler):
    """Serve static assets and map extensionless Next.js routes to .html files."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def translate_path(self, path):
        parsed = urllib.parse.urlsplit(path)
        clean_path = parsed.path

        # Map extensionless paths like /about or /work/dfz to .html files.
        fs_path = super().translate_path(clean_path)
        if os.path.isdir(fs_path):
            index_file = os.path.join(fs_path, "index.html")
            if os.path.isfile(index_file):
                return index_file
            html_sibling = fs_path.rstrip(os.sep) + ".html"
            if os.path.isfile(html_sibling):
                return html_sibling
        elif not os.path.exists(fs_path) and not os.path.splitext(fs_path)[1]:
            html_candidate = fs_path + ".html"
            if os.path.isfile(html_candidate):
                return html_candidate
        return fs_path

    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        query = urllib.parse.parse_qs(parsed.query)

        # Next.js client navigation sends ?_rsc=...; returning 404 forces full-page load of .html.
        if "_rsc" in query:
            self.send_error(404, "Static mirror: use full page navigation")
            return

        # Redirect /index.html -> / so Next.js root route hydration matches pathname "/".
        if parsed.path == "/index.html":
            self.send_response(302)
            self.send_header("Location", "/")
            self.end_headers()
            return

        # Redirect *.html -> extensionless route so Next.js hydration matches expected path.
        if parsed.path.endswith(".html") and parsed.path != "/404.html":
            target = parsed.path[:-5]
            fs_target = super().translate_path(parsed.path)
            if os.path.isfile(fs_target):
                self.send_response(302)
                self.send_header("Location", target or "/")
                self.end_headers()
                return

        fs_path = self.translate_path(self.path)
        if not os.path.exists(fs_path) or os.path.isdir(fs_path):
            not_found = os.path.join(ROOT, "404.html")
            if os.path.isfile(not_found):
                self.send_response(404)
                self.send_header("Content-type", "text/html; charset=utf-8")
                with open(not_found, "rb") as f:
                    data = f.read()
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return

        super().do_GET()


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


if __name__ == "__main__":
    os.chdir(ROOT)
    with ReusableTCPServer(("127.0.0.1", PORT), CleanUrlHandler) as httpd:
        url = f"http://127.0.0.1:{PORT}/"
        print(f"Serving TRIONN mirror at {url} (Ctrl+C to stop)")
        if "--no-browser" not in sys.argv:
            webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
