"""Saves every title drawn by titles.html as a see-through PNG: python3 tools/atlas/titles.py WORKDIR
Needs a browse session named ttl open on tools/atlas/titles.html."""
import sys,json,subprocess,base64,os,re
S=sys.argv[1]; ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.makedirs(S+'/titles',exist_ok=True)
A=json.load(open(ROOT+'/data/atlas.json'))
K=['open','close']+['div-'+d['slug'] for d in A['divs']]+[s['slug'] for s in A['sites']]
for i in range(0,len(K),15):
    b=K[i:i+15]; o=subprocess.run(['npx','-y','browse','eval','(async()=>{const o={};for(const k of %s)o[k]=await title(k);return JSON.stringify(o)})()'%json.dumps(b),'-s','ttl'],capture_output=True,text=True,cwd=S).stdout
    r=json.loads(json.loads(o[o.index('{'):])['result'])
    for k,v in r.items(): open(f'{S}/titles/{k}.png','wb').write(base64.b64decode(v.split(',')[1]))
print(len(os.listdir(S+'/titles')))
