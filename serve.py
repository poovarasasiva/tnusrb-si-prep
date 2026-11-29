#!/usr/bin/env python3
"""Cross-platform launcher for TNUSRB SI Prep (Windows, macOS, Linux). Needs only Python 3.
Serves this folder on localhost and opens the site in your default browser."""
import http.server, socketserver, os, sys, threading, webbrowser, functools

# Some Windows setups map .js/.css to wrong types; pin the ones the site needs.
http.server.SimpleHTTPRequestHandler.extensions_map.update({
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml'})

ROOT = os.path.dirname(os.path.abspath(__file__))
PREFERRED = 8765

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass          # keep the console quiet
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")   # always show the latest rebuild
        super().end_headers()

def make_server():
    handler = functools.partial(Handler, directory=ROOT)
    for port in list(range(PREFERRED, PREFERRED + 20)):
        try:
            socketserver.TCPServer.allow_reuse_address = True
            return socketserver.ThreadingTCPServer(("127.0.0.1", port), handler), port
        except OSError:
            continue
    sys.exit("Could not find a free port between %d and %d." % (PREFERRED, PREFERRED + 19))

def main():
    srv, port = make_server()
    url = "http://localhost:%d/index.html" % port
    print("TNUSRB SI Prep is running at", url)
    print("Keep this window open while you study. Press Ctrl+C or close the window to stop.")
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")

if __name__ == "__main__":
    main()
