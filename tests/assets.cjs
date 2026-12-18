const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const src=file=>fs.readFileSync(file,'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const base=JSON.parse(src('tests/baseline.json'));
const editor={window:{}};
vm.runInNewContext(src('question-editor-data.js'),editor);
assert.equal(editor.window.EDITOR_QUESTION_INDEX.length,base.items);
assert.equal(sha(JSON.stringify(editor.window.EDITOR_QUESTION_INDEX)),base.editor);
const rules=JSON.parse(src('vercel.json')).headers;
for(const rule of rules){
  const n=rule.source.slice(1);
  assert.match(n,/\.(js|png|css|webmanifest|ico)$/);
  assert.ok(!n.startsWith('api/')&&!n.startsWith('campuses/'));
  assert.equal(sha(fs.readFileSync(n)).slice(0,12),rule.has[0].value,n);
}
for(const p of [...fs.readdirSync('.').filter(x=>x.endsWith('.html')),'script.js']){
  for(const [,n,id] of src(p).matchAll(/"([\w/.-]+)\?v=([a-f0-9]{12})"/g)){
    assert.ok(rules.some(rule=>rule.source==='/'+n&&rule.has[0].value===id),n);
  }
}
const student=src('index.html');
assert.ok(!student.includes('question-editor-data.js')&&!student.includes('book.js'));
assert.ok(student.includes('script defer'));
console.log("教材・キャッシュの確認 OK");
