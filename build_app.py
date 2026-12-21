# -*- coding: utf-8 -*-
"""Build the mobile APP web bundle.
   dist html (single file game) + PWA meta + app css + mobile glue -> app/www/index.html (+ sw.js)
   Usage: python build_app.py
"""
import os, hashlib, io, time

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
DIST = os.path.join(HERE, 'dist', '朝圣者之路-3D模型工坊.html')
WWW = os.path.join(HERE, 'app', 'www')

def read(p):
    return io.open(p, 'r', encoding='utf-8').read()

def write(p, s):
    d = os.path.dirname(p)
    if d and not os.path.isdir(d):
        os.makedirs(d)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(s)

html = read(DIST)
css = read(os.path.join(SRC, 'app.css'))
js = read(os.path.join(SRC, 'app_mobile.js'))
sw = read(os.path.join(SRC, 'sw.js'))

# 1) app css
assert '</head>' in html
html = html.replace('</head>', '<style id="app-css">\n' + css + '\n</style>\n</head>', 1)

# 2) mobile glue (inside the bundle scope, right before setupDemo)
anchor = 'function setupDemo() {'
assert anchor in html
html = html.replace(anchor, '\n/* ---- APP shell glue (injected) ---- */\n' + js + '\n\n' + anchor, 1)

# 3) PWA head tags
IOS_SPLASH = [
    (750, 1334, 2), (828, 1792, 2), (1170, 2532, 3), (1179, 2556, 3),
    (1206, 2622, 3), (1284, 2778, 3), (1290, 2796, 3), (1320, 2868, 3),
]
ios_splash_links = ''.join(
    '<link rel="apple-touch-startup-image" href="./splash/iphone-%dx%d.png" media="(device-width: %dpx) and (device-height: %dpx) and (-webkit-device-pixel-ratio: %d) and (orientation: portrait)">\n'
    % (w, h, w // r, h // r, r)
    for w, h, r in IOS_SPLASH
)
pwa_head = (
    '<link rel="manifest" href="./manifest.webmanifest">\n'
    '<meta name="mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
    '<meta name="apple-mobile-web-app-title" content="朝圣者之路">\n'
    '<meta name="format-detection" content="telephone=no">\n'
    '<link rel="icon" type="image/png" sizes="32x32" href="./icons/favicon-32.png">\n'
    '<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png">\n'
    + ios_splash_links
)
html = html.replace('</head>', pwa_head + '</head>', 1)

write(os.path.join(WWW, 'index.html'), html)

# 4) service worker with build-versioned cache
ver = hashlib.sha1((str(time.time()) + str(len(html))).encode('utf-8')).hexdigest()[:10]
write(os.path.join(WWW, 'sw.js'), sw.replace('__VER__', ver))

# 5) PWA distribution dir (app/pwa): www files + iOS startup splash images
import shutil
PWA = os.path.join(HERE, 'app', 'pwa')
if os.path.isdir(PWA):
    shutil.rmtree(PWA)
os.makedirs(os.path.join(PWA, 'icons'))
for fn in ('index.html', 'manifest.webmanifest', 'sw.js'):
    shutil.copyfile(os.path.join(WWW, fn), os.path.join(PWA, fn))
for fn in os.listdir(os.path.join(WWW, 'icons')):
    shutil.copyfile(os.path.join(WWW, 'icons', fn), os.path.join(PWA, 'icons', fn))
ios_src = os.path.join(HERE, 'app', 'ios-splash')
if os.path.isdir(ios_src):
    os.makedirs(os.path.join(PWA, 'splash'))
    for fn in os.listdir(ios_src):
        shutil.copyfile(os.path.join(ios_src, fn), os.path.join(PWA, 'splash', fn))
print('pwa dir built: %s' % PWA)

print('app www built: index.html %.2f MB, sw cache ver %s' % (len(html.encode('utf-8')) / 1048576, ver))
