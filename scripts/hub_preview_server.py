from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import urllib.request, urllib.error, re, os
BASE='https://pryce-backend-production.up.railway.app'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=os.getenv('DOYBI_PREVIEW_DIR', '/tmp/doybi-hub-export'),**kw)
 def proxy(self,body=None):
  try:
   request=urllib.request.Request(BASE+self.path,data=body,headers={'Content-Type':'application/json'} if body else {})
   with urllib.request.urlopen(request,timeout=25) as r: data=r.read()
   self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
  except Exception: self.send_error(502)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path in ['/drugstore/compare','/restaurants','/discount-codes','/menu','/search','/menu-items','/special-deals'] or re.fullmatch(r'/menu-items/\d+/options',path): self.proxy()
  else: super().do_GET()
 def do_POST(self):
  n=int(self.headers.get('Content-Length',0))
  if n>65536: self.send_error(413);return
  body=self.rfile.read(n)
  if self.path=='/compare-basket': self.proxy(body)
  elif self.path in ['/events','/order-feedback']:
   self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b'{}')
  else:self.send_error(404)
ThreadingHTTPServer(('127.0.0.1',8877),Handler).serve_forever()
