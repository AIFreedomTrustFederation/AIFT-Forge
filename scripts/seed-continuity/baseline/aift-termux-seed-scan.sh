#!/usr/bin/env bash
# Read-only inventory; writes a private report only. No git fetch/push or service changes.
set -euo pipefail
umask 077
command -v python >/dev/null || { echo 'Python is required.' >&2; exit 1; }
OUT="${AIFT_SCAN_OUT:-$HOME/.local/state/aift/seed-audit}"
mkdir -p "$OUT"
REPORT="$OUT/seed-inventory-$(date -u +%Y%m%dT%H%M%SZ)-$$.json"
python - "$REPORT" <<'PY'
import hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path
home = Path.home()
report = Path(sys.argv[1])

def run(args, cwd=None, timeout=20):
    try:
        p = subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, timeout=timeout, env={**os.environ, 'GIT_OPTIONAL_LOCKS':'0', 'LC_ALL':'C'})
        return p.stdout.strip() if p.returncode == 0 else None
    except (OSError, subprocess.TimeoutExpired): return None

def rel(p):
    try: return '~/' + str(p.relative_to(home))
    except ValueError: return str(p)

def owner_repo(s):
    # Only show GitHub owner/name, never credential-bearing remote URLs.
    if not s: return None
    m = re.fullmatch(r'(?:https?://(?:[^/]*@)?github\.com/|git@github\.com:|ssh://git@github\.com/)([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+?)(?:\.git)?/?',s)
    return m.group(1) if m else 'non-GitHub or unrecognized remote (redacted)'

def git(p,*a): return run(['git','-c','core.fsmonitor=false','-C',str(p),*a])

def repo_info(p):
    status=git(p,'status','--porcelain=v1','--untracked-files=normal')
    lines=status.splitlines() if status else []
    divergence=git(p,'rev-list','--left-right','--count','HEAD...@{upstream}')
    return {'path':rel(p),'origin':owner_repo(git(p,'remote','get-url','origin')),'branch':git(p,'symbolic-ref','--short','-q','HEAD'),'head':git(p,'rev-parse','HEAD'),'upstream':git(p,'rev-parse','--abbrev-ref','--symbolic-full-name','@{upstream}'),'ahead_behind_cached':divergence.split() if divergence else None,'status_available':status is not None,'status_counts':{'staged':sum(l[:1] not in (' ','?','!') for l in lines),'unstaged':sum(len(l)>1 and l[0]!='?' and l[1]!=' ' for l in lines),'untracked_entries':sum(l.startswith('??') for l in lines),'conflicts':sum(l[:2] in {'DD','AU','UD','UA','DU','AA','UU'} for l in lines)}}

# Do not follow symlinks or traverse credentials, application data, large dependency/cache trees.
skip={'.git','.ssh','.gnupg','.config','.cache','.local','.termux','storage','downloads','Download','node_modules','vendor','dist','build','target','models','model','__pycache__','.venv','venv','.npm','.bun','.cargo','.gradle','.rustup','.proot-distro','proot-distro','FederationSync','CortexSync'}
repos=[]; bare_repos=[]; skipped=0; scan_errors=0; visited=0; limited=False

def walk_error(_):
    global scan_errors
    scan_errors+=1

for root,dirs,files in os.walk(home,topdown=True,followlinks=False,onerror=walk_error):
    p=Path(root); visited+=1
    if visited>30000:
        limited=True; break
    if '.git' in dirs or '.git' in files:
        repos.append(repo_info(p))
    elif 'HEAD' in files and 'objects' in dirs and 'refs' in dirs and git(p,'rev-parse','--is-bare-repository')=='true':
        bare_repos.append({'path':rel(p),'origin':owner_repo(git(p,'remote','get-url','origin'))})
        dirs[:]=[]; continue
    keep=[d for d in dirs if d not in skip and not (p/d).is_symlink()]
    skipped+=len(dirs)-len(keep); dirs[:]=keep

# Inventory only names, size and executable flags for local scripts; do not read contents.
scripts=[]
for base in (home/'bin',home/'.local/bin',home/'.termux/boot'):
    if not base.is_dir(): continue
    for p in sorted(base.iterdir()):
        try:
            if p.is_file() and not p.is_symlink():
                scripts.append({'path':rel(p),'bytes':p.stat().st_size,'executable':os.access(p,os.X_OK)})
        except OSError: pass

prefix=Path(os.environ.get('PREFIX','/nonexistent'))
services=[]
for base in (prefix/'var/service',home/'.config/service',home/'.config/systemd/user'):
    if base.is_dir():
        for p in sorted(base.iterdir()):
            if p.name.startswith('.'): continue
            services.append({'path':rel(p),'status': 'not probed'})
            if base==prefix/'var/service' and shutil.which('sv'):
                s=run(['sv','status',str(p)])
                services[-1]['status']=s.split(':',1)[0] if s and s.startswith(('run:','down:','finish:')) else 'unavailable'

packages=run(['dpkg-query','-W','-f=${Package}\t${Version}\n'],timeout=30)
usage=shutil.disk_usage(home)
data={'schema':'aift.termux.seed-inventory.v1','timestamp_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'platform':{'kernel':run(['uname','-sr']),'architecture':run(['uname','-m']),'android_release':run(['getprop','ro.build.version.release']),'termux_prefix_present':prefix.is_dir()},'storage_bytes':{'total':usage.total,'used':usage.used,'free':usage.free},'tool_versions':{k:run(v) for k,v in {'git':['git','--version'],'gh':['gh','--version'],'python':['python','--version'],'node':['node','--version'],'npm':['npm','--version'],'go':['go','version']}.items()},'repositories':sorted(repos,key=lambda x:x['path']),'bare_repositories':bare_repos,'local_scripts':scripts,'service_definitions':services,'packages':packages.splitlines() if packages is not None else None,'coverage':{'directories_visited':visited,'directories_pruned':skipped,'walk_errors':scan_errors,'directory_limit_reached':limited,'symlinks_followed':False,'excluded_directory_names':sorted(skip),'git_status_uses_cached_remote_refs':True,'credential_contents_read':False,'network_requests':False}}
with report.open('x',encoding='utf-8') as f: json.dump(data,f,indent=2); f.write('\n')
print('SEED INVENTORY COMPLETE')
print('Repositories:',len(repos),'| bare:',len(bare_repos),'| local scripts:',len(scripts),'| service definitions:',len(services))
print('Repositories with local changes:',sum(any(r['status_counts'].values()) for r in repos))
print('Repository status unavailable:',sum(not r['status_available'] for r in repos))
print('Free space: %.2f GiB'%(usage.free/1024**3))
print('Scan coverage limited:',limited,'| traversal errors:',scan_errors)
print('Private report:',report)
PY
