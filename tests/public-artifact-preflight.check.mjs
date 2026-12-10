import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectPublicArtifact} from '../scripts/public-artifact-preflight.mjs';
const hash = b=>createHash('sha256').update(b).digest('hex');
function fixture(fn){
  const root=mkdtempSync(path.join(tmpdir(),'aift-artifact-'));
  try{writeFileSync(path.join(root,'index.html'),'<html>Welcome</html>');fn(root);}
  finally{rmSync(root,{recursive:true,force:true});}
}
test('valid static output produces stable file inventory',()=>fixture(root=>{
  const a=inspectPublicArtifact(root),b=inspectPublicArtifact(root);
  assert.equal(a.passed,true);assert.equal(a.inventorySha256,b.inventorySha256);assert.equal(a.files.length,1);
}));
test('asset approval is bound to exact bytes',()=>fixture(root=>{
  const bytes=Buffer.from([1,2,3]);writeFileSync(path.join(root,'tree.png'),bytes);
  assert.equal(inspectPublicArtifact(root).passed,false);
  const approved={'tree.png':hash(bytes)};
  assert.equal(inspectPublicArtifact(root,approved).passed,true);
  writeFileSync(path.join(root,'tree.png'),Buffer.from([4,5,6]));
  assert.equal(inspectPublicArtifact(root,approved).passed,false);
}));
test('nested private files and source maps cannot be published',()=>fixture(root=>{
  mkdirSync(path.join(root,'assets'));for(const name of ['.env.production','source.js.map','secret.pem','snapshot.zip'])writeFileSync(path.join(root,'assets',name),'fixture');
  const r=inspectPublicArtifact(root);assert.equal(r.passed,false);assert.equal(r.errors.filter(e=>e.startsWith('Forbidden')).length,4);
}));
test('recognizable token in built JS blocks release without printing it',()=>fixture(root=>{
  const fake=['ghp','_','x'.repeat(36)].join('');writeFileSync(path.join(root,'bundle.js'),fake);
  const r=inspectPublicArtifact(root);assert.equal(r.passed,false);assert.ok(!JSON.stringify(r).includes(fake));
}));
test('symlink is rejected without reading target',()=>fixture(root=>{
  symlinkSync(path.join(root,'index.html'),path.join(root,'link.html'));assert.equal(inspectPublicArtifact(root).passed,false);
}));
test('unused approvals and unsafe paths fail',()=>fixture(root=>{
  assert.equal(inspectPublicArtifact(root,{'missing.png':'a'.repeat(64)}).passed,false);
  assert.throws(()=>inspectPublicArtifact(root,{'../outside':'a'.repeat(64)}));
}));
test('SVG requires review; missing index fails',()=>fixture(root=>{
  writeFileSync(path.join(root,'icon.svg'),'<svg/>');assert.equal(inspectPublicArtifact(root).passed,false);
  rmSync(path.join(root,'index.html'));assert.equal(inspectPublicArtifact(root,{'icon.svg':hash('<svg/>')}).passed,false);
}));
