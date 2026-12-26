from pathlib import Path
from urllib.parse import urlsplit
import re, sys
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parents[1]/'public'
errors=[]
def check(url, base, label):
    url=url.strip()
    if not url or url.startswith(('data:','blob:','http:','https:','mailto:','tel:','javascript:','#')): return
    path=urlsplit(url).path
    if not path: return
    target=(root/path.lstrip('/')) if path.startswith('/') else (base/path)
    if not target.exists(): errors.append(f'{label}: {url} -> {target.relative_to(root) if target.is_relative_to(root) else target}')
for html in root.rglob('*.html'):
    soup=BeautifulSoup(html.read_text(errors='replace'),'html.parser')
    for tag,attr in [('script','src'),('link','href'),('img','src'),('source','src'),('video','poster'),('audio','src'),('iframe','src')]:
        for node in soup.find_all(tag):
            value=node.get(attr)
            if value: check(value,html.parent,f'{html.relative_to(root)} <{tag}>')
    for node in soup.find_all(srcset=True):
        for entry in node['srcset'].split(','):
            check(entry.strip().split()[0],html.parent,f'{html.relative_to(root)} srcset')
for css in root.rglob('*.css'):
    text=css.read_text(errors='replace')
    for value in re.findall(r'url\((?:["\']?)(.*?)(?:["\']?)\)',text): check(value,css.parent,f'{css.relative_to(root)} CSS')
manifest=root/'manifest.webmanifest'
if manifest.exists():
    import json
    for item in json.loads(manifest.read_text()).get('icons',[]): check(item.get('src',''),root,'manifest icon')
if errors:
    print(f'Local asset references: FAIL ({len(errors)})')
    print('\n'.join(errors));sys.exit(1)
print(f'Local asset references: PASS ({len(list(root.rglob("*.html")))} HTML routes checked)')
