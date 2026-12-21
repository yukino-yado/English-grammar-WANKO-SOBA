"use strict";
// 選ばれたファイルを端末の中で読み取る。本文の外部送信、マクロ・埋め込みリンクの実行はしない。
globalThis.PrintReaders=(()=>{
 const loaded=new Map(), maxChars=250000, maxPages=50;
 const timeout=(p,t,detail)=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error(detail)),t);
   Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});
 });
 function load(module){
   if(!loaded.has(module)){
     const url="readers/"+module+".js";
     const task=new Promise((ok,no)=>{
       const el=document.createElement("script");el.src=url;
       el.onload=()=>ok();el.onerror=()=>{loaded.delete(module);no(Error("読み取り部品を開けません。フォルダごと展開してください。"));};
       document.head.append(el);
     });
     loaded.set(module,task);
   }
   return loaded.get(module);
 }
 const tag=(bytes,i,n)=>String.fromCharCode(...bytes.slice(i,i+n));
 const ext=n=>(n.split(".").pop()||"").toLowerCase();
 const plain=b=>{
   let name=b[0]===255&&b[1]===254?"utf-16le":b[0]===254&&b[1]===255?"utf-16be":"utf-8";
   try{return new TextDecoder(name,{fatal:true}).decode(b);}
   catch{return new TextDecoder("shift_jis").decode(b);}
 };
 function safeText(s){
   if(!s||!s.trim())throw Error("文字が見つかりません。本文を貼り付けてください。");
   if(s.length>maxChars)throw Error("25万文字を超えます。問題が載っている部分に分けてください。");
   return s.replace(/\u0000/g,"").replace(/\r\n?/g,"\n").trim();
 }
 const decoder=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,k)=>{
   const m={lt:"<",gt:">",quot:'"',amp:"&",apos:"'",nbsp:" "};
   if(k[0]!=="#")return m[k.toLowerCase()]||" ";
   const n=Number(k.slice(1).replace(/^x/i,"0x"));
   return n>=0&&n<1114112?String.fromCodePoint(n):" ";
 });
 function markup(s){
   return decoder(s.replace(/<!--[\s\S]*?-->/g," ").replace(/<(script|style|head|noscript|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,"\n")
     .replace(/<(?:\w+:)?(?:tab|br|cr|line-break)\b[^>]*>/gi,m=>/tab/i.test(m)?"\t":"\n")
     .replace(/<\/(?:\w+:)?p>\s*<\/(?:\w+:)?tc>/gi,"\t")
     .replace(/<\/(?:\w+:)?(?:td|th|tc)>/gi,"\t")
     .replace(/<\/(?:\w+:)?(?:p|h[1-6]?|li|div|tr|sect|paragraph|line|row|page)>/gi,"\n")
     .replace(/<[^>]*>/g,"")).replace(/ *\n[ \n]*/g,"\n").replace(/[\t ]+$/gm,"");
 }
 function rtf(s){
   let skip=1;
   return s.replace(/\{\\(?:fonttbl|colortbl|stylesheet|pict|object)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/gi,"")
   .replace(/\\uc(\d+)\s?|\\u(-?\d+)(?:\?|\\'[0-9a-f]{2})?|(?:\\'[0-9a-f]{2})+|\\(par|line|tab)\b\s?|\\[a-z]+\d* ?|[{}]/gi,(m,count,num,code)=>{
     if(count){skip=+count;return "";}
     if(num)return String.fromCharCode(+num&65535);
     if(code)return code==="tab"?"\t":"\n";
     if(m.startsWith("\\'"))return plain(new Uint8Array(m.match(/[\da-f]{2}/gi).map(n=>parseInt(n,16))));
     return "";
   });
 }
 let engine=null,url=null;
 async function stop(){
   const active=engine;engine=null;
   if(active)try{await active.terminate();}catch{}
   if(url){URL.revokeObjectURL(url);url=null;}
 }
 async function recognize(canvas,job){
   job.ocr=true;
   job.say("日本語・英語を読み取っています。");
   if(!engine){
     await load("ocr");
     const assets=globalThis.WankoOcrAssets;
     url=URL.createObjectURL(new Blob([assets.worker],{type:"text/javascript"}));
     const langs=Object.entries(assets.langs).map(([code,b64])=>({code,data:Uint8Array.from(atob(b64),c=>c.charCodeAt(0))}));
     engine=await timeout(Tesseract.createWorker(langs,1,{workerPath:url,workerBlobURL:false,cacheMethod:"none",gzip:true,errorHandler:()=>{}}),90000,"文字認識を開始できませんでした。");
     await engine.setParameters({tessedit_pageseg_mode:"6",preserve_interword_spaces:"1",user_defined_dpi:"240"});
   }
   const res=await timeout(engine.recognize(canvas),120000,"文字認識が時間切れになりました。ページを分けてください。");
   return res.data.text.replace(/([ぁ-んァ-ヶ一-龥]) +(?=[ぁ-んァ-ヶ一-龥。！？])/g,"$1").replace(/ +/g," ").trim();
 }
 function surface(w,h){
   if(!Number.isFinite(w*h)||w<1||h<1||w*h>30000000)throw Error("画像サイズが大きすぎます。1ページずつ読み込んでください。");
   const c=document.createElement("canvas");c.width=Math.ceil(w);c.height=Math.ceil(h);return c;
 }
 async function asImage(source,job){
   const s=Math.min(2,2350/Math.max(source.width,source.height));
   const canvas=surface(source.width*s,source.height*s);
   const c=canvas.getContext("2d");c.fillStyle="white";c.fillRect(0,0,canvas.width,canvas.height);
   c.drawImage(source,0,0,canvas.width,canvas.height);
   try{return await recognize(canvas,job);}finally{canvas.width=1;source.close?.();}
 }
 async function imageRead(bytes,kind,job){
   if(kind==="tif"||kind==="tiff"){
     await load("tiff");const pages=WankoTIFF.decode(bytes.buffer);
     if(pages.length>maxPages)throw Error("50ページ以内に分けてください。");
     const text=[];
     for(const x of pages){
       if(!x.t256||!x.t257)continue;
       const c=surface(x.t256[0],x.t257[0]);WankoTIFF.decodeImage(bytes.buffer,x);
       c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(WankoTIFF.toRGBA8(x)),c.width,c.height),0,0);
       text.push(await asImage(c,job));
     }
     return text.join("\n\n");
   }
   let bitmap;
   try{bitmap=await createImageBitmap(new Blob([bytes]));}
   catch{
     if(["heic","heif","hif"].includes(kind)){
       await load("heif");await libheif.ready;
       const dec=new libheif.HeifDecoder(),imgs=dec.decode(bytes);
       try{
         const img=imgs[0],c=surface(img.get_width(),img.get_height()),ctx=c.getContext("2d");
         const raw=await new Promise((yes,no)=>img.display(ctx.createImageData(c.width,c.height),d=>d?yes(d):no(Error("HEIFを復号できません。"))));
         ctx.putImageData(raw,0,0);bitmap=c;
       }finally{imgs.forEach(img=>img.free());dec.decoder?.delete();}
     }else throw Error("この画像を開けません。PNGやJPEGにしてお試しください。");
   }
   return asImage(bitmap,job);
 }
 async function pdf(bytes,job,force=false){
   await load("pdf");
   const api=WankoPDF.default;
   class CMapReaderFactory {
     async fetch({name}){
       await load("cmaps");
       if(!Object.hasOwn(WankoMaps,name))throw Error("文字表を取得できません。");
       return {cMapData:Uint8Array.from(atob(WankoMaps[name]),c=>c.charCodeAt(0)),isCompressed:true};
     }
   }
   const task=api.getDocument({data:bytes.slice(),CMapReaderFactory,useWorkerFetch:false,isEvalSupported:false,disableAutoFetch:true,disableStream:true,disableFontFace:true,useSystemFonts:true,enableXfa:false,maxImageSize:24000000});
   let doc;
   try{
    doc=await task.promise;
    if(doc.numPages>maxPages)throw Error("PDFは50ページずつに分けてください。");
    const result=[];
    for(let n=1;n<=doc.numPages;n++){
     job.say("PDF　"+n+" / "+doc.numPages+" ページ");
     const p=await doc.getPage(n);
     try{
      const items=force?[]:(await p.getTextContent()).items.filter(i=>i.str?.trim());
      const lines=[];
      for(const i of items.sort((a,b)=>b.transform[5]-a.transform[5])){
        const y=i.transform[5];let line=lines[lines.length-1];
        if(!line||Math.abs(y-line.y)>Math.max(2.5,Math.min(6,i.height*.37))){line={y,items:[]};lines.push(line);}
        line.items.push(i);
      }
      let text=lines.map(line=>{
        let end=-Infinity,out="";
        for(const i of line.items.sort((a,b)=>a.transform[4]-b.transform[4])){
          const gap=i.transform[4]-end;
          if(out&&gap>1.2)out+=" ";
          out+=i.str;end=i.transform[4]+i.width;
        }
        return out;
      }).join("\n");
      const letters=text.match(/[ぁ-ん一-龥A-Za-z]/g)?.length||0;
      if(force||letters<5||text.includes("\uFFFD")||!/[A-Za-z]{2}/.test(text)){
       const raw=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(3,2300/Math.max(raw.width,raw.height))});
       const c=surface(v.width,v.height);
       await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
       const ocr=await recognize(c,job);if(ocr)text=ocr;c.width=1;
      }
      result.push(text);
     }finally{p.cleanup();}
    }
    return result.join("\n\n");
   }catch(e){
    if(e?.name==="PasswordException")throw Error("パスワードを解除したPDFを選んでください。");
    throw e;
   }finally{await task.destroy().catch(()=>{});}
 }
 const bookKinds=new Set("xlsx xls xlsm xlsb xlt xltm xltx ods fods dif sylk slk dbf numbers".split(" "));
 async function spreadsheet(b,job){
   await load('sheets');
   const book=XLSX.read(b,{type:"array",sheetRows:2001,cellHTML:false,cellFormula:false,bookVBA:false,bookFiles:false});
   const texts=[];
   for(const name of book.SheetNames){
     const sheet=book.Sheets[name];
     if(!sheet?.["!ref"])continue;
     const bounds=XLSX.utils.decode_range(sheet["!fullref"]||sheet["!ref"]);
     if(bounds.e.r>1999||bounds.e.c>79)throw Error("表を2,000行・80列以内に分けてください。");
     const values=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:"",blankrows:false});
     texts.push(values.map(r=>r.map(x=>String(x).replace(/[\r\n\t]/g," ")).join("\t")).join("\n"));
   }
   return texts.join("\n\n");
 }
 function unZip(b){
   let count=0,sum=0;
   const map=fflate.unzipSync(b,{filter:entry=>{
     sum+=entry.originalSize;
     if(++count>1200||sum>64000000||entry.originalSize>28000000)throw Error("圧縮ファイルの展開量が大きすぎます。分けてください。");
     return !/(?:^|\/)\.\.(?:\/|$)|^\/|\\|^__MACOSX|(?:^|\/)\.|(?:^|\/)__proto__(?:\/|$)/.test(entry.name)&&!entry.name.endsWith("/");
   }});
   return map;
 }
 async function archive(b,kind,job,depth){
   await load("zip");
   const files=unZip(b);
   const names=Object.keys(files).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
   if(files["xl/workbook.xml"]||files["xl/workbook.bin"]||kind==="ods"||kind==="numbers")return spreadsheet(b,job);
   let relevant=names.filter(n=>/^(word\/document\.xml|ppt\/slides\/slide\d+\.xml|content\.xml|index\.(apxl|xml)|.+\.x?html?)$/i.test(n));
   const text=[];
   if(relevant.length&&(kind!=="zip"||relevant.some(n=>/^(word|ppt)\//.test(n)))){
     for(const n of relevant)text.push(markup(plain(files[n])));
     if(!/[a-z]{2,}/i.test(text.join(" "))){
       const pics=names.filter(n=>/^(?:word\/media|ppt\/media|Pictures)\/[^/]+\.(?:jpg|jpeg|bmp|png)$/i.test(n));
       for(const pic of pics.slice(0,15))text.push(await imageRead(files[pic],ext(pic),job));
       if(pics.length>15)job.notes.push("埋め込み画像は先頭15枚を読み取りました。");
     }
     return text.join("\n\n");
   }
   if(depth)throw Error("入れ子の圧縮ファイルは展開してから追加してください。");
   const previews=names.filter(n=>/^QuickLook\/Preview\.pdf|^preview\.jpg$/i.test(n));
   const targets=previews.length?previews:names;
   if(previews.length){job.notes.push("プレビューだけを読み取りました。全ページが必要ならPDFをご利用ください。");job.review=true;}
   if(targets.length>40)throw Error("ZIP内の教材は40ファイル以内に分けてください。");
   for(const n of targets){
     try{text.push(await detect(files[n],n,job,depth+1));}
     catch{job.notes.push(n+" は個別に本文をご確認ください。");job.review=true;}
   }
   return text.join("\n\f\n");
 }
 function legacyOffice(data,kind,job){
   const pack=XLSX.CFB.read(data,{type:"array"}),texts=[];
   const file=pack.FileIndex.find(f=>/^(WordDocument|PowerPoint Document)$/i.test(f.name));
   if(!file?.content)throw Error("旧形式の本文を開けません。PDFへの変換をお試しください。");
   const bytes=new Uint8Array(file.content);
   if(file.name==="WordDocument"){
     const v=new DataView(bytes.buffer),a=v.getUint32(24,true),e=v.getUint32(28,true);
     const body=bytes.slice(a<bytes.length?a:0,e>a?e:bytes.length);
     const wide=new TextDecoder("utf-16le").decode(body);
     texts.push((/[a-z]{2,}/i.test(wide)?wide:plain(body)).replace(/[\x00-\x08]/g," ").replace(/[\r\v]/g,"\n"));
   }else{
     const v=new DataView(bytes.buffer);
     for(let i=0;i+8<=bytes.length;){
       const id=v.getUint16(i+2,true),n=v.getUint32(i+4,true);
       if(n+i+8>bytes.length)break;
       if([4000,4008,4026].includes(id)){
         const part=bytes.slice(i+8,i+8+n);
         texts.push(id===4008?plain(part):new TextDecoder("utf-16le").decode(part));
       }
       i+=(v.getUint16(i,true)&15)===15?8:8+n;
     }
   }
   job.review=true;job.notes.push("旧形式からの読み取りです。内容を確認してください。");
   return texts.join("\n");
 }
 async function detect(b,name,job,depth=0){
   const k=ext(name),sig=tag(b,0,Math.min(16,b.length)),brand=tag(b,8,4);
   if(sig.includes("%PDF-")){job.format="PDF";return pdf(b,job,job.force);}
   if(/^PK[\x03\x05\x07]/.test(sig))return archive(b,k,job,depth);
   if(sig.startsWith("\xd0\xcf\x11\xe0")){
     if(["xls","xlt"].includes(k))return spreadsheet(b,job);
     await load('sheets');
     const c=XLSX.CFB.read(b,{type:"array"});
     if(c.FileIndex.some(f=>/^(Workbook|Book)$/.test(f.name)))return spreadsheet(b,job);
     return legacyOffice(b,k,job);
   }
   const im=sig.startsWith("\xff\xd8")?"jpg":sig.startsWith("\x89PNG")?"png":sig.startsWith("GIF8")?"gif":sig.startsWith("II*\0")||sig.startsWith("MM\0*")?"tiff":/^heic|mif1|heix|hevc/.test(brand)?"heic":k;
   if(/^(jpe?g|jfif|png|bmp|gif|webp|tiff?|avif|ico|heic|heif|hif|apng)$/i.test(im)||/^(BM|RIFF....WEBP)/.test(sig)){
     if(im==="gif")job.notes.push("GIFは先頭の画像を読み取りました。");
     return imageRead(b,im,job);
   }
   if(bookKinds.has(k))return spreadsheet(b,job);
   if(!sig.startsWith("\xff\xfe")&&!sig.startsWith("\xfe\xff")&&b.slice(0,1500).includes(0))throw Error("自動で読めないバイナリ形式です。本文を貼り付けるか、PDFや画像にして追加してください。");
   if(b.length>1500000)throw Error("本文を分割して追加してください。");
   const txt=plain(b);
   if(/^\s*{\\rtf/.test(txt))return rtf(txt);
   if(/^\s*<(?:!doctype|html|div|table|\?xml|svg)/i.test(txt)||/^(html?|xhtml|svg|xml|f?odt|fodp)$/.test(k))return markup(txt);
   if((txt.match(/[\u0000-\u0008\u000e-\u001f\ufffd]/g)||[]).length>Math.max(1,txt.length*.01))throw Error("文字を正しく復元できません。文字を貼り付けてください。");
   return txt;
 }
 async function read(file,say=()=>{},force=false){
   const job={say,notes:[],ocr:false,format:ext(file.name).toUpperCase(),force};
   const b=new Uint8Array(await file.arrayBuffer());
   try{
    const text=safeText(await detect(b,file.name,job));
    return {text,notes:job.notes,format:job.format,ocr:job.ocr,review:!!job.review||job.ocr||!!job.notes.length};
   }finally{await stop();}
 }
 return {read,stop};
})();

