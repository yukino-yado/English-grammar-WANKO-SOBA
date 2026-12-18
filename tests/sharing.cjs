const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=fs.readFileSync("campuses/index.js","utf8")+"\n"+fs.readFileSync("api/teacher-package.js","utf8").replace(/^import .+\n/gm,"").replace("export default ","");
(async()=>{
  for(const access of ["public","private"]){
    const files=new Map();let unavailable=false,race=false;
    async function get(path,o){
      assert.equal(o.access,access);
      if(unavailable)throw Error("unavailable");
      const {raw,etag}=files.get(path)||{};
      return !etag?null:{stream:new Response(raw).body,blob:{etag}};
    }
    async function put(path,body,o){
      assert.equal(o.access,access);
      const etag=files.get(path)?.etag;
      assert.equal(o.allowOverwrite,!!etag);
      if(etag)assert.equal(o.ifMatch,etag);
      if(race){const e=Error("conflict");e.name="BlobPreconditionFailedError";throw e;}
      files.set(path,{etag:(etag||"")+"x",raw:body});
    }
    const handler=vm.runInNewContext(code+"\nhandler",{get,put,Response,process:{env:{WANKO_BLOB_ACCESS:access}}});
    async function request(body,campus){
      const res={setHeader(){},status(n){this.code=n;return this;},json(x){this.payload=x;}};
      await handler({method:body?"POST":"GET",body,query:campus===undefined?{}:{campus}},res);return res;
    }
    const first=await request(),payload={questions:[],editedQuestions:[{key:"k",jp:"私です。",fullSentence:"It's me."}]};
    assert.equal(first.code,200);assert.equal(first.payload.updatedAt,null);
    const created=await request({package:payload,expectedUpdatedAt:null});
    assert.equal(created.code,200);const date=created.payload.package.updatedAt;
    assert.ok(date);assert.equal((await request()).payload.editedQuestions[0].jp,"私です。");
    assert.equal((await request({package:payload,expectedUpdatedAt:null})).code,409);
    const next={package:{...payload,editedQuestions:[]},expectedUpdatedAt:date};
    race=true;assert.equal((await request(next)).code,409);race=false;
    unavailable=true;assert.equal((await request(next)).code,500);unavailable=false;
    assert.equal((await request()).payload.editedQuestions.length,1);
    assert.equal((await request(next)).code,200);
    assert.equal((await request()).payload.editedQuestions.length,0);
    assert.equal((await request({})).code,400);
    const make=(id,expectedUpdatedAt=null)=>({campus:id,package:{campus:id,questions:[{unit:"be動詞の文①",jp:id+"校です。",fullSentence:"I am at school "+id+".",blankSentence:"I ___ at school "+id+".",blankAnswer:"am"}],editedQuestions:[]},expectedUpdatedAt});
    for(const id of ["","E","../A","a",["A","B"]])assert.equal((await request(undefined,id)).code,400);
    assert.equal((await request(make("A"),"D")).code,400);
    assert.equal((await request(make("A"))).code,400);
    for(const id of "ABCD"){
      assert.equal((await request(undefined,id)).payload.questions.length,0);
      const bad=make(id);bad.package.editedQuestions=payload.editedQuestions;
      assert.equal((await request(bad,id)).code,400);
      assert.equal((await request(make(id),id)).code,200);
      assert.equal((await request(make(id),id)).code,409);
      assert.ok(files.has("wankosoba/campuses/"+id+"/questions.json"));
    }
    assert.equal(files.size,5);
    assert.equal((await request()).payload.questions.length,0);
    for(const id of "ABCD"){
      const x=(await request(undefined,id)).payload;
      assert.equal(x.campus,id);assert.equal(x.questions.length,1);assert.equal(x.questions[0].jp,id+"校です。");
    }
    console.log("保存・再取得・競合・失敗・復元",access,"OK");
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

