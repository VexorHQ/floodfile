// FloodFile hero: super-realistic 3D scene (Three.js, vendored).
// CC0 Poly Haven photo PBR textures + HDRI sky + GLTF fern/shrub/rock models,
// soft shadows, reflective water, full-page background, scroll dolly zoom.
// Scroll story: flood water recedes, house is restored (wet dark siding/roof
// dries to full color, glass clears, fence straightens, debris sinks away,
// shrubs/ferns regrow) as the reader scrolls the first ~1.4 viewports.
// Reduced-motion / no-WebGL = static frame / solid fallback.
(function () {
  var c = document.getElementById('bg3d'); if (!c) return;
  var calm = false; try { calm = localStorage.getItem('floodfile:calm-bg') === '1'; } catch(e) {}
  var reduced = calm || matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static\b/.test(location.search);
  var mobile = Math.min(innerWidth, innerHeight) < 640;
  Promise.all([import('./three.module.min.js'),import('./assets/loaders/GLTFLoader.js'),import('./assets/loaders/RGBELoader.js')]).then(function (mods) { var THREE=mods[0], GLTFLoader=mods[1].GLTFLoader, RGBELoader=mods[2].RGBELoader;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true }); }
    catch (e) { c.style.background = '#dcebf2'; return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    var scene = new THREE.Scene();
    var refresh = function () {};
    var manager = new THREE.LoadingManager(function () { refresh(); });
    scene.fog = new THREE.Fog(0xcfe0ea, 38, 105);
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 220);

    /* ---------- CC0 photo PBR textures (Poly Haven) ---------- */
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var texLoader = new THREE.TextureLoader(manager);
    function ptex(name, rx, ry, srgb) {
      var t = texLoader.load('assets/textures/' + name + '.jpg');
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
      t.anisotropy = 8; if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    function waterNormalCanvas() {
      var S = 256, h = new Float32Array(S * S);
      var v = document.createElement('canvas'); v.width = v.height = S;
      var x = v.getContext('2d');
      for (var i = 0; i < S * S; i++) h[i] = rnd();
      for (var pass = 0; pass < 3; pass++) {
        var h2 = new Float32Array(S * S);
        for (var yy = 0; yy < S; yy++) for (var xx = 0; xx < S; xx++) {
          var sm = 0;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++)
            sm += h[((yy + dy + S) % S) * S + ((xx + dx + S) % S)];
          h2[yy * S + xx] = sm / 9;
        }
        h = h2;
      }
      var img = x.createImageData(S, S);
      for (var y2 = 0; y2 < S; y2++) for (var x2 = 0; x2 < S; x2++) {
        var dxv = h[y2 * S + ((x2 + 1) % S)] - h[y2 * S + ((x2 - 1 + S) % S)];
        var dyv = h[((y2 + 1) % S) * S + x2] - h[((y2 - 1 + S) % S) * S + x2];
        var idx = (y2 * S + x2) * 4, str = 2.6;
        img.data[idx] = 128 - dxv * 255 * str;
        img.data[idx + 1] = 128 - dyv * 255 * str;
        img.data[idx + 2] = 255; img.data[idx + 3] = 255;
      }
      x.putImageData(img, 0, 0); return v;
    }
    var grassTex = ptex('grass_diff', 46, 30), grassNor = ptex('grass_nor', 46, 30, false);
    var sidingTex = ptex('siding_diff', 2.4, 1.6), sidingNor = ptex('siding_nor', 2.4, 1.6, false);
    var shingleTex = ptex('roof_diff', 4, 2.4), shingleNor = ptex('roof_nor', 4, 2.4, false);
    var brickTex = ptex('brick_diff', 1.2, 2), brickNor = ptex('brick_nor', 1.2, 2, false);
    var doorTex = ptex('wood_diff', 1, 1), deckTex = ptex('wood_diff', 3, 3), woodNor = ptex('wood_nor', 3, 3, false);
    var concTex = ptex('brick_diff', 4, 4);
    var waterNorm = new THREE.CanvasTexture(waterNormalCanvas());
    waterNorm.wrapS = waterNorm.wrapT = THREE.RepeatWrapping; waterNorm.repeat.set(7, 3);

    /* ---------- real HDRI sky (Poly Haven CC0) ---------- */
    scene.background = new THREE.Color(0xcfe0ea);
    new RGBELoader(manager).load('assets/sky.hdr', function (hdr) {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      scene.background = hdr; scene.backgroundIntensity = 0.85;
      scene.environment = hdr; scene.environmentIntensity = 0.75;
    });

    var sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
    sun.position.set(14, 17, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    sun.shadow.camera.left = -17; sun.shadow.camera.right = 17;
    sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -12;
    sun.shadow.camera.near = 2; sun.shadow.camera.far = 55;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    sun.target.position.set(2, 0, -2);
    scene.add(sun, sun.target);
    scene.add(new THREE.HemisphereLight(0xcfe6f7, 0x7d8a72, 0.5));

    function std(map, rough, extra) {
      var m = new THREE.MeshStandardMaterial(Object.assign(
        { map: map || null, roughness: rough == null ? .9 : rough, metalness: 0 }, extra || {}));
      return m;
    }
    function box(w, h, d, material, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
      (parent || scene).add(m); return m;
    }

    /* ---------- terrain with vertex-color blend ---------- */
    var tg = new THREE.PlaneGeometry(160, 100, 110, 72);
    var tp = tg.attributes.position, colors = [];
    for (var i = 0; i < tp.count; i++) {
      var vx = tp.getX(i), vy = tp.getY(i);
      var dHouse = Math.hypot(vx - 5, vy + 2.5);
      var lift = Math.max(0, dHouse - 9) * 0.05
        + Math.sin(vx * .16) * Math.cos(vy * .14) * .55
        + Math.sin(vx * .55 + vy * .4) * .12;
      if (vy < -6) lift -= (-6 - vy) * 0.16;           // dip toward water (front)
      tp.setZ(i, Math.max(lift, -1.6) * Math.min(1, dHouse / 7));
      var sand = THREE.MathUtils.clamp((-vy - 7.5) / 4, 0, 1);
      var col = new THREE.Color(1, 1, 1).lerp(new THREE.Color(1.45, 1.28, .92), sand);
      colors.push(col.r, col.g, col.b);
    }
    tg.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    tg.computeVertexNormals();
    var ground = new THREE.Mesh(tg, std(grassTex, 1, { vertexColors: true, color: 0xc9d6b8, normalMap: grassNor, normalScale: new THREE.Vector2(.7,.7) }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    /* ---------- water: reflective, animated normals ---------- */
    var water = new THREE.Mesh(new THREE.PlaneGeometry(160, 64, 1, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0x2c5566, roughness: 0.08, metalness: 0,
        normalMap: waterNorm, normalScale: new THREE.Vector2(.32, .32),
        transparent: true, opacity: .94, envMapIntensity: 1.5,
        clearcoat: .6, clearcoatRoughness: .12
      }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 1.05, 4);
    water.receiveShadow = true; scene.add(water);

    /* ---------- house (detailed architecture) ---------- */
    var house = new THREE.Group();
    var siding = std(sidingTex, .85, { normalMap: sidingNor, normalScale: new THREE.Vector2(.8,.8) });
    var trim = std(null, .55, { color: 0xf7f4ec });
    var conc = std(concTex, .95);
    box(7.4, .8, 5.9, conc, 0, .4, 0, house);                       // foundation
    box(7, 3.1, 5.5, siding, 0, 2.35, 0, house);                    // walls
    // gable ends (triangles)
    var gableShape = new THREE.Shape();
    gableShape.moveTo(-3.5, 0); gableShape.lineTo(3.5, 0); gableShape.lineTo(0, 2.05); gableShape.closePath();
    var gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: .18, bevelEnabled: false });
    [2.66, -2.84].forEach(function (z) {
      var gable = new THREE.Mesh(gableGeo, siding);
      gable.position.set(0, 3.9, z); gable.castShadow = gable.receiveShadow = true; house.add(gable);
    });
    // roof: two shingled slabs + ridge + fascia + gutters
    var roofMat = std(shingleTex, .95, { normalMap: shingleNor, normalScale: new THREE.Vector2(.9,.9) });
    var slope = Math.atan2(2.05, 3.5), slabLen = Math.hypot(3.5, 2.05) + .75;
    [-1, 1].forEach(function (s) {
      var slab = box(slabLen, .16, 6.5, roofMat, s * 1.92, 4.98, 0, house);
      slab.rotation.z = -s * slope;
      var fascia = box(.1, .3, 6.5, trim, s * 3.95, 3.86, 0, house);
      var gutter = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, 6.5, 12, 1, false, 0, Math.PI),
        std(null, .4, { color: 0xe8e6e0, metalness: .55 }));
      gutter.rotation.x = Math.PI / 2; gutter.rotation.z = Math.PI;
      gutter.position.set(s * 4.02, 3.74, 0); gutter.castShadow = true; house.add(gutter);
    });
    var ridge = box(.34, .14, 6.55, std(null, .9, { color: 0x3e3531 }), 0, 6.02, 0, house);
    // chimney
    box(.85, 2.5, .85, std(brickTex, .95, { normalMap: brickNor }), 2.1, 5.6, -1.1, house);
    box(1.05, .18, 1.05, conc, 2.1, 6.92, -1.1, house);
    // porch: deck, posts, flat roof, steps
    var deckMat = std(deckTex, .9, { normalMap: woodNor });
    box(4.6, .22, 1.9, deckMat, -0.7, .78, 3.65, house);
    [[-2.8, 4.45], [1.4, 4.45]].forEach(function (p) {
      var post = new THREE.Mesh(new THREE.CylinderGeometry(.1, .11, 2.7, 12), trim);
      post.position.set(p[0], 2.2, p[1]); post.castShadow = true; house.add(post);
    });
    var porchRoof = box(4.9, .14, 2.2, roofMat, -0.7, 3.62, 3.7, house);
    porchRoof.rotation.x = .1;
    for (var st = 0; st < 3; st++)
      box(1.5, .2, .42, deckMat, -1.7, .62 - st * .24, 4.78 + st * .36, house);
    // door with panels + handle + sidelight
    var door = box(1.05, 2.25, .1, std(doorTex, .72), -1.7, 1.95, 2.78, house);
    [[.62], [1.55]].forEach(function (py) {
      box(.78, .78, .04, std(null, .7, { color: 0x5d3a26 }), -1.7, py[0] + .85, 2.85, house);
    });
    var knob = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12),
      std(null, .25, { color: 0xc9a24d, metalness: .9 }));
    knob.position.set(-1.32, 1.9, 2.9); house.add(knob);
    box(1.25, 2.45, .07, trim, -1.7, 2.0, 2.74, house).position.z = 2.72;
    door.position.z = 2.8;
    // windows: frame, muntins, reflective glass, shutters, sill
    var glass = new THREE.MeshPhysicalMaterial({
      color: 0x9fc8dd, roughness: .05, metalness: 0, envMapIntensity: 1.8,
      transparent: true, opacity: .82, clearcoat: 1
    });
    var shutterMat = std(null, .8, { color: 0x33566b });
    function window_(x, y, z, ry) {
      var g = new THREE.Group();
      box(1.16, 1.5, .09, trim, 0, 0, 0, g);
      var pane = box(.98, 1.32, .05, glass, 0, 0, .045, g); pane.castShadow = false;
      box(.05, 1.32, .06, trim, 0, 0, .06, g);
      box(.98, .05, .06, trim, 0, 0, .06, g);
      box(1.34, .1, .2, trim, 0, -.82, .05, g);
      [-.82, .82].forEach(function (sx) {
        var sh = box(.42, 1.5, .05, shutterMat, sx, 0, .02, g);
        for (var l = 0; l < 6; l++) box(.36, .045, .02, shutterMat, sx, -.6 + l * .24, .055, g);
      });
      g.position.set(x, y, z); g.rotation.y = ry || 0; house.add(g);
    }
    window_(1.15, 2.55, 2.78); window_(2.75, 2.55, 2.78);
    window_(-3.53, 2.55, .4, -Math.PI / 2); window_(3.53, 2.55, -.6, Math.PI / 2);
    window_(0, 4.55, 2.88); // gable window (smaller look via same unit)
    house.position.set(5.4, 0, -2.6);
    house.rotation.y = -0.3;
    scene.add(house);
    var house2 = house.clone(true);           // neighbour house, restored in step
    house2.position.set(-10.5, 0, -7); house2.rotation.y = 0.55; house2.scale.setScalar(.82);
    scene.add(house2);

    /* ---------- path, fence, rocks, bushes ---------- */
    for (var i2 = 0; i2 < 6; i2++) {
      var stone = new THREE.Mesh(new THREE.CylinderGeometry(.55 + rnd() * .25, .62 + rnd() * .25, .12, 9), conc);
      stone.position.set(2.6 - i2 * .62, .05, 2.6 + i2 * 1.05);
      stone.rotation.y = rnd() * 3; stone.receiveShadow = stone.castShadow = true; scene.add(stone);
    }
    var fenceMat = std(deckTex, .95);
    for (var fx = -9; fx <= 1.5; fx += 1.5) box(.14, 1.05, .14, fenceMat, fx, .5, 4.6);
    [0.82, 0.42].forEach(function (fy) {
      var rail = box(11, .11, .06, fenceMat, -3.75, fy, 4.6); rail.name = 'fenceRail'; rail.rotation.z = .045;
    });
    /* ---------- GLTF nature models (Poly Haven CC0) ---------- */
    var gltf = new GLTFLoader(manager);
    var regrow = [], debris = [];
    function scatter(url, spots, kind) {
      gltf.load(url, function (g) {
        spots.forEach(function (p) {
          var m = g.scene.clone(true);
          m.position.set(p[0], p[2] || 0, p[1]);
          m.scale.setScalar(p[3] || 1);
          m.rotation.y = rnd() * 6.28;
          m.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(m);
          (kind === 'debris' ? debris : regrow).push({ m: m, s: p[3] || 1, y: p[2] || 0 });
        });
      });
    }
    scatter('assets/models/shrub_02/shrub_02.gltf',
      [[1.2,.9,0,1.5],[9.6,.6,0,1.7],[8.8,-5.6,0,1.9],[2.0,-5.9,0,1.6],[-4.5,-4.5,0,2.4],[-8,.5,0,2.1],[12,-4.5,0,2.6],[13,1.8,0,2.0],[-2.5,-7,0,2.8],[-11,-5,0,2.4],[15.5,-7,0,3.0],[-6.5,3.2,0,1.4]]);
    scatter('assets/models/fern_02/fern_02.gltf',
      [[.4,2.2,0,1.3],[3.2,.4,0,1.1],[8.2,1.6,0,1.4],[-1.8,3.4,0,1.2],[10.8,-1.5,0,1.5],[-5.8,1.8,0,1.3],[6.8,3.6,0,1.0]]);
    scatter('assets/models/rock_07/rock_07.gltf',
      [[-3.5,6.5,-.15,1.1],[10.5,5.5,-.2,1.5],[-7,8,-.1,.9],[12,-1,-.15,1.2],[.5,7.5,-.1,.8]], 'debris');

    /* ---------- sizing, scroll dolly, loop ---------- */
    function size() {
      var w = c.clientWidth, h = c.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    size(); addEventListener('resize', size);
    var target = 0, current = 0, raf, visible = true;
    function onScroll() {
      // full-page background: zoom across the first ~1.4 viewports of scroll
      target = Math.min(1, Math.max(0, scrollY / Math.max(1, innerHeight * 1.4)));
    }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var look = new THREE.Vector3();
    function frame(t) {
      current += (target - current) * .065;
      var e = current * current * (3 - 2 * current);           // smoothstep dolly
      var ang = .62 - e * .34;                                  // gentle orbit while zooming
      var dist = 27 - e * 11;
      camera.position.set(
        5.4 + Math.sin(ang) * dist,
        6.4 - e * 3.2,
        -2.6 + Math.cos(ang) * dist);
      look.set(4.6 - e * .6, 2.3 - e * .5, -1.8);
      camera.lookAt(look);
      waterNorm.offset.set(t * 0.000012, t * 0.00002);         // drifting ripples
      // flood recedes: waterline drops from porch height to below the bank
      water.position.y = 1.05 - e * 1.38 + Math.sin(t * 0.00045) * 0.02;
      water.material.opacity = .96 - e * .1;
      // house restored: wet, darkened materials dry back to full color
      siding.color.setRGB(.52 + e * .48, .47 + e * .53, .42 + e * .58);
      roofMat.color.setRGB(.55 + e * .45, .57 + e * .43, .55 + e * .45);
      glass.opacity = .38 + e * .44;
      scene.traverse(function (o) { if (o.name === 'fenceRail') o.rotation.z = .045 * (1 - e); });
      regrow.forEach(function (r) { var k = r.s * (.45 + e * .55); r.m.scale.setScalar(k); });
      debris.forEach(function (d) { d.m.position.y = d.y - e * .55; d.m.scale.setScalar(d.s * (1 - e * .35)); });
      renderer.render(scene, camera);
      if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    refresh = function () { if (reduced) frame(0); };
    if (reduced) { current = target = .3; frame(0); }
    else raf = requestAnimationFrame(frame);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(frame);
      else cancelAnimationFrame(raf);
    }).observe(c);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reduced && visible) raf = requestAnimationFrame(frame);
    });
  }).catch(function () { c.style.background = '#dcebf2'; });
})();
