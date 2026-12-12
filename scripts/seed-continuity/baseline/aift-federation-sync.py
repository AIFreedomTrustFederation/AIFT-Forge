#!/usr/bin/env python3
"""Read-only organization source snapshots. Requires authenticated gh; never pushes or deploys."""
import argparse, datetime, fcntl, hashlib, json, os, pathlib, re, shutil, subprocess, tempfile, zipfile
ORG = 'AIFreedomTrustFederation'
RESERVE = 512 * 1024**2
SHA = re.compile(r'[0-9a-f]{40}')
NAME = re.compile(r'[A-Za-z0-9_.-]+')

def now(): return datetime.datetime.now(datetime.timezone.utc).isoformat()
def gh(*args):
    env = dict(os.environ)
    env.pop('GH_DEBUG', None)
    return subprocess.check_output(['gh', 'api', *args], timeout=120, env=env)

def discover():
    # Authenticated-user inventory works for both personal and organization owners.
    repos = []
    seen = set()
    for page in range(1, 10001):
        batch = json.loads(gh('user/repos', '--method', 'GET',
            '-f', 'affiliation=owner,collaborator,organization_member',
            '-f', 'sort=full_name', '-f', 'direction=asc',
            '-F', 'per_page=100', '-F', f'page={page}'))
        if not isinstance(batch, list) or len(batch) > 100:
            raise ValueError('unexpected repository inventory response')
        for r in batch:
            if r['id'] in seen:
                raise ValueError('inventory changed during pagination; retry')
            seen.add(r['id'])
            if r['full_name'].split('/')[0].lower() == ORG.lower():
                repos.append(r)
        if len(batch) < 100:
            return repos
    raise ValueError('repository pagination limit exceeded')
def digest(p):
    h = hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda: f.read(1024**2), b''): h.update(chunk)
    return h.hexdigest()
def atomic_json(p, data):
    with tempfile.NamedTemporaryFile(mode='w', dir=p.parent, delete=False) as f:
        tmp = pathlib.Path(f.name)
        try:
            json.dump(data, f, indent=2); f.write('\n'); f.flush(); os.fsync(f.fileno())
            os.replace(tmp, p)
        finally: tmp.unlink(missing_ok=True)
def read_json(p):
    try: return json.loads(p.read_text())
    except (OSError, ValueError): return {}
def valid_zip(p):
    with zipfile.ZipFile(p) as z:
        if not z.infolist() or z.testzip() is not None: raise ValueError('invalid archive')
        for e in z.infolist():
            parts=e.filename.rstrip('/').split('/')
            if '\\' in e.filename or any(x in ('', '.', '..', '.git') for x in parts):
                raise ValueError('unsafe archive path')
def download(repo, commit, dest, limit):
    budget = min(limit, shutil.disk_usage(dest.parent).free - RESERVE)
    if budget <= 0: raise OSError('insufficient free storage')
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as out:
        tmp = pathlib.Path(out.name)
        proc = None
        try:
            proc = subprocess.Popen(['timeout','180','gh','api',f'repos/{ORG}/{repo}/zipball/{commit}'], stdout=subprocess.PIPE, env={k:v for k,v in os.environ.items() if k != 'GH_DEBUG'})
            count=0
            while True:
                data=proc.stdout.read(1024**2)
                if not data: break
                count += len(data)
                if count > budget or shutil.disk_usage(dest.parent).free < RESERVE: raise OSError('storage budget exceeded')
                out.write(data)
            if proc.wait(timeout=120): raise OSError('GitHub download failed')
            out.flush(); os.fsync(out.fileno()); valid_zip(tmp)
            value=digest(tmp); os.replace(tmp,dest); return value
        finally:
            if proc is not None and proc.poll() is None: proc.kill(); proc.wait()
            tmp.unlink(missing_ok=True)
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root',type=pathlib.Path,default=pathlib.Path.home()/'AIFT'/'FederationSync')
    ap.add_argument('--manifest-only',action='store_true',help='discover repositories and commit IDs without downloading code')
    ap.add_argument('--bundle',action='store_true',help='also create a single private ZIP if every repository is current')
    ap.add_argument('--max-repo-mib',type=int,default=256)
    args=ap.parse_args()
    if args.max_repo_mib < 1 or (args.bundle and args.manifest_only): ap.error('invalid options')
    os.umask(0o077)
    root=args.root.expanduser(); root.mkdir(mode=0o700,parents=True,exist_ok=True); root=root.resolve()
    if not root.is_relative_to(pathlib.Path.home().resolve()): ap.error('root must stay in private home directory')
    root.chmod(0o700)
    with (root/'.sync.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: print('Sync already running'); return 0
        archives=root/'archives'; archives.mkdir(mode=0o700,exist_ok=True)
        repos=discover()
        if not repos or len({r['id'] for r in repos}) != len(repos): raise ValueError('invalid or empty inventory')
        records=[]; failures=0
        for r in sorted(repos,key=lambda x:x['name'].lower()):
            name=r['name']; branch=r['default_branch']
            if not NAME.fullmatch(name) or name in ('.','..') or r['full_name'].lower()!=f'{ORG}/{name}'.lower(): raise ValueError('unexpected repository identity')
            rec={'repository':r['full_name'],'default_branch':branch,'visibility':r.get('visibility','private' if r['private'] else 'public'),'archived':r['archived'],'fork':r['fork'],'status':'error'}
            dest=archives/(name+'.zip'); meta=archives/(name+'.json'); old=read_json(meta)
            try:
                commit=json.loads(gh(f'repos/{ORG}/{name}/commits','--method','GET','-f',f'sha={branch}','-F','per_page=1'))[0]['sha']
                if not SHA.fullmatch(commit): raise ValueError('invalid commit')
                rec['commit']=commit
                if args.manifest_only: rec['status']='discovered'
                else:
                    if old.get('commit')==commit and dest.is_file() and digest(dest)==old.get('sha256'):
                        value=old['sha256']
                    else:
                        value=download(name,commit,dest,args.max_repo_mib*1024**2)
                        atomic_json(meta,{'commit':commit,'sha256':value})
                    rec.update(status='current',archive='archives/'+dest.name,sha256=value,bytes=dest.stat().st_size)
            except (OSError,ValueError,KeyError,IndexError,subprocess.SubprocessError,zipfile.BadZipFile) as e:
                failures+=1; rec['error']=type(e).__name__
                if dest.is_file() and old.get('commit') and digest(dest)==old.get('sha256'):
                    rec['retained_previous_commit']=old['commit']
            records.append(rec); print(f"{name}: {rec['status']} {rec.get('commit','')[:12]}",flush=True)
        report={'schema':'aift.federation.source-snapshot.v1','organization':ORG,'observed_at':now(),'coverage':'repositories visible to current gh authentication','mode':'manifest-only' if args.manifest_only else 'source-archives','complete':failures==0,'repositories':records}
        atomic_json(root/'MANIFEST.json',report)
        if args.bundle and not failures:
            required=sum(r['bytes'] for r in records)+1024**2
            if shutil.disk_usage(root).free < required+RESERVE: print('Bundle skipped: insufficient storage'); return 1
            target=root/'aift-federation-latest.zip'
            with tempfile.NamedTemporaryFile(dir=root,delete=False) as f: tmp=pathlib.Path(f.name)
            try:
                with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_STORED,allowZip64=True) as z:
                    z.write(root/'MANIFEST.json','MANIFEST.json')
                    for r in records: z.write(root/r['archive'],r['archive'])
                valid_zip(tmp); os.replace(tmp,target)
                atomic_json(root/'bundle.json',{'sha256':digest(target),'manifest_sha256':digest(root/'MANIFEST.json')})
                print(f'Private combined bundle: {target}')
            finally: tmp.unlink(missing_ok=True)
        print(f'{len(records)-failures}/{len(records)} repositories synchronized or discovered. Manifest: {root}/MANIFEST.json')
        return int(bool(failures))
if __name__=='__main__':
    try:
        raise SystemExit(main())
    except (subprocess.SubprocessError, OSError, ValueError, KeyError) as e:
        print(f'Synchronization stopped: {type(e).__name__}. Check the diagnostic above.', file=__import__('sys').stderr)
        raise SystemExit(1)
