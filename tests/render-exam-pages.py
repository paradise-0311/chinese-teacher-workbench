from pathlib import Path
import hashlib,json,subprocess,zipfile
import fitz

out=Path('exam-page-review');out.mkdir(exist_ok=True)
inputs=out/'docx';inputs.mkdir(exist_ok=True)
pdfs=out/'pdf';pdfs.mkdir(exist_ok=True)
config=Path.home()/'.config/fontconfig/conf.d';config.mkdir(parents=True,exist_ok=True)
(config/'99-exam-fonts.conf').write_text('''<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><alias><family>楷体</family><prefer><family>AR PL UKai CN</family></prefer></alias><alias><family>新宋体</family><prefer><family>Noto Serif CJK SC</family></prefer></alias></fontconfig>''')
subprocess.run(['fc-cache','-f'],check=True)
with zipfile.ZipFile('document-review.zip') as z:
 rows=json.loads(z.read('review.json'))
 for r in rows:
  raw=z.read(r['member']);assert hashlib.sha256(raw).hexdigest()==r['sha256']
  (inputs/(r['sha256']+'.docx')).write_bytes(raw)
subprocess.run(['libreoffice','-env:UserInstallation='+Path('lo-exam-review').resolve().as_uri(),'--headless','--convert-to','pdf','--outdir',str(pdfs),*[str(p) for p in sorted(inputs.glob('*.docx'))]],check=True,timeout=600)
result=[]
for row in rows:
 p=pdfs/(row['sha256']+'.pdf');d=fitz.open(p);assert len(d)>0
 pages=[]
 for i,page in enumerate(d):
  expected=(1190.55,841.9) if row['kind']=='paper' else (595.3,841.9)
  assert abs(page.rect.width-expected[0])<1 and abs(page.rect.height-expected[1])<1
  blocks=page.get_text('blocks')
  outside=[list(b[:4]) for b in blocks if b[0]<0 or b[1]<0 or b[2]>page.rect.width+1 or b[3]>page.rect.height+1]
  assert not outside,(row['id'],i,outside)
  pages.append({'page':i+1,'textChars':len(page.get_text()),'blocks':blocks})
 result.append({**row,'pages':pages})
(out/'render-report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps({'documents':len(result),'pages':sum(len(x['pages']) for x in result)},ensure_ascii=False))
