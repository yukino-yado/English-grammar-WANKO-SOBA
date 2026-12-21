// Node.js 20+。同一サーバーを使う端末間で、校舎フォルダの実ファイルを共有する。
import {createHash} from "node:crypto";
import {brotliCompressSync,gzipSync,constants} from "node:zlib";
import {stat,mkdir,readdir} from "node:fs/promises";
import {networkInterfaces} from "node:os";
import {createServer} from "node:http";
import {readFile,writeFile,rename} from "node:fs/promises";
import {resolve,extname} from "node:path";
import {fileURLToPath} from "node:url";
import "../campuses/index.js";
const root=fileURLToPath(new URL("../",import.meta.url));
const roster=globalThis.WANKO_SCHOOLS;
const paths=new Map(Object.keys(roster).map(id=>[id,resolve(root,"campuses",id,"questions.json")]));
paths.set("",resolve(root,"campuses/common.json"));
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css",".png":"image/png",".ico":"image/x-icon",".webmanifest":"application/manifest+json",".json":"application/json"};
const queues=new Map();
async function stored(id){
  const p=JSON.parse(await readFile(paths.get(id),"utf8"));
  if((p.campus||"")!==id||!Array.isArray(p.questions))throw Error("保存先不一致");
  return {version:3,menuOverrides:{},updatedAt:null,editedQuestions:[],...p,...(id?{campusName:roster[id]}:{})};
}
// 原本のURLは発行しない。フォルダ名は名簿のキー、ファイル名は内容のハッシュだけを使う。
const maxSource=32*1024*1024;
let sourceBusy=0;
async function source(req,url,json){
 const id=url.searchParams.get("campus");
 if(!id||!paths.has(id)||url.searchParams.getAll("campus").length!==1)return json(400,{ok:false});
 if(req.method!=="POST")return json(405,{ok:false});
 if(req.headers["x-wanko-campus"]!==encodeURIComponent(id)||req.headers["sec-fetch-site"]==="cross-site"||
    req.headers["content-type"]!=="application/octet-stream")return json(403,{ok:false});
 if(+req.headers["content-length"]>maxSource||sourceBusy>=3)return json(413,{ok:false});
 sourceBusy++;
 try{
   let size=0;const chunks=[];
   for await(const c of req){size+=c.length;if(size>maxSource)return json(413,{ok:false});chunks.push(c);}
   if(!size)return json(400,{ok:false});
   const bytes=Buffer.concat(chunks),hash=createHash("sha256").update(bytes).digest("hex");
   const dest=resolve(root,"campuses",id,"prints");
   const task=(queues.get(id)||Promise.resolve()).catch(()=>{}).then(async()=>{
     await mkdir(dest,{recursive:true,mode:0o700});
     const file=resolve(dest,hash+".source"),names=await readdir(dest);
     if(names.includes(hash+".source"))return json(200,{ok:true,hash,duplicate:true});
     if(names.length>=1000)return json(413,{ok:false});
     let total=size;
     for(const name of names)total+=(await stat(resolve(dest,name))).size;
     if(total>512*1024*1024)return json(413,{ok:false});
     await writeFile(file+".part",bytes,{mode:0o600});
     await rename(file+".part",file);
     return json(201,{ok:true,hash});
   });
   queues.set(id,task);await task;
 }finally{sourceBusy--;}
}

async function api(req,url,json){
  const id=url.searchParams.get("campus")||"";
  if(!paths.has(id)||url.searchParams.getAll("campus").length>1||(url.searchParams.has("campus")&&!id))return json(400,{ok:false});
  if(req.method==="GET")return json(200,{...await stored(id),_api:{campus:id,apiVersion:"v3.26",storage:"folder"}});
  if(req.method!=="POST")return json(405,{ok:false});
  if(!req.headers["content-type"]?.includes("application/json")||req.headers["sec-fetch-site"]==="cross-site")return json(403,{ok:false});
  const buf=[];let bytes=0;
  for await(const chunk of req){bytes+=chunk.length;if(bytes>4e6)return json(413,{ok:false});buf.push(chunk);}
  let payload;
  try{payload=JSON.parse(Buffer.concat(buf).toString("utf8"));}catch{return json(400,{ok:false});}
  const p=payload?.package;
  if((payload?.campus||"")!==id||(p?.campus||"")!==id||!Array.isArray(p?.questions)||!Array.isArray(p.editedQuestions)||
     (id&&(p.editedQuestions.length||Object.keys(p.menuOverrides||{}).length))||
     !p.questions.every(q=>q&&typeof q.jp==="string"&&typeof q.unit==="string"&&typeof q.fullSentence==="string"&&typeof q.blankSentence==="string"&&typeof q.blankAnswer==="string"))return json(400,{ok:false});
  const task=(queues.get(id)||Promise.resolve()).catch(()=>{}).then(async()=>{
    const old=await stored(id);
    if(old.updatedAt!==payload.expectedUpdatedAt)return json(409,{ok:false});
    const data={version:3,...(id?{campus:id,campusName:roster[id]}:{}),questions:p.questions,editedQuestions:p.editedQuestions,menuOverrides:p.menuOverrides||{},updatedAt:new Date(Math.max(Date.now(),(Date.parse(old.updatedAt)||0)+1)).toISOString()};
    const path=paths.get(id);
    await writeFile(path+".tmp",JSON.stringify(data,null,2)+"\n");
    await rename(path+".tmp",path);
    json(200,{ok:true,package:data});
  });
  queues.set(id,task);await task;
}
// HTML と校舎一覧は毎回確認。内容のハッシュ付きファイルは変更時にURLが変わる。
const assets=new Map();
async function serveAsset(req,res,url,name,send){
  const path=resolve(root,name),meta=await stat(path);
  const key=meta.mtimeMs+"-"+meta.size;
  let file=assets.get(name);
  if(!file||file.key!==key){
    const data=await readFile(path);
    file={key,data,hash:createHash("sha256").update(data).digest("hex").slice(0,12)};
    assets.set(name,file);
  }
  const ext=extname(name),compress=/^\.(?:css|html|js|webmanifest)$/.test(ext);
  const versioned=url.searchParams.get("v")===file.hash&&ext!==".html"&&name!=="campuses/index.js";
  res.setHeader("Cache-Control",versioned?"public, max-age=31536000, immutable":"no-cache");
  const ok=(req.headers["accept-encoding"]||"").split(",").map(e=>e.trim().split(";")).filter(([,q])=>!q||+q.trim().slice(2)>0).map(([k])=>k);
  const enc=compress&&file.data.length>450&&(ok.includes("br")?"br":ok.includes("gzip")?"gzip":"");
  const tag='"'+file.hash+"-"+(enc||"raw")+'"';
  res.setHeader("ETag",tag);
  if(compress)res.setHeader("Vary","Accept-Encoding");
  if(req.headers["if-none-match"]===tag){res.writeHead(304);res.end();return;}
  if(enc){
    res.setHeader("Content-Encoding",enc);
    file[enc]||=enc==="br"?brotliCompressSync(file.data,{params:{[constants.BROTLI_PARAM_QUALITY]:4}}):gzipSync(file.data,{level:5});
  }
  const payload=enc?file[enc]:file.data;
  res.setHeader("Content-Length",payload.length);
  send(200,payload,mime[ext]);
}
const server=createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  const send=(status,data,type="application/json; charset=utf-8")=>{res.writeHead(status,{"Content-Type":type,"X-Content-Type-Options":"nosniff"});res.end(data);};
  const json=(status,obj)=>send(status,JSON.stringify(obj));
  try{
    const url=new URL(req.url,"http://localhost");
    if(url.pathname==="/api/print-source")return await source(req,url,json);
    if(url.pathname==="/api/teacher-package")return await api(req,url,json);
    const name=url.pathname==="/"?"index.html":url.pathname.slice(1);
    if(!/^(?:[a-zA-Z0-9_-]+\.(?:html|js|css|ico|png|webmanifest)|icons\/[\w-]+\.png|campuses\/index\.js|readers\/(?:zip|sheets|pdf|cmaps|ocr|tiff|heif)\.js)$/.test(name)||req.method!=="GET")return json(404,{ok:false});
    await serveAsset(req,res,url,name,send);
  }catch(e){json(500,{ok:false,message:"ファイルの内容か接続を確認してください。"});}
});
const host=process.env.WANKO_HOST||(process.argv.includes("--lan")?"0.0.0.0":"127.0.0.1");
server.listen(Number(process.env.PORT||8080),host,()=>{
  const base=ip=>"http://"+ip+":"+server.address().port+"/";
  if(host!=="0.0.0.0"){console.log(base(host));return;}
  console.log("同一ネットワーク用です。編集ページを知る人はどの校舎も編集できます。終了は Ctrl+C。");
  const ips=Object.values(networkInterfaces()).flat().filter(i=>i&&!i.internal&&i.family==="IPv4");
  if(!ips.length)console.log("LANのアドレスがありません。接続を確認してください。");
  for(const ip of ips){
    console.log("教師用   "+base(ip.address)+"teacher.html");
    console.log("生徒用   "+base(ip.address)+"index.html");
  }
});

