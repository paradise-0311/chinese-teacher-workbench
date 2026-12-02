const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const bindings=require('./exam-bindings.json'),{verifyDocx}=require('./download-checks.cjs');
function layout(xml,kind){
 const sections=[...xml.matchAll(/<w:sectPr(?:\s[^>]*)?>([\s\S]*?)<\/w:sectPr>/g)].map(m=>m[1]);
 assert(sections.length,'DOCX section layout');
 for(const s of sections){
  const pg=s.match(/<w:pgSz\b[^>]*>/)?.[0]||'',cols=s.match(/<w:cols\b[^>]*>/)?.[0]||'';
  const attr=(tag,k,fallback)=>tag.match(new RegExp('w:'+k+'="([^"]+)"'))?.[1]||fallback;
  assert.equal(attr(pg,'w'),kind==='paper'?'23811':'11906');assert.equal(attr(pg,'h'),'16838');
  assert.equal(attr(cols,'num','1'),kind==='paper'?'2':'1');
 }
 return {sections:sections.length,paper:kind==='paper'?'A3 landscape two columns':'A4 portrait one column'};
}
exports.layout=layout;
exports.check=async({page,base,asset,output,channel})=>{
 const runtime=await page.evaluate(()=>window.KQ_ONLINE_PAPERS);assert.deepEqual(runtime,bindings);
 assert.equal(Object.values(runtime).filter(v=>v.paper).length,146);assert.equal(Object.values(runtime).filter(v=>v.answer).length,126);
 const facts=await page.evaluate(()=>KQ_V02_FACTS.papers.filter(p=>p.main_sample).map(p=>p.id));
 for(const id of Object.keys(bindings))assert(facts.includes(id),id+' formal paper');
 const samples=[];
 // Exercise a legacy exam that previously linked a raw A4 source, and a recent version.
 for(const id of ['七上|24-40-M','八上|26-17-M','incpaper_f9148fd7dcacb3f0280a9f47','incpaper_e614de4531af25b090f35726','九上|INC-23-NOV','九上|26-81-M']){
  const title=await page.evaluate(id=>KQ_V02_FACTS.papers.find(p=>p.id===id).title,id);
  await page.goto(base);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  await page.getByRole('searchbox',{name:'搜索学校、试卷、篇目或考点',exact:true}).fill(title);
  await page.getByRole('button',{name:'搜索',exact:true}).click();
  await page.getByRole('region',{name:'搜索结果',exact:true}).getByRole('link',{name:title,exact:true}).click();
  await page.getByRole('button',{name:'关闭详情',exact:true}).waitFor();
  assert.equal(await page.locator('#detail a[download]').count(),2);
  for(const [kind,label] of [['paper','下载试卷（A3 Word）'],['answer','下载参考答案（A4 Word）']]){
   const d=bindings[id][kind],link=page.getByRole('link',{name:label,exact:true});
   assert.equal(await link.getAttribute('href'),d.url);assert.equal(await link.getAttribute('download'),d.name);
   const pending=page.waitForEvent('download');await link.click();
   const file=path.join(output,channel+'-'+encodeURIComponent(id)+'-'+kind+'.docx'),download=await pending;assert.equal(download.suggestedFilename(),d.name);await download.saveAs(file);
   const bytes=fs.readFileSync(file);assert.equal(bytes.length,d.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),d.sha256);
   samples.push({id,kind,sha256:d.sha256,...layout(verifyDocx(file).xml,kind)});
  }
  await page.screenshot({path:path.join(output,channel+'-formatted-'+encodeURIComponent(id)+'.png')});
 }
 assert(bindings['九上|26-81-M'].answer&&bindings['九上|INC-23-NOV'].answer,'Latest PDF-matched answer documents are attached');
 return {papers:146,answers:126,samples};
};
