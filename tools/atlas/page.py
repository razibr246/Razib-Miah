"""Writes the 64 district cards into creations/phenomena.html from data/atlas.json, so the page is complete without JavaScript.
python3 tools/atlas/page.py"""
import html, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
atlas = json.load(open(f'{ROOT}/data/atlas.json'))
e = html.escape
out = []
for i, d in enumerate(atlas['divs'], 1):
    rows = [s for s in atlas['sites'] if s['div'] == d['slug']]
    out.append(f'''      <section class="ph-div" aria-labelledby="div-{d['slug']}">
        <h3 class="ph-div-h" id="div-{d['slug']}"><span>{i:02d}</span>{e(d['en'])} <em lang="bn">{e(d['bn'])}</em><small>{len(rows)} districts</small></h3>
        <div class="ph-cards">''')
    for s in rows:
        out.append(f'''          <a class="ph-card" href="#{s['slug']}" data-slug="{s['slug']}"><img src="../assets/images/creations/atlas/{s['slug']}.webp?v=11" alt="3D model of {e(s['name'])}, {e(s['en'])}" width="480" height="300" loading="lazy" decoding="async"><span class="ph-card-d">{e(s['en'])} <i lang="bn">{e(s['bn'])}</i></span><b>{e(s['name'])}</b><span class="ph-card-e">{e(s['era'])}</span></a>''')
    out.append('        </div>\n      </section>')
p = f'{ROOT}/creations/phenomena.html'
t = open(p).read()
t = re.sub(r'(<!-- cards:start[^>]*-->\n).*?(\s*<!-- cards:end -->)', lambda m: m[1] + '\n'.join(out) + m[2], t, flags=re.S)
open(p, 'w').write(t)
print('cards', len(atlas['sites']))
