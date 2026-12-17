const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=fs.readFileSync("api/teacher-package.js","utf8").replace(/^import .+\n/,"").replace("export default ","");
(async()=>{
  for(const access of ["public","private"]){
    let etag=null,raw="",unavailable=false,race=false;
    async function get(path,o){
      assert.equal(o.access,access);
      if(unavailable)throw Error("unavailable");
      return !etag?null:{stream:new Response(raw).body,blob:{etag}};
    }
    async function put(path,body,o){
      assert.equal(o.access,access);
      assert.equal(o.allowOverwrite,!!etag);
      if(etag)assert.equal(o.ifMatch,etag);
      if(race){const e=Error("conflict");e.name="BlobPreconditionFailedError";throw e;}
      etag=(etag||"")+"x";raw=body;
    }
    const handler=vm.runInNewContext(code+"\nhandler",{get,put,Response,process:{env:{WANKO_BLOB_ACCESS:access}}});
    async function request(body){
      const res={setHeader(){},status(n){this.code=n;return this;},json(x){this.payload=x;}};
      await handler({method:body?"POST":"GET",body},res);return res;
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
    console.log("保存・再取得・競合・失敗・復元",access,"OK");
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

