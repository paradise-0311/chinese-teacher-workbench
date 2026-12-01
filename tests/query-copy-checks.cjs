const assert=require('node:assert/strict'),path=require('node:path');
module.exports=async({page,base,asset,output,channel})=>{
  await page.goto(asset(base,'考情查询/打开考情查询.html'));
  await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const helpers=/同一份卷可计入多个类别|各项份数相加可能超过|至少计入一项|分母：|沿用原表作答形式|选择查询范围后点击搜索|按考试出处排列，每页/;
  assert(!helpers.test(await page.locator('#main').textContent()));
  assert.equal(await page.locator('.stage-chart-coverage,.stage-chart header p,.stage-scope p:nth-child(2)').count(),0);
  assert((await page.locator('.stage-chart').count())>0);
  const bars=await page.locator('.stage-bar-row').count();assert(bars>0);
  assert((await page.locator('.stage-bar-value').first().textContent()).includes('/'));
  await page.screenshot({path:path.join(output,channel+'-clean-stage.png')});
  await page.getByRole('button',{name:'试卷查询',exact:true}).click();
  assert.equal(await page.locator('.query-entry p').count(),0);
  assert(!(await page.locator('#results').textContent()).includes('选择查询范围'));
  await page.screenshot({path:path.join(output,channel+'-clean-paper-entry.png')});
  for(const name of ['考点查询','篇目查询','专题研究']){
    await page.getByRole('button',{name,exact:true}).click();
    assert.equal(await page.locator('.query-entry p').count(),0,name);
    assert.equal(await page.locator('#pageTitle').textContent(),name);
  }
  // A published core Word attachment remains reachable and is a real DOCX ZIP.
  // The resource helper, original-file controls and attachment files are also
  // compared byte-for-byte with the prior release by the build guard.
  const word='考情查询/assets/revisions/40中七上期中第17题_孙悟空求学_用户确认修订版_20261105.docx';
  const response=await page.request.get(asset(base,word));assert.equal(response.status(),200);
  const bytes=await response.body();assert.equal(bytes.subarray(0,2).toString(),'PK');
  return {stageBars:bars,entryInstructionsRemoved:true,statisticsKept:true,wordAttachmentBytes:bytes.length};
};
