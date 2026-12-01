const assert=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib');
exports.verifyDocx=function(file){
 const b=fs.readFileSync(file);let e=b.length-22;
 while(e>=Math.max(0,b.length-65557)&&b.readUInt32LE(e)!==0x06054b50)e--;
 assert(e>=0,'ZIP directory');let p=b.readUInt32LE(e+16),count=b.readUInt16LE(e+10);const entries={};
 for(let i=0;i<count;i++){
  assert.equal(b.readUInt32LE(p),0x02014b50);const method=b.readUInt16LE(p+10),size=b.readUInt32LE(p+20),n=b.readUInt16LE(p+28),x=b.readUInt16LE(p+30),c=b.readUInt16LE(p+32),local=b.readUInt32LE(p+42),name=b.subarray(p+46,p+46+n).toString('utf8');
  const offset=local+30+b.readUInt16LE(local+26)+b.readUInt16LE(local+28),raw=b.subarray(offset,offset+size);
  entries[name]=method===8?zlib.inflateRawSync(raw):raw;p+=46+n+x+c;
 }
 assert(entries['[Content_Types].xml']);assert(entries['word/document.xml']);
 return {bytes:b.length,files:Object.keys(entries).length,xml:entries['word/document.xml'].toString('utf8')};
};
