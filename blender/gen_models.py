# -*- coding: utf-8 -*-
"""Pack Blender-exported GLBs into src/atlas_models.js (base64 + metadata)."""
import base64, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
GLB = os.path.join(HERE, 'glb')
OUT = os.path.join(HERE, '..', 'src', 'atlas_models.js')

stats = {}
sp = os.path.join(GLB, '_stats.json')
if os.path.exists(sp):
    for x in json.load(open(sp, 'r', encoding='utf-8')):
        stats[x['id']] = x

data, meta = {}, {}
for fn in sorted(os.listdir(GLB)):
    if not fn.endswith('.glb'):
        continue
    mid = fn[:-4]
    raw = open(os.path.join(GLB, fn), 'rb').read()
    data[mid] = base64.b64encode(raw).decode('ascii')
    meta[mid] = {'bytes': len(raw), 'tris': stats.get(mid, {}).get('tris', 0)}

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('/* 朝圣者之路 · ATLAS — Blender 4.2 LTS 建模导出的 GLB 模型（base64 内嵌，离线可用） */\n')
    f.write('const ATLAS_GLB = ' + json.dumps(data, ensure_ascii=False) + ';\n')
    f.write('const ATLAS_META = ' + json.dumps(meta, ensure_ascii=False) + ';\n')

print('packed', len(data), 'models ->', OUT, '%.1f KB' % (os.path.getsize(OUT) / 1024))
for k, v in meta.items():
    print(' ', k, v['tris'], 'tris', v['bytes'], 'bytes')
