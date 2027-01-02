"""Dessins des salles et des médaillons -> modeles.bin, en points bruts : le service n'a pas de lecteur d'images webp."""
import json, struct, sys
from pathlib import Path
from PIL import Image
noms, points = [], []
for f in sorted(Path(sys.argv[1]).glob('*.webp')):
    im = Image.open(f).convert('RGBA'); noms.append([f.stem, *im.size]); points.append(im.tobytes())
t = json.dumps(noms, separators=(',', ':')).encode()
Path(sys.argv[2], 'modeles.bin').write_bytes(struct.pack('<I', len(t)) + t + b''.join(points))
