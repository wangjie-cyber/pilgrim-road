# -*- coding: utf-8 -*-
"""Assemble the single-file game: shell_head + [bundle + atlas modules] -> dist/朝圣者之路-3D模型工坊.html"""
import os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, 'dist', '朝圣者之路-3D模型工坊.html')

def read(p):
    return open(os.path.join(SRC, p), 'r', encoding='utf-8').read()

head = read('shell_head.html')
bundle = read('bundle.js')
css = read('atlas.css')
models = read('atlas_models.js')
glb = read('atlas_glb.js')
a3d = read('atlas3d.js')
aui = read('atlas_ui.js')

# 1) inject css
assert '</head>' in head
head = head.replace('</head>', '<style id="atlas-css">\n' + css + '\n</style>\n</head>', 1)

# 2) inject atlas modules into the bundle IIFE, right before setupDemo()
anchor = 'function setupDemo() {'
assert anchor in bundle
inject = (
    '\n/* ============================================================\n'
    '   ATLAS MODULES (injected) — Blender GLB models / 3D realm / UI extensions\n'
    '   ============================================================ */\n'
    + models + '\n' + glb + '\n' + a3d + '\n' + aui + '\n\n'
)
bundle = bundle.replace(anchor, inject + anchor, 1)

# 3) write single file
html = head + '<script>\n' + bundle + '\n</script>\n</body>\n</html>\n'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(html)
print('built', OUT, '%.2f MB' % (len(html.encode('utf-8')) / 1048576))
