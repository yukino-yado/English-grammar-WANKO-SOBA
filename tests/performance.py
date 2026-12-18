# Python Playwright と Chromium が利用できる場合の任意計測。アプリのルートで python tests/performance.py 3 . を実行します。
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os,sys,json,time
root=Path.cwd()
runs=int(sys.argv[1]) if len(sys.argv)>1 else 3
servers=[]
opts=dict(offline=False,latency=80,downloadThroughput=250000,uploadThroughput=125000)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--disable-gpu"])
  bases={}
  for folder in (sys.argv[2:] or ['.']):
   s=subprocess.Popen(['node','tools/server.mjs'],cwd=root/folder,env={**os.environ,'PORT':'0'},stdout=subprocess.PIPE,text=True)
   servers.append(s)
   bases[folder]=s.stdout.readline().strip()+'index.html'
  for i in range(runs):
   for name in (list(bases) if i%2==0 else list(bases)[::-1]):
    ctx=b.new_context(viewport={'width':820,'height':1024},locale='ja-JP')
    p=ctx.new_page()
    p.set_default_timeout(90000)
    p.on('pageerror',lambda e:print('ERROR',e))
    p.add_init_script('''window.__long=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:"longtask",buffered:true});
    window.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
     window.__ready=performance.now();document.querySelector("#quickStartBtn").click();
     (function check(){if(!document.getElementById("gameScreen").classList.contains("active"))return requestAnimationFrame(check);requestAnimationFrame(()=>requestAnimationFrame(()=>window.__first=performance.now()))})()
    })));''')
    session=ctx.new_cdp_session(p)
    session.send("Network.enable")
    session.send("Network.emulateNetworkConditions",opts)
    session.send("Emulation.setCPUThrottlingRate",{"rate":4})
    for mode in ['cold','warm']:
     p.goto(bases[name],wait_until='domcontentloaded')
     p.wait_for_function('!!window.__first')
     p.wait_for_timeout(200)
     x=p.evaluate('''()=>{const rows=[...performance.getEntriesByType("navigation"),...performance.getEntriesByType("resource")];return {paint:Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime||0),ready:Math.round(__ready),first:Math.round(__first),click:Math.round(__first-__ready),bytes:rows.reduce((a,r)=>a+r.transferSize,0),long:__long,files:rows.map(r=>[r.name.split("/").pop(),r.transferSize,Math.round(r.responseEnd)]),size:state.questions.length}}''')
     assert x['size']==10,x
     session.send('HeapProfiler.collectGarbage')
     x['heap']=session.send('Runtime.getHeapUsage')['usedSize']
     print(json.dumps(dict(ver=name,run=i,mode=mode,**x)),flush=True)
    session.send("Emulation.setCPUThrottlingRate",{"rate":1});ctx.close()
  b.close()
finally:
 for s in servers:s.terminate();s.wait()
