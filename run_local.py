#!/usr/bin/env python3
"""Stdlib-only game host. Optional inference is delegated to a LOCAL llama.cpp runtime."""
import argparse, json, os, pathlib, subprocess, sys, urllib.request, urllib.error, webbrowser, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
ROOT=pathlib.Path(__file__).resolve().parent
MAX_BODY=32000
class Model:
    def __init__(self, port):
        self.url=f'http://127.0.0.1:{port}/v1'
        # Disable proxies; the only model destination is loopback.
        self.opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    def call(self,path,data=None):
        req=urllib.request.Request(self.url+path, data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
        with self.opener.open(req,timeout=120 if data else 4) as response:
            return json.loads(response.read(1000000))
    def probe(self):
        rows=self.call('/models').get('data',[])
        if not rows: raise ValueError('Local model server returned no model')
        return rows[0]['id']
    def story(self,s):
        model=self.probe()
        system=(ROOT/'story.txt').read_text(encoding='utf-8') + '\nYou are the interactive fiction engine. Speak as Jero, or Mya when appropriate. Be concise, cryptic, and responsive to the player, including arbitrary custom actions. Continue the conversation rather than narrating a predetermined scene. The game state below is authoritative; do not claim purchased items, payments, or completed gates unless state confirms them. Never request real money. Return a JSON object with dialogue (string) and choices (three distinct strings representing plausible next actions). No markdown. /no_think'
        state=json.dumps(s['state'],ensure_ascii=False)
        history=[{'role':x['role'],'content':x['content'][:1500]} for x in s.get('history',[])[-24:] if isinstance(x,dict) and x.get('role') in ('user','assistant') and isinstance(x.get('content'),str)]
        body={'model':model,'messages':[{'role':'system','content':system+'\nCurrent game state: '+state},*history,{'role':'user','content':s['message']}],'temperature':.8,'max_tokens':400,'stream':False}
        raw=self.call('/chat/completions',body)['choices'][0]['message']['content'].split('</think>')[-1]
        obj=json.loads(raw[raw.find('{'):raw.rfind('}')+1])
        if not isinstance(obj.get('dialogue'),str) or not isinstance(obj.get('choices'),list):raise ValueError('Invalid story response')
        return {'dialogue':obj['dialogue'][:1800],'choices':[x[:160] for x in obj['choices'] if isinstance(x,str) and x.strip()][:3]}
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,model=None,**kw):self.model=model;super().__init__(*a,directory=str(ROOT),**kw)
    def allowed(self):
        host=self.headers.get('Host','').split(':')[0]
        origin=self.headers.get('Origin')
        return host in ('localhost','127.0.0.1') and (not origin or origin in ('http://'+self.headers.get('Host',''),))
    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'");super().end_headers()
    def reply(self,data,code=200):
        payload=json.dumps(data,ensure_ascii=False).encode();self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)
    def do_GET(self):
        if not self.allowed():return self.reply({'error':'Loopback only'},403)
        if self.path=='/api/model-disabled':
            try:return self.reply({'model':self.model.probe()})
            except Exception:return self.reply({'error':'No local llama.cpp model detected. Launch with a local GGUF or start llama-server on the configured port.'},503)
        if self.path in ('/','/index.html','/identity.js','/engine.js','/app.js') or (self.path.startswith('/assets/') and self.path.endswith('.webp') and '/' not in self.path[len('/assets/'):]):return super().do_GET()
        return self.send_error(404)
    def do_POST(self):
        if not self.allowed():return self.reply({'error':'Loopback only'},403)
        if self.path!='/api/chat':return self.reply({'error':'Unknown route'},404)
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY:return self.reply({'error':'Request too large or empty'},413)
            obj=json.loads(self.rfile.read(length))
            if not isinstance(obj,dict):raise ValueError('Expected object')
            if not isinstance(obj.get('message'),str) or not isinstance(obj.get('state'),dict) or not isinstance(obj.get('history'),list):raise ValueError('Invalid chat request')
            return self.reply(self.model.story(obj))
        except Exception:return self.reply({'error':'Local model server unreachable. Start llama-server with a Qwen 3B GGUF, or keep playing in rule mode.'},503)
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--port',type=int,default=8765);p.add_argument('--model-port',type=int,default=8081);p.add_argument('--model',type=pathlib.Path,help='Path to an existing local 3B instruct GGUF');p.add_argument('--llama-server',default='llama-server');p.add_argument('--gpu-layers',type=int,default=0);p.add_argument('--no-browser',action='store_true');a=p.parse_args();proc=None
    if not a.model:
        models=sorted((ROOT/"models").glob("*3[bB]*.gguf")) if (ROOT/"models").exists() else []
        if models:a.model=models[0]
    if a.model:
        if not a.model.is_file():p.error('GGUF model file not found')
        try:proc=subprocess.Popen([a.llama_server,'-m',str(a.model.resolve()),'--host','127.0.0.1','--port',str(a.model_port),'-c','4096','-ngl',str(a.gpu_layers)])
        except OSError as e:p.error('Cannot start local llama-server: '+str(e))
    url=f'http://127.0.0.1:{a.port}/';server=None
    try:
        server=ThreadingHTTPServer(('127.0.0.1',a.port),partial(Handler,model=Model(a.model_port)));print('Jero Terminal: The Source — '+url,flush=True)
        if not a.no_browser:threading.Timer(.5,lambda:webbrowser.open(url)).start()
        server.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        if server:server.server_close()
        if proc:proc.terminate();proc.wait(timeout=15)
if __name__=='__main__':main()
