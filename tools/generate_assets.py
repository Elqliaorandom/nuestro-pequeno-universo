#!/usr/bin/env python3
"""Regenera todo el arte. Requiere: pip install pillow numpy opencv-python

  python3 tools/generate_assets.py                  conserva tu tools/source/scene-art.png
  python3 tools/generate_assets.py --paisaje-nuevo  vuelve a dibujar el paisaje procedural (guarda copia del anterior)
"""
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    import cv2, numpy, PIL  # noqa: F401,E401
except ImportError as e:
    raise SystemExit(f'Falta una librería ({e.name}). Instala: pip install pillow numpy opencv-python')

import gen_environment, gen_interior, gen_main_art, gen_objects  # noqa: E401,E402

ROOT = Path(__file__).resolve().parent.parent
for d in ('images/main', 'images/interior', 'images/ui', 'images/env', 'data'):
    (ROOT / 'assets' / d).mkdir(parents=True, exist_ok=True)
(ROOT / 'tools/source').mkdir(exist_ok=True)

# Paisajes dibujados por versiones anteriores de este mismo proyecto: se pueden rehacer sin preguntar.
PROPIAS = {'07124745d916', 'a8ba4b2a23c1'}


def es_propio():
    import numpy as np
    from PIL import Image
    return gen_main_art.huella(np.array(Image.open(ROOT / 'tools/source/scene-art.png').convert('RGB'))) in PROPIAS


if '--paisaje-nuevo' in sys.argv or not (ROOT / 'tools/source/scene-art.png').exists() or es_propio():
    f = ROOT / 'tools/source/scene-art.png'
    if f.exists():
        n = f.with_name('scene-art-anterior.png')
        k = 2
        while n.exists():
            n = f.with_name(f'scene-art-anterior-{k}.png'); k += 1
        shutil.copy2(f, n); print(f'    (copia de tu imagen: tools/source/{n.name})')
    print('1/4 Dibujando el paisaje…'); gen_environment.main()
else:
    print('1/4 Uso tools/source/scene-art.png tal como está')
print('2/4 Tallando los apodos y separando capas…'); gen_main_art.main()
print('3/4 Interior de la cabaña…'); gen_interior.main()
print('4/4 Iconos, sobre y juego…'); gen_objects.main()
print('Listo. Recarga la página con Ctrl+F5.')
