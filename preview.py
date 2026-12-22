import os, sys
from pathlib import Path
from urllib.parse import urlsplit
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
root=Path(__file__).resolve().parent
class Preview(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  page=urlsplit(path).path.strip('/')
  if page in ('lab','academy'):return str(root/'launch'/(page+'-open.html'))
  if page=='welcome':return str(root/'public'/'welcome.html')
  return super().translate_path(path)
 def do_POST(self):
  # local stand-in for /api/lead so the retest form can be tried without Resend
  n=int(self.headers.get('Content-Length') or 0);self.rfile.read(n)
  ok=urlsplit(self.path).path=='/api/lead'
  self.send_response(200 if ok else 404);self.send_header('Content-Type','application/json');self.end_headers()
  self.wfile.write(b'{"ok":true,"preview":true}' if ok else b'{}')
os.chdir(root/'public')
ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('PORT','4348'))),Preview).serve_forever()
