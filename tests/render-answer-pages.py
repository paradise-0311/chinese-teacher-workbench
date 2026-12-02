from pathlib import Path
import hashlib,json,subprocess,zipfile
import fitz

out=Path('answer-page-review');out.mkdir(exist_ok=True)
inputs=out/'docx';inputs.mkdir(exist_ok=True)
pdfs=out/'pdf';pdfs.mkdir(exist_ok=True)
rows=json.loads(Path('tests/a4-review.json').read_text())
with zipfile.ZipFile('site.zip') as z:
 for r in rows:
  raw=z.read('考情查询/downloads/'+r['sha256']+'.docx')
  assert hashlib.sha256(raw).hexdigest()==r['sha256']
  (inputs/(r['sha256']+'.docx')).write_bytes(raw)
subprocess.run(['libreoffice','-env:UserInstallation='+Path('lo-review-profile').resolve().as_uri(),'--headless','--convert-to','pdf','--outdir',str(pdfs),*[str(p) for p in sorted(inputs.glob('*.docx'))]],check=True,timeout=600)
result=[];combined=fitz.open()
for row in rows:
 p=pdfs/(row['sha256']+'.pdf');d=fitz.open(p)
 assert len(d)>0
 pages=[]
 for i,page in enumerate(d):
  assert abs(page.rect.width-595.3)<1 and abs(page.rect.height-841.9)<1
  blocks=page.get_text('blocks')
  outside=[list(b[:4]) for b in blocks if b[0]<0 or b[1]<0 or b[2]>page.rect.width+1 or b[3]>page.rect.height+1]
  assert not outside,(row['paper'],i,outside)
  pages.append({'page':i+1,'textChars':len(page.get_text()),'bounds':[list(b[:4]) for b in blocks]})
 combined.insert_pdf(d)
 result.append({**row,'pages':pages})
combined.save(out/'all-adjusted-answers.pdf')
(out/'render-report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps({'documents':len(result),'pages':len(combined)},ensure_ascii=False))
