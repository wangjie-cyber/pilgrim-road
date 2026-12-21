/* ============================================================
   ATLAS GLB — 极简 glTF 2.0 二进制加载器（无外部依赖）
   读取 Blender 导出的 GLB：节点树 / 多材质 / 索引 / 自发光。
   顶点色、贴图均不需要；平面着色由 Three.js 在着色器里完成。
   ============================================================ */
const AtlasGLB = (() => {
  const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  function decode(b64) {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  function parseGLB(b64) {
    const buf = decode(b64);
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('ATLAS: not a GLB');
    let off = 12, json = null, bin = null;
    while (off + 8 <= buf.byteLength) {
      const len = dv.getUint32(off, true);
      const type = dv.getUint32(off + 4, true);
      const chunk = buf.slice(off + 8, off + 8 + len);
      if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder('utf-8').decode(chunk));
      else if (type === 0x004E4942) bin = chunk;
      off += 8 + len;
    }
    if (!json || !bin) throw new Error('ATLAS: bad GLB chunks');
    return { json, bin };
  }

  function readAccessor(json, bin, idx) {
    const acc = json.accessors[idx];
    const bv = json.bufferViews[acc.bufferView];
    const n = NUM[acc.type] || 1;
    const Ctor = COMP[acc.componentType] || Float32Array;
    const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride || Ctor.BYTES_PER_ELEMENT * n;
    const out = new Ctor(acc.count * n);
    if (stride === Ctor.BYTES_PER_ELEMENT * n) {
      out.set(new Ctor(bin, base, acc.count * n));
      return out;
    }
    const dv = new DataView(bin);
    for (let i = 0; i < acc.count; i++) {
      for (let k = 0; k < n; k++) {
        const o = base + i * stride + k * Ctor.BYTES_PER_ELEMENT;
        out[i * n + k] = Ctor === Float32Array ? dv.getFloat32(o, true)
          : Ctor === Uint16Array ? dv.getUint16(o, true)
          : Ctor === Uint32Array ? dv.getUint32(o, true)
          : Ctor === Int16Array ? dv.getInt16(o, true)
          : dv.getUint8(o);
      }
    }
    return out;
  }

  function makeMaterial(m, cache) {
    const pbr = m.pbrMetallicRoughness || {};
    const c = pbr.baseColorFactor || [0.8, 0.8, 0.8, 1];
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(c[0], c[1], c[2]),
      roughness: pbr.roughnessFactor == null ? 0.86 : pbr.roughnessFactor,
      metalness: pbr.metallicFactor == null ? 0.0 : pbr.metallicFactor,
      flatShading: true,
      side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    mat.name = (m.name || 'mat').replace(/\.\d+$/, '');
    if (m.emissiveFactor) {
      const e = m.emissiveFactor;
      mat.emissive = new THREE.Color().setRGB(e[0], e[1], e[2]);
      const st = (m.extensions && m.extensions.KHR_materials_emissive_strength && m.extensions.KHR_materials_emissive_strength.emissiveStrength) || 1;
      mat.emissiveIntensity = st;
    }
    return mat;
  }

  /**
   * build(base64) -> THREE.Group (clonable, shares geometry & materials via userData)
   */
  function build(b64, opts) {
    const o = opts || {};
    const { json, bin } = parseGLB(b64);
    const mats = (json.materials || []).map(m => makeMaterial(m));
    const fallback = new THREE.MeshStandardMaterial({ color: 0x8899aa, roughness: .9, flatShading: true });
    const root = new THREE.Group();
    let tris = 0, meshes = 0;

    function addNode(ni, parent) {
      const n = json.nodes[ni];
      let obj = null;
      if (n.mesh != null) {
        const mesh = json.meshes[n.mesh];
        obj = new THREE.Group();
        for (const prim of mesh.primitives) {
          const geo = new THREE.BufferGeometry();
          const pos = readAccessor(json, bin, prim.attributes.POSITION);
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          if (prim.indices != null) {
            const idx = readAccessor(json, bin, prim.indices);
            geo.setIndex(new THREE.BufferAttribute(idx, 1));
            tris += idx.length / 3;
          } else tris += pos.length / 9;
          // shadow coords need a valid normal attribute (otherwise normalize(0) => NaN)
          if (!geo.attributes.normal) geo.computeVertexNormals();
          const material = prim.material != null ? mats[prim.material] : fallback;
          const m = new THREE.Mesh(geo, material);
          m.castShadow = o.shadows !== false;
          m.receiveShadow = o.shadows !== false;
          m.frustumCulled = true;
          obj.add(m);
          meshes++;
        }
      } else {
        obj = new THREE.Group();
      }
      obj.name = n.name || '';
      if (n.translation) obj.position.fromArray(n.translation);
      if (n.rotation) obj.quaternion.fromArray(n.rotation);
      if (n.scale) obj.scale.fromArray(n.scale);
      if (parent) parent.add(obj);
      if (n.children) for (const c of n.children) addNode(c, obj);
      return obj;
    }

    for (const ni of (json.scenes[json.scene || 0].nodes || [])) addNode(ni, root);
    root.userData.tris = Math.round(tris);
    root.userData.meshes = meshes;
    root.userData.nodes = {};
    root.traverse(x => { if (x.name) root.userData.nodes[x.name] = x; });
    root.userData.materials = mats;
    return root;
  }

  /** clone a template group, keeping shared geometries/materials */
  function clone(tpl) {
    const c = tpl.clone(true);
    c.userData.nodes = {};
    c.traverse(x => { if (x.name) c.userData.nodes[x.name] = x; });
    c.userData.materials = tpl.userData.materials;
    c.userData.tris = tpl.userData.tris;
    return c;
  }

  /** tint all meshes whose material name matches (regex or substring), e.g. tint(g, 'M_cyan', '#ff63d6') */
  function tint(group, nameLike, hex) {
    const col = new THREE.Color(hex);
    group.traverse(x => {
      if (!x.isMesh) return;
      const list = Array.isArray(x.material) ? x.material : [x.material];
      list.forEach(m => {
        if (m.name && m.name.indexOf(nameLike) >= 0) {
          if (!m.userData._tinted) {
            const nm = m.clone(); nm.userData._tinted = true; x.material = nm;
          }
          x.material.color.copy(col);
          if (x.material.emissive && x.material.emissiveIntensity > 0) x.material.emissive.copy(col);
        }
      });
    });
    return group;
  }

  return { build, clone, tint, parseGLB };
})();
