import os, sys, json, subprocess, urllib.request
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
 def do_GET(self):
  # local stand-in for /api/spots: the real Whop stock, read with the Keychain key (never printed)
  if urlsplit(self.path).path=='/api/spots':
   try:
    k=subprocess.run(['security','find-generic-password','-s','whop-api-key-wyatt','-w'],capture_output=True,text=True).stdout.strip()
    d=json.load(urllib.request.urlopen(urllib.request.Request('https://api.whop.com/api/v1/plans/plan_PNlGI8SbMx54v',headers={'Authorization':'Bearer '+k,'User-Agent':'preview'}),timeout=8))
    out={'left':None if d.get('unlimited_stock') else max(0,int(d.get('stock') or 0))}
   except Exception: out={'error':'whop'}
   b=json.dumps(out).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b);return
  return super().do_GET()
 def do_POST(self):
  # local stand-in for /api/lead so the retest form can be tried without Resend
  n=int(self.headers.get('Content-Length') or 0);body=self.rfile.read(n)
  if urlsplit(self.path).path=='/api/t':
   sys.stderr.write('EVENT '+body.decode(errors='replace')[:300]+'\n');self.send_response(204);self.end_headers();return
  ok=urlsplit(self.path).path=='/api/lead'
  self.send_response(200 if ok else 404);self.send_header('Content-Type','application/json');self.end_headers()
  self.wfile.write(b'{"ok":true,"preview":true}' if ok else b'{}')
os.chdir(root/'public')
ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('PORT','4348'))),Preview).serve_forever()
