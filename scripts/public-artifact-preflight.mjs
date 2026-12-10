#!/usr/bin/env node
// Portable public-artifact preflight, derived from Cortex's ZIP security and build gates.
// This is NOT a complete secret scanner, a browser test, or deployment authorization.
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const sha = b => createHash('sha256').update(b).digest('hex');
const digest = /^[a-f0-9]{64}$/;
const textExt = new Set(['.html','.htm','.css','.js','.mjs','.json','.webmanifest','.txt','.xml','.svg']);
const secretPatterns = [
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAIza[A-Za-z0-9_-]{35}\b/,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/,
];
const denied = /^(?:\.env(?:\..*)?|\.git|\.ssh|\.npmrc|node_modules|credentials\.json|id_rsa|id_ed25519|aift-c-848263-workspace\.zip)$/i;
const forbiddenExt = /\.(?:pem|key|p12|pfx|kdbx|map|zip|tar|gz|tgz|sqlite|db|bak)$/i;
const MAX_FILE = 64 * 1024 * 1024;
const MAX_TOTAL = 512 * 1024 * 1024;

export function inspectPublicArtifact(root, approvals = {}) {
  if (!approvals || typeof approvals !== 'object' || Array.isArray(approvals)) throw new Error('Expected public asset approval object');
  for (const [name,hash] of Object.entries(approvals)) {
    if (!name || name.startsWith('/') || name.includes('\\') || name.split('/').some(s=>!s||s==='.'||s==='..') || typeof hash!=='string'||!digest.test(hash)) throw new Error('Invalid asset approval entry');
  }
  if (!lstatSync(root).isDirectory() || lstatSync(root).isSymbolicLink()) throw new Error('Artifact root must be a real directory');
  const dir=realpathSync(root), files=[], errors=[], used=new Set();let total=0;
  function walk(parent) {
    for(const name of readdirSync(parent).sort()) {
      const full=path.join(parent,name), rel=path.relative(dir,full).split(path.sep).join('/');
      const st=lstatSync(full);
      if(denied.test(name)||forbiddenExt.test(name)){errors.push('Forbidden release path: '+rel);continue;}
      if(st.isSymbolicLink()){errors.push('Symlink forbidden: '+rel);continue;}
      if(st.isDirectory()){walk(full);continue;}
      if(!st.isFile()){errors.push('Nonregular file: '+rel);continue;}
      if(st.size>MAX_FILE||total+st.size>MAX_TOTAL){errors.push('Artifact size limit exceeded: '+rel);continue;}
      const bytes=readFileSync(full);total+=bytes.length;
      const hash=sha(bytes);files.push({path:rel,size:bytes.length,sha256:hash});
      const ext=path.extname(name).toLowerCase();
      if(textExt.has(ext)||name==='.nojekyll') {
        let txt;
        try{txt=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{errors.push('Invalid UTF-8 text: '+rel);continue;}
        if(secretPatterns.some(p=>p.test(txt)))errors.push('Potential secret in release file: '+rel);
      }
      // SVG may contain photographs or embedded data; treat it like other visual assets.
      if((!textExt.has(ext)&&name!=='.nojekyll')||ext==='.svg'){
        if(!Object.hasOwn(approvals,rel)||approvals[rel]!==hash)errors.push('Asset lacks exact reviewed SHA-256 approval: '+rel);
        else used.add(rel);
      }
    }
  }
  walk(dir);
  if(!files.some(f=>f.path==='index.html'&&f.size>0))errors.push('Missing nonempty index.html');
  for(const name of Object.keys(approvals))if(!used.has(name))errors.push('Unused or mismatched asset approval: '+name);
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return {schema:'aift.public-artifact-preflight.v1',passed:errors.length===0,files,totalBytes:total,inventorySha256:sha(JSON.stringify(files)),errors,limits:'Static artifact inspection only; not browser acceptance, provenance, privacy review, or production authorization.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  try{
    if(process.argv.length!==4)throw new Error('Usage: node public-artifact-preflight.mjs DIST APPROVED-ASSETS.json');
    const root=path.resolve(process.argv[2]),approval=path.resolve(process.argv[3]);
    const rel=path.relative(realpathSync(root),realpathSync(approval));
    if(rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel)))throw new Error('Approvals must be outside the public artifact');
    const report=inspectPublicArtifact(root,JSON.parse(readFileSync(approval,'utf8')));
    console.log(JSON.stringify(report,null,2));process.exitCode=report.passed?0:1;
  }catch(e){console.error('Preflight failed: '+e.message);process.exitCode=2;}
}
