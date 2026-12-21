/* ============================================================
   ATLAS UI — 模型工坊 / 赛博转经 / 远征榜 / 3D 明信片 / 今日路签
   在既有 UI 之上做扩展，不改动原游戏逻辑。
   ============================================================ */
const AtlasUI = (() => {
  const GROUPS = ['人物', '坐骑', '营地', '圣物', '路人', '路边', '地标', '神山'];
  const ITEMS = [
    { id: 'pilgrim', no: '01', name: '朝圣者', en: 'PILGRIM', group: '人物', desc: '斗笠、羊毛斗篷、背包与一盏酥油灯。腿与手臂各有独立枢轴，走起来真的会迈步，坐上任何坐骑都会换姿势。' },
    { id: 'companion', no: '02', name: '同行者', en: 'COMPANION', group: '人物', desc: '兜帽、围巾、手持转经筒。队伍里每位同行者都是它的克隆，围巾会按队员颜色重新染色，最多同时出现 5 位。' },
    { id: 'horse', no: '03', name: '马', en: 'HORSE', group: '坐骑', desc: '栗色马，红鞍与行囊。四条腿是独立枢轴，跑起来前后交替摆动；骑上它，日行 60 公里。' },
    { id: 'yak', no: '04', name: '牦牛', en: 'YAK', group: '坐骑', desc: '高原上的黑牦牛：白角、红穗、铜铃。高原与雪线地貌里，它会出现在路边低头吃草。' },
    { id: 'bike', no: '05', name: '自行车', en: 'BICYCLE', group: '坐骑', desc: '车架、前叉、驮包、车把包与一面小旗。前后轮独立旋转，16 km/h。' },
    { id: 'oxcart', no: '06', name: '牛车', en: 'OX CART', group: '坐骑', desc: '牛在前、车在后，装着麻袋、木箱、木桶与油布卷。慢，但稳——3.6 km/h，车上能装下整个家。' },
    { id: 'trike', no: '07', name: '三轮车', en: 'TRICYCLE', group: '坐骑', desc: '红色铁皮棚的三轮货车，棚顶有帆布、货箱里堆着补给。20 km/h，是六种走法里最快的一种。' },
    { id: 'tractor', no: '08', name: '拖拉机', en: 'TRACTOR', group: '坐骑', desc: '红色拖拉机：大后轮、小前轮、排气管、驾驶棚与方向盘。25 km/h，也是六种走法里最吵的一种。' },
    { id: 'camp', no: '09', name: '大本营', en: 'BASE CAMP', group: '营地', desc: '帐篷、篝火、经幡、补给箱、灯柱与队旗。436 座城市各有一个，每到一个城市就重新扎营。' },
    { id: 'truck', no: '10', name: '工具车', en: 'SUPPLY TRUCK', group: '营地', desc: '队伍满 3 人自动随行的六轮补给车：货箱、备胎、车顶行李、车灯与一面旗。' },
    { id: 'prayerwheel', no: '11', name: '转经筒', en: 'PRAYER WHEEL', group: '圣物', desc: '金色筒身、红色箍带、青色经文环、垂链与配重。点一下就能转：转一圈，福报 +1。' },
    { id: 'manistone', no: '12', name: '玛尼堆', en: 'MANI STONES', group: '圣物', desc: '叠起来的七块石头，顶上插着四面经幡。路边每 50 米左右就能遇见一座。' },
    { id: 'stele', no: '13', name: '里程碑', en: 'MILESTONE', group: '圣物', desc: '冈仁波齐脚下的终点石碑：三级基座、金色刻字、两盏灯龛与两侧经幡。抵达时出现在路中央。' },
    { id: 'lanternpost', no: '14', name: '灯柱', en: 'LANTERN POST', group: '路边', desc: '木灯柱与暖黄灯罩。夜里它们沿着公路一盏一盏亮起来，是这条路上最像家的东西。' },
    { id: 'pine', no: '15', name: '松树', en: 'PINE', group: '路边', desc: '四层锥形松树。山地与丘陵路边成片出现，用 InstancedMesh 批量绘制，几十棵只占几次 draw call。' },
    { id: 'rock', no: '16', name: '岩石', en: 'ROCK', group: '路边', desc: '三块低模岩石。戈壁与雪线的主要“植被”，也是路边最便宜的风景。' },
    { id: 'potala', no: '17', name: '布达拉宫', en: 'POTALA PALACE', group: '地标', desc: '拉萨地标：红山、白宫、红宫、金顶、窗列与阶梯。抵达拉萨大本营时，它出现在路边。' },
    { id: 'gate', no: '18', name: '城楼', en: 'CITY GATE', group: '地标', desc: '北京地标：红墙、白石基座、门洞、双层金瓦檐、灯笼与旌旗。' },
    { id: 'minaret', no: '19', name: '宣礼塔', en: 'MINARET', group: '地标', desc: '喀什地标：土黄拱门、蓝穹顶、宣礼塔、阳台护栏与集市灯。' },
    { id: 'lighthouse', no: '20', name: '灯塔', en: 'LIGHTHOUSE', group: '地标', desc: '三亚地标：红白条纹灯塔、海面、礁石、灯室与两棵椰子树。' },
    { id: 'kailash', no: '21', name: '冈仁波齐', en: 'MOUNT KAILASH', group: '神山', desc: '终点神山：阶梯状金字塔山体、雪冠与横向岩层，山脚挂着经幡。越靠近终点，它在天际线里越清晰。' },
    { id: 'npc_kneeler', no: '22', name: '磕长头的老人', en: 'THE PROSTRATOR', group: '路人', desc: '等身长头：红围裙、手板、护膝，额头有一块磨白的茧。路边遇见他，停下来听一句。' },
    { id: 'npc_blindman', no: '23', name: '盲人琴师', en: 'THE BLIND FIDDLER', group: '路人', desc: '坐在木箱上拉二胡，墨镜、灰发，面前一只铁皮盒。' },
    { id: 'npc_dog', no: '24', name: '瘸腿的流浪狗', en: 'THE THREE-LEGGED DOG', group: '路人', desc: '三条腿坐着，后腿缠着绷带，脖子上一只旧项圈。' },
    { id: 'npc_oldwoman', no: '25', name: '转经的老阿妈', en: 'THE OLD PRAYER', group: '路人', desc: '红头巾、长裙、背篓，手里握着一只金色手摇转经筒。' },
    { id: 'npc_student', no: '26', name: '骑行的学生', en: 'THE CYCLING STUDENT', group: '路人', desc: '白头盔、橙色书包，身旁是一辆车链断掉的山地车。' },
    { id: 'npc_tourist', no: '27', name: '高反的游客', en: 'THE ALTITUDE SICK', group: '路人', desc: '裹着橙色冲锋衣坐在背包上，蓝色毛线帽，氧气瓶和面罩。' },
    { id: 'npc_monk', no: '28', name: '赛博僧侣', en: 'THE CYBER MONK', group: '路人', desc: '银灰机械头颅、青色眼灯、胸口发光核心，背后太阳能板碎了半边。' },
    { id: 'npc_child', no: '29', name: '卖手串的孩子', en: 'THE BRACELET KID', group: '路人', desc: '黄色小棉袄、锅盖头，双手举着一盘塑料“菩提”手串。' },
    { id: 'npc_keeper', no: '30', name: '守路工', en: 'THE ROAD KEEPER', group: '路人', desc: '橙色反光背心、蓝帽子，手握铁锹，身旁一只锥桶。' },
    { id: 'npc_family', no: '31', name: '朝圣的一家人', en: 'THE PILGRIM FAMILY', group: '路人', desc: '母亲背着发烧的婴儿，父亲提着最后半壶水。' },
    { id: 'npc_photographer', no: '32', name: '等金山的摄影者', en: 'THE GOLDEN HOUR', group: '路人', desc: '三脚架、相机、毛线帽，跪在路边等一场日照金山。' },
    { id: 'npc_returner', no: '33', name: '还愿的男人', en: 'THE VOW RETURNER', group: '路人', desc: '青绿外套、红毛线帽，手腕系着红绳，手里捧着哈达。' },
    { id: 'npc_teacher', no: '34', name: '乡小的老师', en: 'THE TEACHER', group: '路人', desc: '发髻、眼镜、绿长裙，抱着一摞课本，肩上挎着旧书包。' },
    { id: 'npc_courier', no: '35', name: '送药的骑手', en: 'THE MEDICINE COURIER', group: '路人', desc: '黄色头盔、青色工服，电动车后座绑着带白十字的保温药箱。' },
  ];
  const ITEM = {};
  ITEMS.forEach(it => { ITEM[it.id] = it; });

  let galleryView = null, prayerView = null, prayerRAF = 0, prayerState = null;
  let lastSpinAt = 0, floatLayer = null;
  let boardData = null;
  const params = new URLSearchParams(location.search);

  /* ============================================================
     Mini 3D viewer (gallery turntable + prayer wheel)
     ============================================================ */
  const Viewer = (() => {
    const tplCache = {};
    function tpl(id) {
      if (!tplCache[id]) tplCache[id] = AtlasGLB.build(ATLAS_GLB[id]);
      return tplCache[id];
    }
    function create(host, opts) {
      const o = opts || {};
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setClearColor(0x000000, 0);
      const canvas = renderer.domElement;
      canvas.className = 'atlas-viewer-canvas';
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
      scene.add(new THREE.HemisphereLight('#d4e4ff', '#1b2334', 1.25));
      const key = new THREE.DirectionalLight('#fff1dc', 2.7);
      key.position.set(4.5, 8.5, 6.5);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      const sc = key.shadow.camera; sc.left = -5.5; sc.right = 5.5; sc.top = 5.5; sc.bottom = -5.5; sc.near = 1; sc.far = 32;
      key.shadow.bias = -0.0008;
      scene.add(key);
      const rim = new THREE.DirectionalLight('#5fe6ff', 1.6); rim.position.set(-6, 3.5, -5.5); scene.add(rim);
      const fill = new THREE.DirectionalLight('#ff9ed0', 0.55); fill.position.set(-4, 2.2, 6); scene.add(fill);

      // pedestal
      const ped = new THREE.Group(); scene.add(ped);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.24, 0.16, 48), new THREE.MeshStandardMaterial({ color: '#101a26', roughness: 0.55, metalness: 0.4 }));
      disc.position.y = -0.08; disc.receiveShadow = true; ped.add(disc);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.06, 0.022, 6, 72), new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0.8 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; ped.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.012, 5, 60), new THREE.MeshBasicMaterial({ color: '#66f0ff', transparent: true, opacity: 0.4 }));
      ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.015; ped.add(ring2);

      const pivot = new THREE.Group(); scene.add(pivot);
      const state = { yaw: 0.5, pitch: 0.24, dist: 6.6, tYaw: 0.5, tPitch: 0.24, tDist: 6.6, auto: true, wire: false, group: null, mats: [], raf: 0, last: 0, dragging: false, lx: 0, ly: 0, moved: 0, alive: true, height: 3 };

      function select(id) {
        if (state.group) { pivot.remove(state.group); state.group = null; state.mats = []; }
        const g = AtlasGLB.clone(tpl(id));
        g.traverse(x => {
          if (x.isMesh) {
            x.material = x.material.clone();
            x.castShadow = true; x.receiveShadow = true;
            state.mats.push(x.material);
            x.material.wireframe = state.wire;
          }
        });
        const box = new THREE.Box3().setFromObject(g);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxD = Math.max(size.x, size.y, size.z, 0.001);
        const s = 3.05 / maxD;
        g.scale.setScalar(s);
        g.position.set(-center.x * s, -box.min.y * s + 0.02, -center.z * s);
        state.height = size.y * s;
        pivot.add(g);
        state.group = g;
        state.yaw = state.tYaw = (o.frontYaw == null ? 0.5 : o.frontYaw);
        state.tPitch = o.pitch == null ? 0.22 : o.pitch;
        state.tDist = Math.max(5.6, 4.6 + maxD * s * 1.05);
        return g;
      }

      function resize() {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
      }

      function loop(now) {
        if (!state.alive) return;
        const dt = Math.min(0.06, (now - (state.last || now)) / 1000);
        state.last = now;
        resize();
        if (state.auto && !state.dragging) state.yaw += dt * 0.55;
        state.yaw += (state.tYaw - state.yaw) * Math.min(1, dt * 9);
        state.pitch += (state.tPitch - state.pitch) * Math.min(1, dt * 9);
        state.dist += (state.tDist - state.dist) * Math.min(1, dt * 7);
        pivot.rotation.y = state.yaw;
        const cy = Math.cos(state.pitch), sy = Math.sin(state.pitch);
        camera.position.set(Math.sin(0.0) * cy * state.dist, 1.15 + sy * state.dist, cy * state.dist);
        camera.lookAt(0, 0.42 + state.height * 0.44, 0);
        if (o.onFrame) o.onFrame(dt, state);
        renderer.render(scene, camera);
        state.raf = requestAnimationFrame(loop);
      }

      canvas.addEventListener('pointerdown', e => {
        state.dragging = true; state.lx = e.clientX; state.ly = e.clientY; state.moved = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      });
      canvas.addEventListener('pointermove', e => {
        if (!state.dragging) return;
        const dx = e.clientX - state.lx, dy = e.clientY - state.ly;
        state.lx = e.clientX; state.ly = e.clientY;
        state.moved += Math.abs(dx) + Math.abs(dy);
        state.tYaw += dx * 0.008;
        state.tPitch = Math.max(-0.05, Math.min(1.05, state.tPitch - dy * 0.005));
      });
      const up = e => {
        const wasDrag = state.dragging && state.moved >= 6;
        state.dragging = false;
        if (!wasDrag && o.onPick) o.onPick(e, state);
      };
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', () => { state.dragging = false; });
      canvas.addEventListener('wheel', e => {
        e.preventDefault();
        state.tDist = Math.max(3.6, Math.min(14, state.tDist * (1 + e.deltaY * 0.0012)));
      }, { passive: false });

      state.raf = requestAnimationFrame(loop);
      return {
        select, state,
        setAuto(b) { state.auto = !!b; },
        isAuto() { return state.auto; },
        setWire(b) {
          state.wire = !!b;
          state.mats.forEach(m => { m.wireframe = state.wire; });
        },
        isWire() { return state.wire; },
        reset() { state.tYaw = 0.5; state.tPitch = 0.22; state.tDist = 7.8; },
        dispose() {
          state.alive = false; cancelAnimationFrame(state.raf);
          try { renderer.dispose(); } catch (e) {}
          if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        },
      };
    }
    return { create };
  })();

  /* ============================================================
     Gallery (workshop v2)
     ============================================================ */
  function galleryHtml() {
    const first = ITEMS[0];
    const totalN = ITEMS.length;
    const totalKb = Math.round(ITEMS.reduce((s, i) => s + ((ATLAS_META[i.id] || {}).bytes || 0), 0) / 1024);
    const groupsHtml = GROUPS.map(gr => {
      const list = ITEMS.filter(i => i.group === gr);
      if (!list.length) return '';
      return `<div class="g3-group"><span>${gr}</span><i>${list.length}</i></div>` + list.map((m, i) => {
        const meta = ATLAS_META[m.id] || {};
        return `<button class="model3d-item ${m.id === first.id ? 'on' : ''}" data-model="${m.id}"><em>${m.no}</em><b>${escHtml(m.name)}</b><span>${m.en} · ${meta.tris || 0}△</span></button>`;
      }).join('');
    }).join('');
    return `<div class="overlay gallery-overlay" id="modalOverlay">
      <div class="gallery-shell">
        <div class="map-head">
          <div class="map-head-title"><span>MODEL ATELIER · BLENDER 4.2 LTS → GLB</span><h2>朝圣者之路 · 3D 模型工坊</h2></div>
          <div class="map-head-actions"><span class="model3d-count">${totalN} MODELS · ${totalKb} KB · 内嵌离线</span><button class="map-close" id="galleryClose" aria-label="关闭">×</button></div>
        </div>
        <div class="gallery-3d">
          <div class="model3d-host" id="model3dHost">
            <div class="model3d-badge">LIVE 3D · BLENDER 建模 · 可下载 GLB</div>
            <div class="g3-stage-hint">拖动旋转 · 滚轮缩放 · 双击复位</div>
            <div class="model3d-watermark">CYBER PILGRIMAGE / MODEL ATELIER / BLENDER 4.2 LTS / 2026</div>
          </div>
          <aside class="model3d-panel">
            <div class="model3d-crumb">MODEL <b id="model3dIndex">${first.no}</b><em>/ ${totalN}</em> · <span id="model3dGroup">${first.group}</span></div>
            <h3 id="model3dName">${escHtml(first.name)}</h3>
            <div class="model3d-en" id="model3dEn">${first.en}</div>
            <p class="model3d-desc" id="model3dDesc">${escHtml(first.desc)}</p>
            <div class="g3-stats">
              <span><b id="model3dTris">${(ATLAS_META[first.id] || {}).tris || 0}</b> 三角面</span>
              <span><b id="model3dKb">${Math.round(((ATLAS_META[first.id] || {}).bytes || 0) / 1024)}</b> KB</span>
              <span><b>Blender</b> 4.2 LTS</span>
            </div>
            <div class="model3d-actions">
              <button id="model3dPlace" class="gold">放进 3D 实景</button>
              <button id="model3dDownload">下载 GLB</button>
            </div>
            <div class="model3d-actions">
              <button class="on" id="model3dAuto">自动旋转</button>
              <button id="model3dWire">线框</button>
              <button id="model3dReset">复位</button>
            </div>
            <div class="model3d-list g3-list" id="model3dList">${groupsHtml}</div>
            <p class="model3d-hint">模型全部由 <b>Blender 4.2 LTS</b> 的 Python 脚本逐件建模、倒角、配色并导出 GLB，内嵌在单文件里：离线可用、可下载、可二创（MIT）。<br>当前浏览器实时渲染 · Three.js r160</p>
          </aside>
        </div>
        <p class="gallery-foot">${totalN} 件低模：人物、6 种坐骑、营地与工具车、圣物、路边植被、4 座城市地标、终点神山，以及 14 位路上会遇到的路人。它们不是摆设——主场景里的朝圣者、坐骑、同行者、工具车、大本营、地标、玛尼堆、神山与路边 NPC，用的就是这一套 GLB。</p>
      </div>
    </div>`;
  }

  function bindGallery() {
    const close = document.getElementById('galleryClose');
    if (close) close.onclick = () => finishModal();
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) finishModal(); };
    stopGallery();
    const host = document.getElementById('model3dHost');
    if (!host) return;
    if (Atlas3D.failed) {
      host.innerHTML = '<div class="model3d-error">当前浏览器没有可用的 WebGL，无法预览 3D 模型。<br>请用 Chrome / Edge 打开，并在设置里开启硬件加速。</div>';
      return;
    }
    let current = 'pilgrim';
    const view = Viewer.create(host, {
      onPick: (e, st) => {
        // click (not drag): cycle to next model for fun
        const idx = ITEMS.findIndex(x => x.id === current);
        pick(ITEMS[(idx + 1) % ITEMS.length].id);
      },
    });
    galleryView = view;
    const applyInfo = item => {
      const meta = ATLAS_META[item.id] || {};
      const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      set('model3dIndex', item.no); set('model3dGroup', item.group); set('model3dName', item.name);
      set('model3dEn', item.en); set('model3dDesc', item.desc);
      set('model3dTris', meta.tris || 0); set('model3dKb', Math.round((meta.bytes || 0) / 1024));
      document.querySelectorAll('#model3dList [data-model]').forEach(b => b.classList.toggle('on', b.dataset.model === item.id));
    };
    const pick = id => {
      current = id;
      const item = ITEM[id];
      if (!item) return;
      view.select(id);
      view.setWire(false);
      const wb = document.getElementById('model3dWire'); if (wb) { wb.classList.remove('on'); wb.textContent = '线框'; }
      applyInfo(item);
    };
    view.select('pilgrim');
    document.querySelectorAll('#model3dList [data-model]').forEach(b => {
      b.onclick = () => { pick(b.dataset.model); if (typeof Sound !== 'undefined') Sound.bell(480); };
    });
    const ab = document.getElementById('model3dAuto');
    const wb = document.getElementById('model3dWire');
    const rb = document.getElementById('model3dReset');
    if (ab) ab.onclick = () => {
      const on = !view.isAuto();
      view.setAuto(on); ab.classList.toggle('on', on); ab.textContent = on ? '自动旋转' : '已暂停';
    };
    if (wb) wb.onclick = () => {
      const on = !view.isWire();
      view.setWire(on); wb.classList.toggle('on', on); wb.textContent = on ? '线框模式' : '线框';
    };
    if (rb) rb.onclick = () => { view.reset(); view.setWire(false); if (wb) { wb.classList.remove('on'); wb.textContent = '线框'; } };
    const pb = document.getElementById('model3dPlace');
    if (pb) pb.onclick = () => {
      if (!S) return;
      finishModal();
      const ok = Atlas3D.setOn(true);
      if (!ok) { toast('无法进入 3D', '当前浏览器不支持 WebGL', 'amber'); return; }
      S.settings.view3d = true; save();
      Atlas3D.showcase(current);
      update3DBtn();
      toast('放进 3D 实景', `${ITEM[current].name} 已经站在路边，转过去看看`, 'cyan');
    };
    const db = document.getElementById('model3dDownload');
    if (db) db.onclick = () => downloadGLB(current);
  }

  function stopGallery() {
    if (galleryView) { try { galleryView.dispose(); } catch (e) {} galleryView = null; }
    stopPrayerView();
  }

  function downloadGLB(id) {
    try {
      const bin = atob(ATLAS_GLB[id]);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const blob = new Blob([u8], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `atlas-${id}.glb`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('已下载', `atlas-${id}.glb · 可拖进 Blender / three.js 继续改`, 'cyan');
    } catch (e) { toast('下载失败', '浏览器阻止了下载', 'amber'); }
  }

  /* ============================================================
     Prayer wheel modal — 赛博转经
     ============================================================ */
  function prayerHtml() {
    const spins = (S.flags && S.flags.prayerSpins) || 0;
    return `<div class="overlay" id="modalOverlay">
      <div class="modal prayer-modal">
        <button class="modal-close" id="prayerClose" aria-label="回到路上">×</button>
        <div class="modal-kicker">CYBER KORA · 赛博转经</div>
        <h2 class="modal-title">转一圈，功德 +1</h2>
        <div class="prayer-stage" id="prayerStage">
          <div class="prayer-host" id="prayerHost"></div>
          <div class="prayer-float-root" id="prayerFloatRoot"></div>
        </div>
        <div class="prayer-count"><b id="prayerCount">${spins}</b><span>圈 · 累计福报 <i id="prayerBless">${Math.round(S.blessing)}</i></span></div>
        <div class="modal-body prayer-desc">点一下转经筒（或点下面的按钮），它就转起来。每转一圈，福报 +1；转经筒道具、立愿与队伍加成照样生效。转满 <b>108</b> 圈，会有一份小小的圆满。</div>
        <div class="modal-foot prayer-foot">
          <button class="btn-line" id="prayerShare">复制战绩</button>
          <button class="btn-line" id="prayerClose2">回到路上</button>
          <button class="btn-primary" id="prayerSpinBtn">转一圈 · 功德 +1</button>
        </div>
        <div class="modal-hint prayer-hint">转经不加速路，只让心慢下来。</div>
      </div>
    </div>`;
  }

  function bindPrayer() {
    const close = () => finishModal();
    const c1 = document.getElementById('prayerClose'), c2 = document.getElementById('prayerClose2');
    if (c1) c1.onclick = close; if (c2) c2.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
    stopPrayerView();
    const host = document.getElementById('prayerHost');
    if (!host || Atlas3D.failed) {
      if (host) host.innerHTML = '<div class="model3d-error">当前浏览器没有可用的 WebGL，无法转动 3D 转经筒。</div>';
      return;
    }
    prayerState = { vel: 0, angle: 0, comboT: 0, combo: 0, spins: 0 };
    const view = Viewer.create(host, {
      frontYaw: 0.6, pitch: 0.2,
      onFrame: (dt, st) => {
        const ps = prayerState;
        if (!ps) return;
        const g = st.group;
        const drum = g && g.userData.nodes ? g.userData.nodes.Drum : null;
        if (drum) {
          ps.vel += (1.15 - ps.vel) * Math.min(1, dt * 1.2);
          ps.angle += ps.vel * dt;
          drum.rotation.y = ps.angle;
          const chain = drum.userData && drum.userData.nodes ? drum.userData.nodes.Chain : null;
          if (chain) chain.rotation.y = Math.sin(ps.angle * 1.0) * 0.12;
        }
        ps.comboT = Math.max(0, ps.comboT - dt);
        if (ps.comboT <= 0) ps.combo = 0;
      },
      onPick: () => { doSpin(); },
    });
    prayerView = view;
    view.select('prayerwheel');
    const btn = document.getElementById('prayerSpinBtn');
    if (btn) btn.onclick = () => doSpin();
    const sh = document.getElementById('prayerShare');
    if (sh) sh.onclick = () => {
      const spins = (S.flags && S.flags.prayerSpins) || 0;
      const text = `我在《朝圣者之路》里转了 ${spins} 圈赛博转经筒，攒了 ${Math.round(S.blessing)} 点福报。\n从${S.start.name}到冈仁波齐还有 ${fmt0(Math.max(0, S.totalKm - S.km))} 公里。\n「转经不加速路，只让心慢下来。」`;
      copyText(text, '转经战绩已复制');
    };
  }

  function stopPrayerView() {
    if (prayerView) { try { prayerView.dispose(); } catch (e) {} prayerView = null; }
    prayerState = null;
  }

  function doSpin() {
    if (!S || !S.modal || S.modal.kind !== 'atlas-prayer') return;
    const now = performance.now();
    if (now - lastSpinAt < 260) return;
    lastSpinAt = now;
    const ps = prayerState;
    if (ps) { ps.vel = Math.min(14, ps.vel + 9.5); ps.combo = ps.comboT > 0 ? ps.combo + 1 : 1; ps.comboT = 1.6; }
    onWheelSpin(null, false);
  }

  function onWheelSpin(point, fromScene) {
    if (!S) return;
    const now = performance.now();
    if (fromScene && now - lastSpinAt < 260) return;
    lastSpinAt = now;
    const add = gainBless(1);
    S.flags.prayerSpins = ((S.flags && S.flags.prayerSpins) || 0) + 1;
    const spins = S.flags.prayerSpins;
    if (typeof Sound !== 'undefined') Sound.bell(520 + (spins % 8) * 34);
    floatText(`+${add} 福报`, point, fromScene);
    const cnt = document.getElementById('prayerCount');
    const bls = document.getElementById('prayerBless');
    if (cnt) cnt.textContent = spins;
    if (bls) bls.textContent = Math.round(S.blessing);
    if (spins > 0 && spins % 108 === 0) {
      gainBless(12);
      toast('功德圆满', `转满 ${spins} 圈 · 额外福报 +12`, 'amber');
      addLog(`转经 ${spins} 圈 · 功德圆满`, 'note');
    } else if (spins % 10 === 0) {
      toast('转经', `第 ${spins} 圈 · 福报 ${Math.round(S.blessing)}`, 'amber');
    }
    UI.renderHUD();
    save();
  }

  function floatText(text, point, fromScene) {
    if (!floatLayer) {
      floatLayer = document.createElement('div');
      floatLayer.className = 'atlas-float-layer';
      document.body.appendChild(floatLayer);
    }
    const el = document.createElement('div');
    el.className = 'atlas-float';
    el.textContent = text;
    let x = window.innerWidth / 2, y = window.innerHeight * 0.42;
    if (fromScene && point) {
      // project world point with the live camera if available
      try {
        const cam = window.__atlasCam;
        if (cam) {
          const v = point.clone().project(cam);
          x = (v.x * 0.5 + 0.5) * window.innerWidth;
          y = (-v.y * 0.5 + 0.5) * window.innerHeight;
        }
      } catch (e) {}
    } else {
      const host = document.getElementById('prayerHost');
      if (host) { const r = host.getBoundingClientRect(); x = r.left + r.width / 2 + (Math.random() - 0.5) * 80; y = r.top + r.height * 0.38; }
    }
    el.style.left = x + 'px'; el.style.top = y + 'px';
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  function openPrayer() {
    if (!S) return;
    if (S.modal) return;
    S.modal = { kind: 'atlas-prayer', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }

  /* ============================================================
     City distance leaderboard — 远征榜
     ============================================================ */
  function computeBoard() {
    if (boardData) return boardData;
    const list = CITIES.map(c => ({ name: c[0], prov: c[1], km: hav(c[3], c[2], CFG.DEST.lat, CFG.DEST.lon), alt: c[4] }));
    list.sort((a, b) => b.km - a.km);
    const rank = {};
    list.forEach((x, i) => { rank[x.name] = i + 1; });
    boardData = { list, rank, total: list.length };
    return boardData;
  }

  function boardHtml() {
    const b = computeBoard();
    const mine = S.start.name;
    const my = b.list.find(x => x.name === mine) || { name: mine, prov: S.start.prov, km: S.totalKm };
    const myRank = b.rank[mine] || 1;
    const pct = Math.max(1, Math.round((1 - (myRank - 1) / b.total) * 100));
    const top = b.list.slice(0, 12);
    const maxKm = top[0].km;
    const nearest = b.list.slice(-5).reverse();
    const days = Math.round(my.km / 36);
    const row = (x, i) => {
      const isMine = x.name === mine;
      const w = Math.max(4, Math.round(x.km / maxKm * 100));
      return `<div class="board-row ${isMine ? 'mine' : ''}">
        <span class="board-rank">${String(i + 1).padStart(2, '0')}</span>
        <span class="board-city">${escHtml(x.name)}<em>${x.prov || ''}</em></span>
        <span class="board-bar"><i style="width:${w}%"></i></span>
        <span class="board-km">${fmt0(x.km)}<em>km</em></span>
      </div>`;
    };
    return `<div class="overlay" id="modalOverlay">
      <div class="modal board-modal">
        <button class="modal-close" id="boardClose" aria-label="关闭">×</button>
        <div class="modal-kicker">EXPEDITION BOARD · 全国 436 城</div>
        <h2 class="modal-title">你的城市，离冈仁波齐有多远？</h2>
        <div class="board-mine">
          <div class="board-mine-main">
            <span>你的起点</span>
            <b>${escHtml(my.name)}${my.prov ? '<em>' + escHtml(my.prov) + '</em>' : ''}</b>
            <strong>${fmt0(my.km)} <i>KM</i></strong>
          </div>
          <div class="board-mine-stats">
            <div><b>第 ${myRank} 远</b><span>全国 ${b.total} 城</span></div>
            <div><b>超过 ${pct}%</b><span>的城市</span></div>
            <div><b>约 ${days} 天</b><span>徒步 36 km/日</span></div>
          </div>
        </div>
        <div class="board-cols">
          <div class="board-list">
            <div class="board-head"><span>最远的 12 座城</span><em>THE FARTHEST</em></div>
            ${top.map((x, i) => row(x, i)).join('')}
          </div>
          <div class="board-side">
            <div class="board-head"><span>离神山最近的 5 座城</span><em>THE NEAREST</em></div>
            ${nearest.map((x, i) => `<div class="board-mini ${x.name === mine ? 'mine' : ''}"><b>${escHtml(x.name)}</b><span>${fmt0(x.km)} km</span></div>`).join('')}
            <p class="board-note">距离按大圆航线计算，不是公路里程；真实公路会更长。你的家乡排第几，发出去问问朋友。</p>
          </div>
        </div>
        <div class="modal-foot">
          <span class="modal-hint">山在同一个地方，只是每个人的路不一样长。</span>
          <button class="btn-line" id="boardCopy">复制挑战文案</button>
          <button class="btn-primary" id="boardGo">继续走</button>
        </div>
      </div>
    </div>`;
  }

  function boardShareText() {
    const b = computeBoard();
    const mine = S.start.name;
    const my = b.list.find(x => x.name === mine) || { km: S.totalKm };
    const rank = b.rank[mine] || 1;
    const pct = Math.max(1, Math.round((1 - (rank - 1) / b.total) * 100));
    return `《朝圣者之路》远征榜：我从${mine}出发，到冈仁波齐 ${fmt0(my.km)} 公里，全国 ${b.total} 座城里排第 ${rank} 远（超过 ${pct}% 的城市），徒步要走约 ${Math.round(my.km / 36)} 天。\n你的城市排第几？`;
  }

  function bindBoard() {
    const close = () => finishModal();
    const c = document.getElementById('boardClose'), go = document.getElementById('boardGo');
    if (c) c.onclick = close; if (go) go.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
    const cp = document.getElementById('boardCopy');
    if (cp) cp.onclick = () => copyText(boardShareText(), '挑战文案已复制');
  }

  function openBoard() {
    if (!S) return;
    if (S.modal) return;
    S.modal = { kind: 'atlas-board', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }

  /* ============================================================
     3D postcard
     ============================================================ */
  function loadImg(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }

  async function makePostcard3DAsync() {
    if (!S) return null;
    let shot = null;
    if (Atlas3D.ready) {
      if (!Atlas3D.isOn()) { Atlas3D.setOn(true); Atlas3D.render(0.016); Atlas3D.render(0.016); shot = Atlas3D.snapshot(true); Atlas3D.setOn(false); }
      else { shot = Atlas3D.snapshot(true); }
    }
    const Wc = 1080, Hc = 1350;
    const cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc;
    const c = cv.getContext('2d');
    const bg = c.createLinearGradient(0, 0, Wc * 0.2, Hc);
    bg.addColorStop(0, '#070a14'); bg.addColorStop(0.6, '#0a1120'); bg.addColorStop(1, '#0e1628');
    c.fillStyle = bg; c.fillRect(0, 0, Wc, Hc);
    const imgH = 790;
    if (shot) {
      try {
        const im = await loadImg(shot);
        const sc = Math.max(Wc / im.width, imgH / im.height);
        const sw = Wc / sc, sh = imgH / sc;
        const sx = (im.width - sw) / 2, sy = (im.height - sh) * 0.45;
        c.drawImage(im, sx, sy, sw, sh, 0, 0, Wc, imgH);
      } catch (e) {}
    }
    // fade to panel
    let gr = c.createLinearGradient(0, imgH - 190, 0, imgH + 20);
    gr.addColorStop(0, 'rgba(7,10,20,0)'); gr.addColorStop(1, 'rgba(7,10,20,1)');
    c.fillStyle = gr; c.fillRect(0, imgH - 190, Wc, 210);
    gr = c.createLinearGradient(0, 0, 0, 190);
    gr.addColorStop(0, 'rgba(5,8,16,.72)'); gr.addColorStop(1, 'rgba(5,8,16,0)');
    c.fillStyle = gr; c.fillRect(0, 0, Wc, 190);

    // top brand
    c.textAlign = 'left';
    c.fillStyle = '#f2f6fb'; c.font = '600 34px "Noto Serif SC", "Songti SC", serif';
    c.fillText('朝 圣 者 之 路', 74, 92);
    c.fillStyle = 'rgba(140,170,195,.82)'; c.font = '14px ui-monospace, monospace';
    c.fillText('C Y B E R   P I L G R I M A G E   ·   3 D   R E A L M', 76, 124);
    // seal
    c.save(); c.translate(Wc - 92, 86); c.rotate(Math.PI / 4);
    c.fillStyle = 'rgba(6,10,18,.55)'; c.fillRect(-34, -34, 68, 68);
    c.strokeStyle = 'rgba(102,240,255,.6)'; c.lineWidth = 1.4; c.strokeRect(-34, -34, 68, 68); c.restore();
    c.fillStyle = 'rgba(102,240,255,.95)'; c.font = '600 34px "Noto Serif SC", "Songti SC", serif'; c.textAlign = 'center';
    c.fillText('山', Wc - 92, 99);

    // lower panel
    const b = computeBoard();
    const myRank = b.rank[S.start.name] || 1;
    c.textAlign = 'left';
    c.fillStyle = 'rgba(102,240,255,.85)'; c.font = '13px ui-monospace, monospace';
    c.fillText(S.finished ? 'ARRIVED · 3D POSTCARD · 2026' : 'ON THE ROAD · 3D POSTCARD · 2026', 74, 846);

    c.fillStyle = '#f8fbff'; c.font = '600 92px ui-monospace, "SF Mono", monospace';
    c.fillText(fmt1(S.km), 70, 936);
    const kmW = c.measureText(fmt1(S.km)).width;
    c.fillStyle = 'rgba(102,240,255,.85)'; c.font = '16px ui-monospace, monospace';
    c.fillText('KILOMETERS', 76 + kmW, 900);
    c.fillStyle = 'rgba(160,178,200,.75)'; c.font = '14px ui-monospace, monospace';
    c.fillText('距冈仁波齐 ' + fmt0(Math.max(0, S.totalKm - S.km)) + ' KM', 76 + kmW, 930);

    c.fillStyle = 'rgba(236,242,250,.94)'; c.font = '500 27px "Noto Serif SC", "Songti SC", serif';
    c.fillText(`${S.start.prov ? S.start.prov + ' · ' : ''}${S.start.name} → 冈仁波齐 · 第 ${S.day} 天 · 海拔 ${fmt0(altAt(S.km))} 米`, 74, 992);

    // progress
    const rx0 = 74, rx1 = Wc - 74, ry = 1034;
    c.strokeStyle = 'rgba(102,240,255,.22)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(rx0, ry); c.lineTo(rx1, ry); c.stroke();
    const prog = clamp(S.km / S.totalKm, 0, 1), px = rx0 + (rx1 - rx0) * prog;
    c.strokeStyle = 'rgba(102,240,255,.9)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(rx0, ry); c.lineTo(px, ry); c.stroke();
    c.fillStyle = '#ff63d6'; c.beginPath(); c.arc(px, ry, 8, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,99,214,.25)'; c.beginPath(); c.arc(px, ry, 17, 0, 7); c.fill();
    c.fillStyle = 'rgba(150,170,195,.7)'; c.font = '12px ui-monospace, monospace';
    c.fillText(S.start.name, rx0, ry + 26);
    c.textAlign = 'right'; c.fillText(CFG.DEST.name, rx1, ry + 26);

    // stats
    const stats = [
      ['布施', fmt0(S.stats.given)],
      ['福报', fmt0(S.blessing)],
      ['家乡远征', '第 ' + myRank + ' 远'],
    ];
    const sy = 1136;
    stats.forEach((s, i) => {
      const x = 74 + i * 322;
      c.textAlign = 'left';
      c.fillStyle = 'rgba(242,247,255,.96)'; c.font = '600 40px ui-monospace, monospace';
      c.fillText(s[1], x, sy);
      c.fillStyle = 'rgba(130,152,180,.82)'; c.font = '14px "Noto Sans SC", sans-serif';
      c.fillText(s[0], x, sy + 30);
    });

    // fellow travelers on the road (if any)
    const flNames = (S.followers || []).map(id => (NPCS.find(n => n.id === id) || {}).name).filter(Boolean);
    if (flNames.length) {
      c.textAlign = 'left';
      c.fillStyle = 'rgba(255,196,107,.9)'; c.font = '15px ui-monospace, monospace';
      c.fillText('同行 ·', 74, 1194);
      c.fillStyle = 'rgba(236,242,250,.9)'; c.font = '18px "Noto Serif SC", "Songti SC", serif';
      c.fillText(flNames.slice(0, 5).join('、') + (flNames.length > 5 ? ` 等 ${flNames.length} 人` : ''), 132, 1194);
    }

    // quote
    c.fillStyle = 'rgba(255,196,107,.9)'; c.font = '20px "Noto Serif SC", "Songti SC", serif';
    c.fillText('「', 74, 1234);
    c.fillStyle = 'rgba(226,234,246,.92)'; c.font = '26px "Noto Serif SC", "Songti SC", serif';
    const q = UI.quoteForShare();
    c.fillText(q, 104, 1232);

    // footer
    c.strokeStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(74, 1280); c.lineTo(Wc - 74, 1280); c.stroke();
    c.fillStyle = 'rgba(150,170,195,.72)'; c.font = '14px "Noto Serif SC", serif';
    c.fillText('神山不动，众生往之。', 74, 1312);
    c.textAlign = 'right'; c.fillStyle = 'rgba(102,240,255,.6)'; c.font = '12px ui-monospace, monospace';
    c.fillText('BLENDER 4.2 LTS × THREE.JS · ' + S.date, Wc - 74, 1312);
    return cv.toDataURL('image/png');
  }

  async function downloadPostcard3D() {
    const url = await makePostcard3DAsync();
    if (!url) { toast('生成失败', '当前浏览器不支持 WebGL', 'amber'); return; }
    const a = document.createElement('a');
    a.href = url; a.download = `朝圣者之路-3D实景-${S.start.name}-${Math.round(S.km)}km.png`;
    document.body.appendChild(a); a.click(); a.remove();
    const img = document.getElementById('post3dImg');
    if (img) { img.src = url; img.style.display = 'block'; }
    toast('3D 明信片已生成', '带实景画面的明信片正在下载', 'cyan');
  }

  /* ============================================================
     Daily road slip — 今日路签
     ============================================================ */
  const SLIP_YES = ['布施', '赶路', '在垭口坐一会儿', '给陌生人让路', '换一匹马', '抄一段经文', '看云', '把水壶灌满', '早点扎营', '听一首老歌', '数经幡', '给家里打个电话', '把鞋带系紧', '和路边的人聊两句'];
  const SLIP_NO = ['逞强', '赶夜路', '回头看', '省那口热水', '和天气讲道理', '把路走成任务', '跟导航较劲', '空腹上垭口'];
  const SLIP_LINES = [
    '路不会因为你着急就变短。',
    '今天走不动的那一段，明天会自己来接你。',
    '山一直在那里，你只需要再走一步。',
    '把风雪咽成灯火，把名字留在山下。',
    '知路远而不问归期。',
    '每一步都算数，包括停下来那一步。',
    '风从四面来，你只要朝一个方向走。',
    '布施的人，先渡的是自己的心。',
  ];
  function slipForToday() {
    const d = todayISO();
    let seed = 0;
    for (const ch of (d + (S ? S.start.name : ''))) seed = (seed * 131 + ch.charCodeAt(0)) % 9973;
    const r = mulberry32(seed + 17);
    const yes = SLIP_YES[Math.floor(r() * SLIP_YES.length)];
    const no = SLIP_NO[Math.floor(r() * SLIP_NO.length)];
    const line = SLIP_LINES[Math.floor(r() * SLIP_LINES.length)];
    const num = 1 + Math.floor(r() * 9);
    const colors = ['琥珀', '青', '雪白', '绛红', '松绿'];
    const dirs = ['东', '西', '南', '北', '东南', '西北'];
    return { date: d, yes, no, line, num, color: colors[Math.floor(r() * colors.length)], dir: dirs[Math.floor(r() * dirs.length)] };
  }
  function slipHtml() {
    const s = slipForToday();
    const d = new Date();
    const wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return `<div class="overlay" id="modalOverlay">
      <div class="modal slip-modal">
        <button class="modal-close" id="slipClose" aria-label="收下路签">×</button>
        <div class="modal-kicker">DAILY ROAD SLIP · 今日路签</div>
        <div class="slip-card">
          <div class="slip-top"><span>${s.date.replace(/-/g, ' · ')}</span><em>星期${wd}</em><b>第 ${S ? S.day : 1} 天</b></div>
          <div class="slip-yj">
            <div class="slip-yi"><span>宜</span><b>${s.yes}</b></div>
            <div class="slip-ji"><span>忌</span><b>${s.no}</b></div>
          </div>
          <p class="slip-line">「${s.line}」</p>
          <div class="slip-meta"><span>幸运色 · ${s.color}</span><span>幸运方位 · ${s.dir}</span><span>幸运数字 · ${s.num}</span></div>
        </div>
        <div class="modal-body slip-desc">每天第一次上路，山会递给你一张路签。收下它，今天的路就开始了。</div>
        <div class="modal-foot slip-foot">
          <button class="btn-line" id="slipCopy">复制路签</button>
          <button class="btn-primary" id="slipGo">收下，上路</button>
        </div>
        <div class="modal-hint slip-hint">路签每天更新，宜忌都只是提醒。</div>
      </div>
    </div>`;
  }
  function bindSlip() {
    const close = () => finishModal();
    const c = document.getElementById('slipClose'), g = document.getElementById('slipGo');
    if (c) c.onclick = close; if (g) g.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
    const cp = document.getElementById('slipCopy');
    if (cp) cp.onclick = () => {
      const s = slipForToday();
      copyText(`【今日路签 · ${s.date}】宜：${s.yes}；忌：${s.no}。\n「${s.line}」\n—— 朝圣者之路 · 从${S.start.name}到冈仁波齐`, '今日路签已复制');
    };
  }
  function maybeSlip() {
    if (!S || window.__DEMO) return;
    if (S.modal || document.body.classList.contains('intro-open')) return;
    const key = 'atlas-slip-' + todayISO();
    let shown = false;
    try { shown = localStorage.getItem(key) === '1'; } catch (e) {}
    if (shown) return;
    try { localStorage.setItem(key, '1'); } catch (e) {}
    S.modal = { kind: 'atlas-slip', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }

  function copyText(text, okMsg) {
    const done = () => toast('已复制', okMsg || '把它发给一个也在走路的人', 'cyan');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => UI.fallbackCopy(text, done));
    } else UI.fallbackCopy(text, done);
  }

  /* ============================================================
     3D mode toggle & HUD wiring
     ============================================================ */
  function update3DBtn() {
    const b = document.getElementById('btn3D');
    if (!b) return;
    const on = Atlas3D.isOn();
    b.classList.toggle('on', on);
    b.textContent = on ? '3D' : '2D';
    b.title = on ? '当前：3D 实景 · 点按回到绘卷' : '当前：绘卷 · 点按进入 3D 实景';
    const bar = document.getElementById('atlas3dBar');
    if (bar) bar.classList.toggle('show', on);
    const camBtn = document.getElementById('atlas3dCam');
    if (camBtn) camBtn.textContent = '视角 · ' + Atlas3D.camName();
  }

  function toggle3D(force) {
    if (!S) return;
    const want = force == null ? !Atlas3D.isOn() : !!force;
    if (want && Atlas3D.failed) { toast('3D 不可用', '当前浏览器没有可用的 WebGL，已回到 2D 绘卷', 'amber'); return; }
    const ok = Atlas3D.setOn(want);
    if (want && !ok) { toast('3D 不可用', '当前浏览器没有可用的 WebGL', 'amber'); return; }
    S.settings.view3d = ok;
    save();
    update3DBtn();
    if (ok) toast('3D 实景', '拖动旋转 · 滚轮缩放 · 点路边转经筒 · G 切换', 'cyan');
    else toast('绘卷视角', '回到 2.5D 手绘朝圣路', 'cyan');
    if (ok) setTimeout(() => { try { maybeTour3d(); } catch (e) {} }, 900);
  }

  function maybeEnable3D() {
    if (!S) return;
    if (params.get('mode2d') === '1') { update3DBtn(); return; }
    if (S.settings.view3d === false) { update3DBtn(); return; }
    if (Atlas3D.isOn()) { update3DBtn(); return; }
    const ok = Atlas3D.setOn(true);
    if (ok) { S.settings.view3d = true; }
    update3DBtn();
  }

  /* ---------- first-minute guide (only once per save) ---------- */
  let tourTimer = null;
  function maybeTour3d() {
    if (!S || !S.flags || S.flags.tour3d || !Atlas3D.isOn() || tourTimer) return;
    const tips = [
      ['拖动画面', '可以转视角；按 V 在 跟随 / 电影 / 近景 之间切换', 'cyan'],
      ['路上有人', '遇到路边的人，停下来听一句；布施给对的人，他会跟你走', 'amber'],
      ['每天四件小事', '点控制条「路书」：走 60 公里、聊一次天、转 9 圈经、布施一次', 'cyan'],
    ];
    let i = 0;
    const step = () => {
      if (!S || i >= tips.length) {
        tourTimer = null;
        if (S) { S.flags.tour3d = 1; try { save(); } catch (e) {} }
        return;
      }
      if (S.modal || document.body.classList.contains('intro-open') || !Atlas3D.isOn()) { tourTimer = setTimeout(step, 2500); return; }
      const t = tips[i++];
      try { toast(t[0], t[1], t[2]); } catch (e) {}
      tourTimer = setTimeout(step, 6200);
    };
    tourTimer = setTimeout(step, 2800);
  }

  /* ============================================================
     NPC cinematic dialogue — 路边有人（电影化对白）
     ============================================================ */
  const NPC_ASK = {
    kneeler: '「我替全村人磕。他们走不开，我替他们走。」他说话的时候没有抬头，额头又轻轻碰了一下地面。',
    blindman: '「这首曲子没有名字。是一位阿妈教我的，她说，想家的时候就拉一遍。」琴弦又响了一下。',
    dog: '它歪着头看你，尾巴在碎石上扫了两下，又停下来，好像在等你先走。',
    oldwoman: '「转不动了，就想找个人替她转一会儿。」她把那只磨亮的转经筒往你这边递了递。',
    student: '「还有四百公里。车链断了没关系，推也推得到。」他拍了拍车把上那面小旗。',
    tourist: '「别管我，歇一会儿就好。你先走，山又不会跑。」他说完又吸了一口氧。',
    monk: '「我的太阳能板碎了一半，可经还在念。」它胸腔里的诵经声低低地转了一圈。',
    child: '「真是菩提！我阿妈说的！」他把手串举高了一点，眼睛很亮。',
    keeper: '「前面三百米有落石，走外侧。」他指了指路的右边，又低头把锥桶扶正。',
    family: '「娃烧还没退。可我们不想停在半路。」女人把怀里的孩子又裹紧了一些。',
    photographer: '「四天了，就差那一阵光。云再散一点，就一点。」他没有回头，眼睛还贴在取景器上。',
    returner: '「去年许愿的时候，我说生意好了就来还愿。今年赔了，可愿还是得还。」他笑了笑。',
    teacher: '「课本淋湿了两本，晒晒还能用。孩子们在云下面等着呢。」她把书往怀里拢了拢。',
    courier: '「山上老人等着这盒药。车没电了，走也走到。」他拍了拍身后的药箱。',
  };
  const NPC_FOLLOW = {
    kneeler:  '他把手板收进布袋，站起来，说：前面那段路，我陪你磕。',
    oldwoman: '她把转经筒别在腰间，笑着说：走慢点，我腿脚跟不上你。',
    student:  '他把断掉的链条塞进兜里，推着车跟上你：到前面镇子再修，先一起走。',
    monk:     '它合十起身，胸腔里的诵经声轻了一点：我与你同路一段。',
    family:   '男人把水壶背好，女人把婴儿裹紧，一家人跟在了你身后。',
    returner: '他把哈达系在背包上，说：回去的路，正好一起。',
    teacher:  '她把课本抱紧，说：正好，我也要往山那边去。',
    courier:  '他拍了拍药箱：顺路，药送到就走。',
  };
  const FOLLOW_BLURB = {
    kneeler: '替你多磕一段路', oldwoman: '替你多转几圈经', student: '替你推一段上坡', monk: '替你念一段经',
    family: '替你照看行囊', returner: '替你记着来路', teacher: '替你念一封家书', courier: '替你探一段路',
  };

  let talkTyper = null;
  function finishTyping() { if (talkTyper) talkTyper.finishNow(); }
  function typeInto(el, text, done) {
    if (!el) { if (done) done(); return; }
    if (talkTyper) { clearInterval(talkTyper.timer); talkTyper = null; }
    const chars = Array.from(String(text || ''));
    let i = 0;
    el.textContent = '';
    const finishNow = () => {
      if (!talkTyper) return;
      clearInterval(talkTyper.timer); talkTyper = null;
      el.textContent = chars.join('');
      if (done) done();
    };
    const timer = setInterval(() => {
      i += 1;
      el.textContent = chars.slice(0, i).join('');
      if (i >= chars.length) { clearInterval(timer); talkTyper = null; if (done) done(); }
    }, 26);
    talkTyper = { timer, finishNow };
  }

  function npcTalkHtml(m) {
    const npc = S.npc || {};
    const isResult = m.kind === 'result';
    const joined = (S.followers || []).includes(npc.id);
    const ask = NPC_ASK[npc.id] || '';
    let body = '';
    if (!isResult) {
      body = `<div class="npc-d-choices waiting" id="npcDChoices">${(m.choices || []).map((c, i) => {
        const why = UI.choiceBlocked(c);
        const tags = (c.tags || []).map(t => `<span class="tag ${t.c}">${t.t}</span>`).join('');
        return `<button class="npc-choice" data-npc-choice="${i}" ${why ? 'disabled' : ''}>
          <span class="npc-choice-num">0${i + 1}</span>
          <span class="npc-choice-main">
            <span class="npc-choice-label">${escHtml(c.label)}</span>
            ${c.note ? `<span class="npc-choice-note">${escHtml(c.note)}</span>` : ''}
            <span class="choice-tags">${tags}${why ? `<span class="tag off">${why}</span>` : ''}</span>
          </span>
        </button>`;
      }).join('')}</div>`;
    } else {
      const rewards = (m.rewards && m.rewards.length) ? `<div class="npc-d-rewards">${m.rewards.map(r => `<span>${escHtml(r.label)}<b>${escHtml(String(r.v))}</b></span>`).join('')}</div>` : '';
      body = `${rewards}<div class="npc-d-actions"><span class="npc-d-hint-inline">路没有变短，也没有变长。</span><button class="btn-primary" id="npcDGo">继续走</button></div>`;
    }
    return `<div class="npc-talk-layer" id="npcTalkLayer">
      <div class="npc-dialogue ${isResult ? 'is-result' : ''}" id="npcDialogue" role="dialog" aria-modal="true">
        <div class="npc-d-top">
          <div class="npc-d-seal"><span>${escHtml(npc.sigil || '人')}</span></div>
          <div class="npc-d-who">
            <div class="npc-d-name">${escHtml(npc.name || m.title || '路人')}${joined ? '<em>同行中</em>' : ''}</div>
            <div class="npc-d-role">${escHtml(npc.role || '路人')} · 路边 · 有人</div>
          </div>
          ${(!isResult && ask) ? `<button class="npc-d-ask" id="npcDAsk">听他说下去 ▸</button>` : ''}
          <div class="npc-d-kicker">A STRANGER ON THE ROAD</div>
        </div>
        <div class="npc-d-text" id="npcDText"></div>
        ${body}
      </div>
    </div>`;
  }

  function bindNpcTalk(m) {
    const isResult = m.kind === 'result';
    const npc = S.npc || {};
    const box = document.getElementById('npcDialogue');
    const textEl = document.getElementById('npcDText');
    const choices = document.getElementById('npcDChoices');
    const fullText = m.body || '';
    const onTyped = () => { if (box) box.classList.add('typed'); if (choices) choices.classList.remove('waiting'); };
    typeInto(textEl, fullText, onTyped);
    if (box) box.onclick = () => { if (talkTyper) finishTyping(); };
    if (!isResult) {
      try { const b = ensureDailyBook(); if (b && !b.talk) { b.talk = 1; save(); updateBookChip(); } } catch (e) {}
      if (typeof Sound !== 'undefined') Sound.bell(430);
      const askBtn = document.getElementById('npcDAsk');
      if (askBtn) askBtn.onclick = (e) => {
        e.stopPropagation();
        if (askBtn.classList.contains('used')) return;
        askBtn.classList.add('used');
        if (box) box.classList.remove('typed');
        if (choices) choices.classList.add('waiting');
        typeInto(textEl, fullText + '\n' + NPC_ASK[npc.id], onTyped);
        if (typeof Sound !== 'undefined') Sound.bell(470);
      };
      document.querySelectorAll('[data-npc-choice]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const c = m.choices[parseInt(btn.dataset.npcChoice, 10)];
          if (!c || UI.choiceBlocked(c)) return;
          if (typeof Sound !== 'undefined') Sound.bell(540);
          const beforeAlms = S.alms;
          applyChoice(c);
          const nm = S.modal;
          if (nm && nm.kind === 'result') {
            let changed = false;
            if (S.alms < beforeAlms) {
              const b = ensureDailyBook(); if (b) b.alms = (b.alms || 0) + 1;
              if (NPC_FOLLOW[npc.id] && !(S.followers || []).includes(npc.id)) {
                if (!S.followers) S.followers = [];
                S.followers.push(npc.id);
                pendingFollow = npc.id; followLineAt = 0;
                nm.body = (nm.body || '') + ' ' + NPC_FOLLOW[npc.id];
                const g = gainBless(10);
                nm.rewards = (nm.rewards || []).concat([{ label: '同行', v: npc.name }, { label: '福报', v: '+' + g }]);
                changed = true;
              }
              save(); updateBookChip();
            }
            if (changed) UI.renderModal();
          }
        };
      });
    } else {
      const go = document.getElementById('npcDGo');
      if (go) go.onclick = (e) => { e.stopPropagation(); finishTyping(); finishModal(); };
    }
  }

  /* ============================================================
     Today's roadbook — 今日路书（每日三件小事，留人）
     ============================================================ */
  const DAILY_TASKS = [
    { id: 'walk', name: '走满 60 公里', hint: '路是一步一步走出来的', goal: 60 },
    { id: 'talk', name: '与 1 位路人交谈', hint: '路边有人，停下来听一句', goal: 1 },
    { id: 'spin', name: '转经 9 圈', hint: '点右上角「经」，或路边的转经筒', goal: 9 },
    { id: 'alms', name: '布施 1 次', hint: '把行囊里的布施分一点出去', goal: 1 },
  ];
  function ensureDailyBook() {
    if (!S) return null;
    const today = todayISO();
    if (!S.dailyBook || S.dailyBook.date !== today) {
      S.dailyBook = { date: today, km0: S.km, spin0: (S.flags && S.flags.prayerSpins) || 0, talk: 0, alms: 0, claimed: false };
    }
    return S.dailyBook;
  }
  function dailyProgress() {
    const b = ensureDailyBook();
    if (!b) return { walk: 0, talk: 0, spin: 0, alms: 0 };
    const spins = ((S.flags && S.flags.prayerSpins) || 0) - b.spin0;
    return { walk: Math.max(0, Math.floor(S.km - b.km0)), talk: b.talk || 0, spin: Math.max(0, spins), alms: b.alms || 0 };
  }
  function dailyDone() {
    const p = dailyProgress();
    return DAILY_TASKS.every(t => p[t.id] >= t.goal);
  }
  function updateBookChip() {
    const b = document.getElementById('atlas3dBook');
    if (!b || !S) return;
    const p = dailyProgress();
    const doneN = DAILY_TASKS.filter(t => p[t.id] >= t.goal).length;
    const claimed = !!(S.dailyBook && S.dailyBook.claimed);
    const allDone = doneN >= DAILY_TASKS.length;
    b.textContent = claimed ? '路书 · 已完成' : (allDone ? '路书 · 可领取 ✦' : `路书 ${doneN}/${DAILY_TASKS.length}`);
    b.classList.toggle('ready', allDone && !claimed);
    b.classList.toggle('done', claimed);
  }
  function dailyBookHtml() {
    const b = ensureDailyBook();
    const p = dailyProgress();
    const allDone = dailyDone();
    const claimed = !!b.claimed;
    const rows = DAILY_TASKS.map((t, i) => {
      const cur = Math.min(t.goal, p[t.id]);
      const ok = cur >= t.goal;
      const w = Math.round(cur / t.goal * 100);
      return `<div class="book-row ${ok ? 'ok' : ''}">
        <span class="book-check">${ok ? '✓' : String(i + 1).padStart(2, '0')}</span>
        <span class="book-main"><b>${t.name}</b><em>${t.hint}</em></span>
        <span class="book-bar"><i style="width:${w}%"></i></span>
        <span class="book-num">${cur}<em>/${t.goal}</em></span>
      </div>`;
    }).join('');
    const fol = (S.followers || []).length;
    const st = ensureStreak();
    const sN = st.n || 0;
    const bonus = streakBonus(sN);
    const btn = claimed
      ? `<button class="btn-primary" id="bookGo">继续走</button>`
      : (allDone ? `<button class="btn-primary" id="bookClaim">领取今日路书奖励</button>` : `<button class="btn-line" id="bookGo">继续走</button>`);
    return `<div class="overlay" id="modalOverlay">
      <div class="modal book-modal">
        <button class="modal-close" id="bookClose" aria-label="关闭">×</button>
        <div class="modal-kicker">TODAY'S ROADBOOK · 今日路书</div>
        <h2 class="modal-title">今天的四件小事</h2>
        <div class="book-sub"><span>${b.date}</span><span>第 ${S.day} 天</span><span>连续朝圣 ${sN} 天${st.best > sN ? ' · 最长 ' + st.best : ''}</span><span>同行 ${fol} 人 · 每次福报 +${Math.min(3, fol)}</span></div>
        <div class="book-list">${rows}</div>
        <div class="book-reward ${claimed ? 'claimed' : ''}">
          <span>完成全部</span><b>福报 +30</b><b>布施值 +15</b><b class="book-streak">${bonus > 0 ? '连签奖励 福报 +' + bonus : '连续 3 天起 · 每次额外 +10 福报'}</b>
          <em>${claimed ? '今日已领取 · 明天再来' : (allDone ? '已全部完成，可以领取' : '每天 0 点刷新')}</em>
        </div>
        <div class="modal-foot">
          <span class="modal-hint">不赶路也没关系，路书只是提醒。</span>
          <button class="btn-line" id="bookShare">复制今日路书</button>
          ${btn}
        </div>
      </div>
    </div>`;
  }
  function ensureStreak() {
    if (!S.dailyStreak || typeof S.dailyStreak !== 'object') S.dailyStreak = { n: 0, last: '', best: 0 };
    return S.dailyStreak;
  }
  function streakBonus(n) { return Math.min(30, Math.floor(n / 3) * 10); }
  function claimDailyBook() {
    const b = ensureDailyBook();
    if (!b || b.claimed || !dailyDone()) return;
    const today = todayISO();
    const st = ensureStreak();
    const yest = addDaysISO(today, -1);
    let n = 1;
    if (st.last === today) n = Math.max(1, st.n || 1);
    else if (st.last === yest) n = (st.n || 0) + 1;
    st.n = n; st.last = today; st.best = Math.max(st.best || 0, n);
    const bonus = streakBonus(n);
    b.claimed = true;
    const g = gainBless(30 + bonus);
    S.alms += 15;
    addLog(`今日路书 · 完成 · 连续 ${n} 天`, 'daily');
    if (typeof toast === 'function') toast('今日路书完成', `连续 ${n} 天 · 福报 +${g}${bonus ? '（连签 +' + bonus + '）' : ''} · 布施值 +15`, 'amber');
    if (typeof Sound !== 'undefined') Sound.bell(660);
    save(); updateBookChip();
  }
  function bookShareText() {
    const p = dailyProgress();
    const st = ensureStreak();
    const marks = DAILY_TASKS.map(t => `${t.name}${p[t.id] >= t.goal ? '✓' : ' ' + Math.min(t.goal, p[t.id]) + '/' + t.goal}`);
    return `【朝圣者之路】第 ${S.day} 天 · 已走 ${fmt1(S.km)} 公里 · 距${CFG.DEST.name} ${fmt0(Math.max(0, S.totalKm - S.km))} 公里\n今日路书：${marks.join(' · ')}\n连续朝圣 ${st.n || 0} 天 · 同行 ${(S.followers || []).length} 人 · 福报 ${fmt0(S.blessing)} · 布施 ${fmt0(S.alms)}\n路是一步一步走出来的。`;
  }
  function bindDailyBook() {
    const close = () => finishModal();
    const c = document.getElementById('bookClose'), go = document.getElementById('bookGo');
    if (c) c.onclick = close; if (go) go.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
    const cl = document.getElementById('bookClaim');
    if (cl) cl.onclick = () => { claimDailyBook(); UI.renderModal(); };
    const sh = document.getElementById('bookShare');
    if (sh) sh.onclick = (e) => { e.stopPropagation(); copyText(bookShareText(), '今日路书已复制，发给也在走路的人'); };
  }
  function openDailyBook() {
    if (!S) return;
    if (S.modal) return;
    S.modal = { kind: 'atlas-book', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }

  /* ============================================================
     Save backup — 存档备份 / 跨设备迁移（换手机、清缓存、安卓 ↔ iPhone）
     ============================================================ */
  const SAVE_PREFIX = 'PILGRIM1.';
  let __saveLocked = false;
  const _saveRaw = save;
  save = function () { if (__saveLocked) return; return _saveRaw.apply(this, arguments); };
  function saveExportCode() {
    try {
      const o = JSON.parse(JSON.stringify(S));
      o.modal = null; o.npc = null; o.traveling = false;
      if (Array.isArray(o.log) && o.log.length > 30) o.log = o.log.slice(-30);
      const json = JSON.stringify(o);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return SAVE_PREFIX + btoa(bin);
    } catch (e) { return ''; }
  }
  function decodeSaveCode(str) {
    try {
      let s = String(str || '').replace(/\s+/g, '');
      if (s.indexOf(SAVE_PREFIX) === 0) s = s.slice(SAVE_PREFIX.length);
      const bin = atob(s);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const o = JSON.parse(new TextDecoder().decode(bytes));
      if (!o || !o.start || typeof o.km !== 'number') return null;
      return o;
    } catch (e) { return null; }
  }
  function saveModalHtml() {
    const code = saveExportCode();
    return `<div class="overlay" id="modalOverlay">
      <div class="modal save-modal">
        <button class="modal-close" id="saveClose" aria-label="关闭">×</button>
        <div class="modal-kicker">SAVE BACKUP · 存档备份</div>
        <h2 class="modal-title">把这一程带走</h2>
        <p class="save-desc">换手机、清缓存、或者从安卓搬到 iPhone：复制下面这段存档码，在新设备的同一位置粘贴、点「导入」即可。存档只在你手里，不经过任何服务器。</p>
        <textarea id="saveCode" class="save-code" spellcheck="false" autocomplete="off" placeholder="把存档码粘贴到这里，然后点「导入」">${escHtml(code)}</textarea>
        <div class="save-actions">
          <button class="btn-line gold" id="saveCopy">复制存档码</button>
          <button class="btn-line" id="saveImport">导入这段存档</button>
          <button class="btn-line" id="saveGo">继续走</button>
        </div>
        <p class="save-hint" id="saveHint">已走 ${fmt1(S.km)} 公里 · 第 ${S.day} 天 · 福报 ${fmt0(S.blessing)} · 同行 ${(S.followers || []).length} 人。导入会覆盖这台设备上的当前进度。</p>
      </div>
    </div>`;
  }
  function bindSaveModal() {
    const close = () => finishModal();
    const c = document.getElementById('saveClose'), go = document.getElementById('saveGo');
    if (c) c.onclick = close; if (go) go.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
    const ta = document.getElementById('saveCode');
    const hint = document.getElementById('saveHint');
    const cp = document.getElementById('saveCopy');
    if (cp) cp.onclick = () => {
      const code = saveExportCode();
      if (ta) { ta.value = code; ta.focus(); ta.select(); }
      try { copyText(code, '存档码已复制，去新设备粘贴导入'); } catch (e) {}
    };
    const im = document.getElementById('saveImport');
    if (im) im.onclick = () => {
      const raw = ta ? ta.value.trim() : '';
      const o = decodeSaveCode(raw);
      if (!o) {
        if (hint) hint.textContent = '这段代码读不出来——检查一下是否复制完整。';
        if (typeof Sound !== 'undefined') { try { Sound.bell(220); } catch (e) {} }
        return;
      }
      const armed = !!(S.modal && S.modal.saveArmed);
      if (!armed) {
        if (S.modal) S.modal.saveArmed = true;
        im.textContent = '再点一次：覆盖当前进度';
        if (hint) hint.textContent = `识别到存档：${(o.start && o.start.name) || '未知起点'} · 已走 ${fmt1(o.km || 0)} 公里 · 第 ${o.day || 1} 天。再点一次确认导入（当前进度会被覆盖）。`;
        setTimeout(() => {
          if (S.modal && S.modal.kind === 'atlas-save') {
            S.modal.saveArmed = false;
            const b2 = document.getElementById('saveImport');
            if (b2) b2.textContent = '导入这段存档';
          }
        }, 4000);
        return;
      }
      try { __saveLocked = true; localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(o)); }
      catch (e) { __saveLocked = false; if (hint) hint.textContent = '这台设备不允许写本地存储，导入失败。'; return; }
      if (typeof toast === 'function') toast('存档已导入', '正在回到那条路上…', 'cyan');
      setTimeout(() => { try { location.reload(); } catch (e) {} }, 500);
    };
  }
  function openSave() {
    if (!S || S.modal) return;
    S.modal = { kind: 'atlas-save', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }

  /* ---------- iOS "add to home screen" guide (Safari has no install prompt) ---------- */
  function iosGuideHtml() {
    const ua = navigator.userAgent || '';
    const inSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    const step1 = inSafari
      ? '点屏幕底部中间的「分享」按钮（方框带向上箭头）'
      : '先确认是用 <b>Safari</b> 打开的（微信 / QQ 里请点右上角「···」→「在默认浏览器中打开」）';
    return `<div class="overlay" id="modalOverlay">
      <div class="modal ios-modal">
        <button class="modal-close" id="iosClose" aria-label="关闭">×</button>
        <div class="modal-kicker">ADD TO HOME SCREEN · 装到 iPhone 桌面</div>
        <h2 class="modal-title">像 App 一样打开</h2>
        <p class="save-desc">iPhone 不允许安装未上架 App Store 的安装包，但可以把这个页面「添加到主屏幕」：桌面会出现山字图标，点开是全屏无地址栏，断网也能走。</p>
        <div class="ios-steps">
          <div class="ios-step"><i>1</i><span>${step1}</span></div>
          <div class="ios-step"><i>2</i><span>在弹出的菜单里往下滑，点「<b>添加到主屏幕</b>」</span></div>
          <div class="ios-step"><i>3</i><span>右上角点「<b>添加</b>」，之后从桌面的「朝圣者之路」图标进入</span></div>
        </div>
        <p class="save-hint">如果菜单里没有「添加到主屏幕」，说明当前不是 Safari 或不是 https 地址——把 pwa 文件夹托管到任意 HTTPS 静态站点后再打开即可。存档独立保存在这台 iPhone 上；换机时用「存档备份」搬过去。</p>
        <div class="modal-foot">
          <span class="modal-hint">添加到桌面后，进度、路书、同行者都会留在桌面图标里。</span>
          <button class="btn-primary" id="iosGo">知道了</button>
        </div>
      </div>
    </div>`;
  }
  function bindIosGuide() {
    const close = () => finishModal();
    const c = document.getElementById('iosClose'), go = document.getElementById('iosGo');
    if (c) c.onclick = close; if (go) go.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
  }
  function openIosInstall() {
    if (!S || S.modal) return;
    S.modal = { kind: 'atlas-ios', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }

  /* ============================================================
     Fellow travelers 2.0 — 同行者会说话 / 同行手记
     ============================================================ */
  const FOLLOW_TALK = {
    kneeler: ['前面那段碎石路，我替你磕过去。', '你走你的，我数着步子呢。', '天黑也别停太久，山在等。'],
    oldwoman: ['转经筒我替你摇着，你只管看路。', '风大的时候，把围巾裹紧些。', '我年轻时也走过这一段，那时还是土路。'],
    student: ['我推着车，你走多慢我都跟得上。', '到前面镇子，我请你喝碗甜茶。', '你说，山那边的人是不是也这么走路？'],
    monk: ['我的诵经声会跟着你，不必回头。', '前面有座信号塔，过了它就没有信号了。', '你心里乱的时候，听我的核心转一圈。'],
    family: ['娃睡着了，烧退了一点。', '孩子他爸说，到下一座城请你吃糌粑。', '一家人走路，就不觉得路长。'],
    returner: ['来时的路我记着呢，回去讲给你听。', '许过的愿，走着走着就轻了。', '前面那道弯，转过去能看见云海。'],
    teacher: ['到了学校，我把你的名字写在黑板上。', '孩子们问我，山外面的人走路是什么样子。', '你累了就歇，我给你念一段课文。'],
    courier: ['药箱不重，就是电瓶车不争气。', '前面村口有条近道，我认得。', '等药送到，我陪你走到下一个垭口。'],
  };
  let followBubbleTimer = null, followLineAt = 0, followRot = 0, pendingFollow = '';
  function ensureFollowLog() { if (!Array.isArray(S.followLog)) S.followLog = []; return S.followLog; }
  function talkCountFor(id) { return ensureFollowLog().filter(x => x.id === id).length; }
  function lineFor(id, k) {
    const arr = FOLLOW_TALK[id] || [];
    return arr.length ? arr[((k % arr.length) + arr.length) % arr.length] : '';
  }
  function showFollowBubble(id, text) {
    if (!S || !id || !text) return;
    let el = document.getElementById('followBubble');
    if (!el) { el = document.createElement('div'); el.id = 'followBubble'; document.body.appendChild(el); }
    const n = NPCS.find(x => x.id === id) || {};
    el.innerHTML = `<span class="fb-who">同行 · ${escHtml(n.name || '')}</span><span class="fb-text">${escHtml(text)}</span>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(followBubbleTimer);
    followBubbleTimer = setTimeout(() => { el.classList.remove('show'); }, 5200);
  }
  function noteFollowLine(id, text) {
    if (!S || !text) return;
    const log = ensureFollowLog();
    if (!log.some(x => x.id === id && x.text === text)) {
      log.unshift({ id, text, day: S.day });
      if (log.length > 30) log.length = 30;
      try { save(); } catch (e) {}
    }
  }
  function followTick() {
    if (!S || !S.followers || !S.followers.length) return;
    if (S.modal || document.body.classList.contains('intro-open') || document.body.classList.contains('npc-talk')) return;
    if (!(S.traveling || Atlas3D.isOn()) || S.finished) return;
    const now = Date.now();
    let id = (pendingFollow && S.followers.includes(pendingFollow)) ? pendingFollow : '';
    if (!id) {
      if (now - followLineAt < 17000) return;
      id = S.followers[followRot++ % S.followers.length];
    }
    pendingFollow = '';
    const text = lineFor(id, talkCountFor(id));
    if (!text) return;
    followLineAt = now;
    showFollowBubble(id, text);
    noteFollowLine(id, text);
  }
  function ensureFollowTalkDay() {
    const t = todayISO();
    if (!S.followTalkDay || S.followTalkDay.date !== t) S.followTalkDay = { date: t, ids: [] };
    if (!Array.isArray(S.followTalkDay.ids)) S.followTalkDay.ids = [];
    return S.followTalkDay;
  }
  function followPanelHtml() {
    const fol = (S.followers || []).slice();
    const day = ensureFollowTalkDay();
    const log = ensureFollowLog();
    const cards = fol.map(id => {
      const n = NPCS.find(x => x.id === id) || { name: id, sigil: '人', role: '同行者' };
      const talked = day.ids.includes(id);
      const last = log.find(x => x.id === id);
      const line = last ? last.text : ('「' + lineFor(id, 0) + '」');
      return `<div class="follow-card" data-follow="${id}">
        <div class="follow-seal"><span>${escHtml(n.sigil || '人')}</span></div>
        <div class="follow-main">
          <div class="follow-name">${escHtml(n.name)}<em>${escHtml(FOLLOW_BLURB[id] || n.role || '同行者')}</em></div>
          <p class="follow-line">${escHtml(line)}</p>
        </div>
        <button class="follow-talk" data-follow-talk="${id}" ${talked ? 'disabled' : ''}>${talked ? '今天聊过了' : '聊一句 <i>福报 +3</i>'}</button>
      </div>`;
    }).join('');
    const body = fol.length ? `<div class="follow-list">${cards}</div>` :
      `<div class="follow-empty"><b>还没有人跟你同路。</b><p>路边遇到人，停下来听一句；布施给对的人，有些人会站起来，跟你一起走。</p></div>`;
    return `<div class="overlay" id="modalOverlay">
      <div class="modal follow-modal">
        <button class="modal-close" id="followClose" aria-label="关闭">×</button>
        <div class="modal-kicker">FELLOW TRAVELERS · 同行者</div>
        <h2 class="modal-title">路上有人，就不算远</h2>
        <div class="book-sub"><span>同行 ${fol.length} 人</span><span>每次福报 +${Math.min(3, fol.length)}</span><span>3D 实景最多同时出现 5 位</span></div>
        ${body}
        <div class="modal-foot">
          <span class="modal-hint">同行的人会替你多念一段经、多磕一段路。每天可以和他们各聊一句。</span>
          <button class="btn-line" id="followGo">继续走</button>
        </div>
      </div>
    </div>`;
  }
  function bindFollowPanel() {
    const close = () => finishModal();
    const c = document.getElementById('followClose'), go = document.getElementById('followGo');
    if (c) c.onclick = close; if (go) go.onclick = close;
    const ov = document.getElementById('modalOverlay');
    if (ov) ov.onclick = e => { if (e.target === ov) close(); };
    document.querySelectorAll('[data-follow-talk]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.followTalk;
        const day = ensureFollowTalkDay();
        if (day.ids.includes(id)) return;
        day.ids.push(id);
        const text = lineFor(id, talkCountFor(id));
        noteFollowLine(id, text);
        const g = gainBless(3);
        const n = NPCS.find(x => x.id === id) || { name: '同行者' };
        if (typeof Sound !== 'undefined') { try { Sound.bell(520); } catch (err) {} }
        toast('同行者 · ' + n.name, text, 'amber');
        addLog(`同行 · 与${n.name}聊了一句 · 福报 +${g}`, 'npc');
        save();
        UI.renderModal();
      };
    });
  }
  function openFollow() {
    if (!S || S.modal) return;
    S.modal = { kind: 'atlas-follow', wasTraveling: S.traveling };
    if (S.traveling) { S.traveling = false; UI.updateTravelButton(); }
    UI.renderModal();
  }
  function updateFollowChip() {
    const b = document.getElementById('atlas3dFollow');
    if (!b || !S) return;
    const n = (S.followers || []).length;
    b.textContent = n ? `同行 ${n}` : '同行 0';
    b.classList.toggle('has', n > 0);
  }

  /* ============================================================
     Followers & codex — 同行者祝福 / 图鉴
     ============================================================ */
  const _gainBless = gainBless;
  gainBless = function (n) {
    try {
      const k = (S && S.followers) ? Math.min(3, S.followers.length) : 0;
      if (k > 0 && n >= 3) n += k;
    } catch (e) {}
    return _gainBless(n);
  };
  const _codexBody = UI.codexBody;
  UI.codexBody = function () {
    let html = _codexBody.call(this);
    if (this.codexTab === 'npc' && S) {
      const fol = (S.followers || []).slice();
      html = html.replace('<div class="codex-count">遇见 ', `<div class="codex-count">同行 ${fol.length} 人 · 每次福报 +${Math.min(3, fol.length)}　·　遇见 `);
      fol.forEach(id => {
        const n = NPCS.find(x => x.id === id);
        if (!n) return;
        html = html.replace(`<h4>${n.name}</h4>`, `<h4>${n.name}<i class="cx-follow">同行中</i></h4>`);
      });
    }
    return html;
  };

  function attach() {
    // 1) HUD buttons
    const wallet = document.querySelector('.wallet');
    if (wallet && !document.getElementById('btn3D')) {
      const b3 = document.createElement('button');
      b3.className = 'icon-btn'; b3.id = 'btn3D'; b3.textContent = '3D'; b3.title = '3D 实景 / 绘卷';
      const bp = document.createElement('button');
      bp.className = 'icon-btn'; bp.id = 'btnPrayer'; bp.textContent = '经'; bp.title = '赛博转经 · 转一圈功德 +1';
      const chat = document.getElementById('btnChat');
      wallet.insertBefore(bp, chat || null);
      wallet.insertBefore(b3, bp);
    }
    const b3 = document.getElementById('btn3D');
    if (b3) b3.onclick = () => { if (typeof Sound !== 'undefined') Sound.resume(); toggle3D(); };
    const bp = document.getElementById('btnPrayer');
    if (bp) bp.onclick = () => { if (typeof Sound !== 'undefined') Sound.resume(); openPrayer(); };

    // 2) 3D bar
    if (!document.getElementById('atlas3dBar')) {
      const bar = document.createElement('div');
      bar.id = 'atlas3dBar';
      bar.innerHTML = `<button id="atlas3dCam">视角 · 跟随</button><button id="atlas3dReset">复位</button><button id="atlas3dFollow">同行 0</button><button id="atlas3dBook">路书 0/4</button><button id="atlas3dPost">3D 明信片</button><button id="atlas3dBoard">远征榜</button><span class="bar-hint">拖动旋转 · 滚轮缩放 · 点路边转经筒</span>`;
      document.body.appendChild(bar);
      const camB = document.getElementById('atlas3dCam');
      camB.onclick = () => { if (!Atlas3D.isOn()) return; Atlas3D.cycleCam(); update3DBtn(); };
      document.getElementById('atlas3dReset').onclick = () => { Atlas3D.resetCam(); update3DBtn(); };
      document.getElementById('atlas3dPost').onclick = () => { if (typeof Sound !== 'undefined') Sound.resume(); downloadPostcard3D(); };
      document.getElementById('atlas3dBoard').onclick = () => { if (S && !S.modal) openBoard(); };
      document.getElementById('atlas3dBook').onclick = () => { if (S && !S.modal) openDailyBook(); };
      document.getElementById('atlas3dFollow').onclick = () => { if (S && !S.modal) openFollow(); };
      updateBookChip(); updateFollowChip();
      setInterval(() => { try { updateBookChip(); updateFollowChip(); } catch (e) {} }, 1500);
      setInterval(() => { try { followTick(); } catch (e) {} }, 4000);
    }

    // 3) keyboard: G toggles 3D, Escape closes atlas modals
    document.addEventListener('keydown', e => {
      if (e.code === 'KeyG' && S && !UI.helpOpen && !(S.modal && S.modal.kind !== 'atlas-slip')) { Sound.resume(); toggle3D(); }
      if (e.key === 'Escape' && S && S.modal && String(S.modal.kind).indexOf('atlas-') === 0) finishModal();
    });
  }

  /* ---------- wrap existing UI methods ---------- */
  const _init = UI.init;
  UI.init = function () { _init.call(this); try { attach(); } catch (e) { console.warn('[AtlasUI] attach', e); } };
  const _hideIntro = UI.hideIntro;
  UI.hideIntro = function () {
    _hideIntro.call(this);
    setTimeout(() => { try { maybeEnable3D(); } catch (e) {} }, 80);
    setTimeout(() => { try { maybeSlip(); } catch (e) {} }, 1200);
    setTimeout(() => { try { maybeTour3d(); } catch (e) {} }, 400);
  };
  const _cycleView = UI.cycleView;
  UI.cycleView = function () {
    if (Atlas3D.isOn()) {
      Atlas3D.cycleCam();
      update3DBtn();
      toast('3D 视角 · ' + Atlas3D.camName(), '再按 V 继续切换 · 也可直接拖动旋转', 'cyan');
      return;
    }
    return _cycleView.call(this);
  };
  UI.galleryHtml = function () { return galleryHtml(); };
  UI.bindGallery = function () { bindGallery(); };
  UI.stopGallery = function () { stopGallery(); };
  const _shareBody = UI.shareBody;
  UI.shareBody = function () {
    const base = _shareBody.call(this);
    const extra = `<div class="share-3d">
      <div class="share-3d-head"><span>3D 实景明信片 · BLENDER × THREE.JS</span><em>把此刻的朝圣路拍成一张海报</em></div>
      <div class="share-actions">
        <button class="btn-line gold" id="makePost3D">生成 3D 实景明信片</button>
        <button class="btn-line" id="openBoardBtn">看家乡远征榜</button>
        <button class="btn-line" id="openBookBtn">今日路书</button>
      </div>
      <div class="share-3d-head"><span>存档备份 · SAVE BACKUP</span><em>换手机 / 清缓存前，把这一程带走</em></div>
      <div class="share-actions">
        <button class="btn-line" id="openSaveBtn">存档备份 / 导入</button>
      </div>
      <img class="share-preview" id="post3dImg" style="display:none" alt="3D 实景明信片">
    </div>`;
    return base + extra;
  };
  const _bindDrawerBody = UI.bindDrawerBody;
  UI.bindDrawerBody = function () {
    _bindDrawerBody.call(this);
    const mp = document.getElementById('makePost3D');
    if (mp) mp.onclick = () => downloadPostcard3D();
    const ob = document.getElementById('openBoardBtn');
    if (ob) ob.onclick = () => { this.closeDrawer(); setTimeout(() => openBoard(), 60); };
    const obk = document.getElementById('openBookBtn');
    if (obk) obk.onclick = () => { this.closeDrawer(); setTimeout(() => openDailyBook(), 60); };
    const osv = document.getElementById('openSaveBtn');
    if (osv) osv.onclick = () => { this.closeDrawer(); setTimeout(() => openSave(), 60); };
  };
  const _renderModal = UI.renderModal;
  UI.renderModal = function () {
    const m = S && S.modal;
    // 路边有人：电影化对白（不遮挡 3D 场景）
    if (m && S.npc && (m.kind === 'npc' || m.kind === 'result')) {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = npcTalkHtml(m);
      document.body.classList.add('npc-talk');
      bindNpcTalk(m);
      this.updateTravelButton();
      return;
    }
    document.body.classList.remove('npc-talk');
    if (talkTyper) { clearInterval(talkTyper.timer); talkTyper = null; }
    if (m && m.kind === 'atlas-prayer') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = prayerHtml();
      bindPrayer();
      this.updateTravelButton();
      return;
    }
    if (m && m.kind === 'atlas-board') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = boardHtml();
      bindBoard();
      this.updateTravelButton();
      return;
    }
    if (m && m.kind === 'atlas-slip') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = slipHtml();
      bindSlip();
      this.updateTravelButton();
      return;
    }
    if (m && m.kind === 'atlas-book') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = dailyBookHtml();
      bindDailyBook();
      this.updateTravelButton();
      return;
    }
    if (m && m.kind === 'atlas-follow') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = followPanelHtml();
      bindFollowPanel();
      this.updateTravelButton();
      return;
    }
    if (m && m.kind === 'atlas-save') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = saveModalHtml();
      bindSaveModal();
      this.updateTravelButton();
      return;
    }
    if (m && m.kind === 'atlas-ios') {
      const root = $('#overlayRoot');
      if (root) root.innerHTML = iosGuideHtml();
      bindIosGuide();
      this.updateTravelButton();
      return;
    }
    return _renderModal.call(this);
  };
  // expose the live camera for float-text projection
  Object.defineProperty(window, '__atlasCam', { get() { try { return Atlas3D.cam; } catch (e) { return null; } }, configurable: true });

  const _sceneRender = Scene.render;
  Scene.render = function (dt) {
    if (Atlas3D.isOn()) { Atlas3D.render(dt); return; }
    return _sceneRender.call(Scene, dt);
  };

  return {
    attach, update3DBtn, toggle3D, openPrayer, openBoard, onWheelSpin,
    makePostcard3DAsync, downloadPostcard3D, ITEMS,
    openDailyBook, dailyProgress, dailyDone, claimDailyBook, updateBookChip,
    ensureDailyBook, NPC_ASK, NPC_FOLLOW, FOLLOW_BLURB,
    openFollow, FOLLOW_TALK, followTick, bookShareText, maybeTour3d, ensureStreak, streakBonus,
    openSave, saveExportCode, decodeSaveCode, openIosInstall,
  };
})();
