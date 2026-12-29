#!/usr/bin/env python3
"""Fabrique bureau/modules/rituel/objets.json et icones.bin : le dessin officiel de chaque objet que Ritual peut proposer.
   python3 rituel/construire.py [dossier de cache]      (demande numpy et pillow)
Noms, tailles et dessins : RePoE (données du jeu). Identifiants de prix : poe.ninja. À relancer à chaque nouvelle version du jeu ou nouvelle ligue.
icones.bin : objets à la suite ; pour chacun, C x C points par case de l'inventaire, 4 octets par point (rouge, vert, bleu, opacité)."""
import base64, concurrent.futures as cf, json, os, re, sys, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = ICI + '/../bureau/modules/rituel/'
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/rituel-cache'; os.makedirs(CACHE, exist_ok=True)
R = 'https://repoe-fork.github.io/poe2/'; N = 'https://poe.ninja/poe2/api/economy/'; C = 16
T = json.load(open(SORTIE + 'types.json'))

def lire(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120).read()
def jeu(f):
    p = f'{CACHE}/{f.replace("/", "_")}'
    if not os.path.exists(p): open(p, 'wb').write(lire(R + f))
    return json.load(open(p))

FR = json.load(open(ICI + '/../web/i18n/gamefr.json'))['n']
par_nom, tailles = {}, {}
for v in jeu('base_items.json').values():
    par_nom.setdefault(v['name'], v)
    if v['release_state'] == 'released': tailles.setdefault(v['item_class'], []).append((v['inventory_width'], v['inventory_height']))
ligue = urllib.parse.quote(json.loads(lire(N + 'leagues'))[0]['id'])

objets, sans = {}, []
def ajouter(cle, nom, fr, w, h, art): objets.setdefault(cle, dict(k=cle, en=nom, fr=fr or nom, w=w, h=h, art=re.sub(r'\.dds$', '', art)))
for t in T['echange']:
    for i in json.loads(lire(f'{N}exchange/current/overview?league={ligue}&type={t}'))['items']:
        v = par_nom.get(i['name'])
        if v: ajouter(i['id'], i['name'], FR.get(i['name']), v['inventory_width'], v['inventory_height'], v['visual_identity']['dds_file'])
        else: sans.append(i['name'])
# la taille d'une unique est celle de sa base : celle notée dans uniques.json est fausse pour les bâtons, masses, boucliers…
uniques = {t: json.loads(lire(f'{N}stash/current/item/overview?league={ligue}&type={t}'))['lines'] for t in T['uniques']}
base = {l['name']: par_nom[l['baseType']] for L in uniques.values() for l in L if l['baseType'] in par_nom}
def taille(v):
    b = base.get(v['name'])
    if b: return b['inventory_width'], b['inventory_height']
    l = tailles.get(v['item_class']) or [(v['inventory_width'], v['inventory_height'])]
    return max(set(l), key=l.count)
ufr = jeu('French/uniques.json')
for i, v in jeu('uniques.json').items():
    if v['visual_identity'] and not v['is_alternate_art']: ajouter('u:' + v['name'], v['name'], ufr[i]['name'], *taille(v), v['visual_identity']['dds_file'])
for t in T['uniques']:  # uniques que RePoE ne liste pas : le lien de l'image de poe.ninja donne le dessin et la taille
    for l in uniques[t]:
        f = json.loads(base64.urlsafe_b64decode(re.search(r'/gen/image/([^/]+)/', l['icon'])[1] + '=='))[2]
        ajouter('u:' + l['name'], l['name'], FR.get(l['name']), f['w'], f['h'], 'Art/' + f['f'])

def dessin(o):
    p = f'{CACHE}/{o["art"].replace("/", "_")}.webp'
    if not os.path.exists(p):
        try: b = lire(R + urllib.parse.quote(o['art']) + '.webp')
        except Exception as e: return f'{o["en"]} ({e})'
        open(p, 'wb').write(b)
    o['p'] = p
with cf.ThreadPoolExecutor(12) as x: sans += [r for r in x.map(dessin, objets.values()) if r]

def liquide(a):  # couleur vive, sans les points isolés, avec une marge autour
    m = a[..., :3].max(-1); v = ((m - a[..., :3].min(-1)) > .5 * m) & (m > 80)
    return np.asarray(Image.fromarray((v * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(9))) > 0
liste, blocs, doubles = [], [], []
for o in sorted((o for o in objets.values() if 'p' in o), key=lambda o: o['k']):
    im = Image.open(o.pop('p')).convert('RGBA'); art = o.pop('art'); W, H = o['w'], o['h']; nw, nh = max(1, round(im.width / 104)), max(1, round(im.height / 104))
    # dessin plus petit que l'objet (bâtons de combat, focus) : on ne sait pas si le jeu l'étire, le centre ou réduit l'objet, donc les trois sont gardés
    poses = [(W, H, 0, 0, W, H)]
    if (nw, nh) != (W, H) and nw <= W and nh <= H: poses += [(W, H, (W - nw) / 2, (H - nh) / 2, nw, nh), (nw, nh, 0, 0, nw, nh)]; doubles.append(o['en'])
    if '/Flasks/Uniques/' in art: poses *= 2  # Ritual montre les flacons vides : une seconde fois sans le liquide
    for n, (w, h, x, y, iw, ih) in enumerate(poses):
        # réduire la couleur pondérée par l'opacité, sinon les bords prennent la couleur des points invisibles
        a = np.asarray(im).astype(np.float64); al = a[..., 3:] / 255
        if n and '/Flasks/' in art: al = np.where(liquide(a)[..., None], al * .5, al)
        cw, ch = round(iw * C), round(ih * C)
        red = lambda m: np.stack([np.asarray(Image.fromarray(m[..., i].astype(np.float32)).resize((cw, ch), Image.BOX)) for i in range(m.shape[2])], -1)
        A = red(al); c = red(a[..., :3] * al) / np.maximum(A, 1e-3); f = np.zeros((h * C, w * C, 4), np.uint8)
        f[round(y * C):round(y * C) + ch, round(x * C):round(x * C) + cw] = np.concatenate([c, A * 255], -1).clip(0, 255).round()
        blocs.append(f.tobytes()); liste.append({**o, 'w': w, 'h': h})
if len(liste) < 1000: sys.exit('liste anormalement courte : rien n\'est écrit')
open(SORTIE + 'icones.bin', 'wb').write(b''.join(blocs))
json.dump(dict(cote=C, objets=liste), open(SORTIE + 'objets.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(liste), 'objets,', round(sum(map(len, blocs)) / 1e6, 2), 'Mo'); print(len(doubles), 'dessins plus petits que leur objet :', ', '.join(doubles)); print(len(sans), 'sans dessin :', ', '.join(sans))
print('uniques sans nom français distinct :', sum(o['k'][:2] == 'u:' and o['fr'] == o['en'] for o in liste)); print('autres :', [o['en'] for o in liste if o['k'][:2] != 'u:' and o['fr'] == o['en']][:30])
