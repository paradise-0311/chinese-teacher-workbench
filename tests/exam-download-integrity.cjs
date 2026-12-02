const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const bindings=require('./exam-bindings.json'),{verifyDocx}=require('./download-checks.cjs'),{layout}=require('./exam-download-checks.cjs');
const site=path.resolve(process.argv[2]||'_site');let papers=0,answers=0;
for(const [id,entry] of Object.entries(bindings))for(const [kind,d] of Object.entries(entry)){
 assert(d.name.endsWith('.docx')&&!/\.docx?\.docx?$/i.test(d.name),id+' canonical download filename');
 const file=path.join(site,'考情查询',d.url),raw=fs.readFileSync(file);
 assert.equal(raw.length,d.bytes,id);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),d.sha256,id);
 layout(verifyDocx(file).xml,kind);kind==='paper'?papers++:answers++;
}
assert.equal(papers,146);assert.equal(answers,126);console.log(JSON.stringify({papers,answers,allDownloadLayoutsVerified:true}));
