// node tools/refresh-assets.mjs を配布前に実行すると、変更したファイルだけURLが切り替わる。
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const versions=new Map();
function update(file){
  const source=readFileSync(file,'utf8');
  const next=source.replace(/"([\w/.-]+\.(?:js|css|png|ico|webmanifest))\?v=[a-f0-9]{12}"/g,(_,name)=>{
    if(name==="campuses/index.js")return '"'+name+'"';
    const id=createHash("sha256").update(readFileSync(name)).digest("hex").slice(0,12);
    versions.set(name,id);
    return '"'+name+'?v='+id+'"';
  });
  if(source!==next)writeFileSync(file,next);
}
update("script.js");
for(const f of readdirSync(".").filter(n=>n.endsWith(".html")))update(f);
const settings=JSON.parse(readFileSync("vercel.json","utf8"));
const other=(settings.headers||[]).filter(r=>!versions.has(r.source.slice(1))||!r.has?.some(h=>h.type==="query"&&h.key==="v"));
settings.headers=other.concat([...versions.keys()].sort().map(file=>({
  source:"/"+file,
  has:[{type:"query",key:"v",value:versions.get(file)}],
  headers:[{key:"Cache-Control",value:"public, max-age=31536000, immutable"}]
})));
writeFileSync("vercel.json",JSON.stringify(settings,null,2)+"\n");

