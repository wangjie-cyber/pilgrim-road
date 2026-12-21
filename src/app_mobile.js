/* ============================================================
   APP shell — PWA / Capacitor mobile glue (injected into bundle)
   ============================================================ */
(function () {
  const isCap = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const isHttp = /^https?:$/.test(location.protocol);
  function plug(name) { try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null; } catch (e) { return null; } }
  function safe(fn) { try { fn(); } catch (e) {} }

  /* 1) service worker (PWA only; the native shell is already offline) */
  if (!isCap && isHttp && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }

  /* 2) native shell: status bar / splash / back button / haptics */
  if (isCap) {
    safe(() => {
      const sb = plug('StatusBar');
      if (sb) {
        if (sb.setStyle) sb.setStyle({ style: 'DARK' }).catch(() => {});
        if (sb.setBackgroundColor) sb.setBackgroundColor({ color: '#05060c' }).catch(() => {});
      }
    });
    safe(() => { const sp = plug('SplashScreen'); if (sp && sp.hide) setTimeout(() => sp.hide().catch(() => {}), 400); });
    safe(() => {
      const app = plug('App');
      if (app && app.addListener) {
        app.addListener('backButton', () => {
          try {
            if (S && S.modal) { finishModal(); return; }
            if (UI && UI.helpOpen) { UI.closeHelp && UI.closeHelp(); return; }
            if (UI && UI.drawer) { UI.closeDrawer && UI.closeDrawer(); return; }
            if (document.body.classList.contains('intro-open')) return;
            if (S && S.traveling) { S.traveling = false; UI.updateTravelButton && UI.updateTravelButton(); save(); return; }
            if (app.exitApp) app.exitApp();
          } catch (e) { try { app.exitApp && app.exitApp(); } catch (e2) {} }
        });
        app.addListener('appStateChange', (st) => {
          if (st && st.isActive === false) safe(() => { if (S && S.traveling) { S.traveling = false; UI.updateTravelButton && UI.updateTravelButton(); save(); } });
        });
      }
    });
    /* light haptic on primary taps */
    document.addEventListener('pointerdown', (e) => {
      safe(() => {
        const t = e.target && e.target.closest ? e.target.closest('.npc-choice, #npcDGo, #npcDAsk, .btn-primary, #atlas3dBar button, #bookClaim, .follow-talk, .model3d-actions button') : null;
        if (!t) return;
        const h = plug('Haptics');
        if (h && h.impact) h.impact({ style: 'LIGHT' }).catch(() => {});
      });
    }, { passive: true });
  }

  /* 3) auto-pause when the app goes to background (web + native) */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) safe(() => { if (S && S.traveling) { S.traveling = false; UI.updateTravelButton && UI.updateTravelButton(); save(); } });
  });

  /* 4) zoom / long-press guards */
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); }, { passive: false });

  /* 5) install prompt: Android/Chrome -> native prompt; iOS Safari -> "add to home screen" guide */
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = (window.navigator.standalone === true) || !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  const iosWeb = isIOS && !isCap && isHttp && !isStandalone;
  let deferredPrompt = null;
  function refreshInstallBtn() {
    let b = document.getElementById('pwaInstallBtn');
    const mode = iosWeb ? 'ios' : ((isIOS || isStandalone) ? '' : (deferredPrompt ? 'prompt' : ''));
    if (!mode) { if (b) b.classList.remove('show'); return; }
    if (!b) {
      b = document.createElement('button');
      b.id = 'pwaInstallBtn'; b.type = 'button';
      document.body.appendChild(b);
      b.onclick = async () => {
        if (iosWeb) {
          safe(() => { if (typeof AtlasUI !== 'undefined' && AtlasUI.openIosInstall) AtlasUI.openIosInstall(); });
        } else if (deferredPrompt) {
          try { const p = deferredPrompt; deferredPrompt = null; b.classList.remove('show'); if (p && p.prompt) await p.prompt(); } catch (e) {}
        }
      };
    }
    b.textContent = mode === 'ios' ? '⬇ 添加到主屏幕' : '⬇ 安装到桌面';
    if (S && !S.modal) b.classList.add('show');
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; setTimeout(refreshInstallBtn, 600); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; refreshInstallBtn(); safe(() => toast('已安装到桌面', '下次从桌面图标直接进入朝圣', 'cyan')); });
  setInterval(refreshInstallBtn, 4000);

  /* 6) adaptive resolution: drop pixel ratio on slow devices so 3D stays smooth on mid-range phones */
  (function adaptive() {
    let slow = 0, fast = 0, last = performance.now(), acc = 0, n = 0;
    const maxRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    let ratio = maxRatio;
    function tick(now) {
      const dt = now - last; last = now;
      if (dt > 0 && dt < 400) { acc += dt; n++; }
      if (n >= 45) {
        const avg = acc / n; acc = 0; n = 0;
        try {
          const r = (typeof Atlas3D !== 'undefined' && Atlas3D._dbg && Atlas3D._dbg.renderer) || null;
          if (r && document.visibilityState === 'visible' && Atlas3D.isOn && Atlas3D.isOn()) {
            if (avg > 42) { slow++; fast = 0; } else if (avg < 24) { fast++; slow = 0; } else { slow = 0; fast = 0; }
            if (slow >= 2 && ratio > 0.72) { ratio = Math.max(0.72, ratio - 0.25); r.setPixelRatio(ratio); slow = 0; }
            else if (fast >= 6 && ratio < maxRatio) { ratio = Math.min(maxRatio, ratio + 0.15); r.setPixelRatio(ratio); fast = 0; }
          }
        } catch (e) {}
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();
})();
