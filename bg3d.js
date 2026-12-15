// FloodFile hero: photorealistic-leaning 3D scene (Three.js, vendored).
// PBR materials with procedural canvas textures (grass, siding, shingles,
// brick, wood, bark, leaves, concrete), image-based lighting from a
// procedural sky, soft shadows, reflective water, scroll dolly zoom.
// Reduced-motion / no-WebGL = static frame / solid fallback.
(function () {
  var c = document.getElementById('bg3d'); if (!c) return;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static\b/.test(location.search);
  var mobile = Math.min(innerWidth, innerHeight) < 640;
  import('./three.module.min.js').then(function (THREE) {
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
    scene.fog = new THREE.Fog(0xcfe0ea, 38, 105);
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 220);

    /* ---------- procedural textures ---------- */
    function cnv(w, h) { var v = document.createElement('canvas'); v.width = w; v.height = h; return v; }
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function tex(canvas, rx, ry, srgb) {
      var t = new THREE.CanvasTexture(canvas);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
      t.anisotropy = 8; if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    function noiseOver(x, w, h, n, cols, aMin, aMax, sMin, sMax) {
      for (var i = 0; i < n; i++) {
        x.globalAlpha = aMin + rnd() * (aMax - aMin);
        x.fillStyle = cols[(rnd() * cols.length) | 0];
        var s = sMin + rnd() * (sMax - sMin);
        x.fillRect(rnd() * w, rnd() * h, s, s * (0.4 + rnd()));
      }
      x.globalAlpha = 1;
    }
    // grass: layered green speckle + blade strokes
    function grassCanvas() {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = '#7a8a68'; x.fillRect(0, 0, 512, 512);
      noiseOver(x, 512, 512, 2600, ['#67785a', '#7d8f6a', '#8a9a76', '#718264', '#95a482'], .25, .7, 6, 26);
      for (var i = 0; i < 9000; i++) {
        x.globalAlpha = .35 + rnd() * .55;
        x.strokeStyle = ['#7d9070', '#8fa07c', '#5f7052', '#a3b08e'][(rnd() * 4) | 0];
        var px = rnd() * 512, py = rnd() * 512, l = 3 + rnd() * 6;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 3, py - l); x.stroke();
      }
      x.globalAlpha = 1; return v;
    }
    // horizontal lap siding, warm white
    function sidingCanvas() {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = '#e9e2d2'; x.fillRect(0, 0, 512, 512);
      var rowH = 42;
      for (var y = 0; y < 512; y += rowH) {
        var g = x.createLinearGradient(0, y, 0, y + rowH);
        g.addColorStop(0, '#f4eee0'); g.addColorStop(.78, '#e6ddcb'); g.addColorStop(.94, '#c9bda2'); g.addColorStop(1, '#a99a7e');
        x.fillStyle = g; x.fillRect(0, y, 512, rowH);
        x.fillStyle = 'rgba(90,75,55,.5)'; x.fillRect(0, y + rowH - 2, 512, 2);
      }
      noiseOver(x, 512, 512, 1500, ['#ddd2ba', '#f7f2e4', '#d3c6a8'], .08, .3, 2, 9);
      return v;
    }
    // asphalt shingles
    function shingleCanvas() {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = '#4a403c'; x.fillRect(0, 0, 512, 512);
      var rh = 46, rw = 86;
      for (var r = 0, y = 0; y < 512; y += rh, r++) {
        for (var px = -rw; px < 512 + rw; px += rw) {
          var ox = px + (r % 2 ? rw / 2 : 0);
          var tone = 58 + rnd() * 26;
          x.fillStyle = 'rgb(' + (tone + 14) + ',' + tone + ',' + (tone - 6) + ')';
          x.fillRect(ox + 2, y + 2, rw - 4, rh - 3);
          x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(ox + 2, y + rh - 7, rw - 4, 5);
          x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(ox + 2, y + 2, rw - 4, 3);
        }
      }
      noiseOver(x, 512, 512, 9000, ['#6b5d55', '#3c3330', '#7d6e63', '#544842'], .2, .6, 1, 3);
      return v;
    }
    // brick
    function brickCanvas() {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = '#b8a894'; x.fillRect(0, 0, 512, 512);
      var bh = 34, bw = 104;
      for (var r = 0, y = 0; y < 512; y += bh, r++) {
        for (var px = -bw; px < 512 + bw; px += bw) {
          var ox = px + (r % 2 ? bw / 2 : 0);
          var R = 128 + rnd() * 44, G = 66 + rnd() * 26, B = 50 + rnd() * 20;
          x.fillStyle = 'rgb(' + (R | 0) + ',' + (G | 0) + ',' + (B | 0) + ')';
          x.fillRect(ox + 3, y + 3, bw - 6, bh - 6);
          x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(ox + 3, y + 3, bw - 6, 4);
          x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(ox + 3, y + bh - 8, bw - 6, 5);
        }
      }
      noiseOver(x, 512, 512, 5000, ['#8a4c38', '#c07a5c', '#75402e'], .12, .4, 1, 4);
      return v;
    }
    // wood planks (door / deck)
    function woodCanvas(base, dark) {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = base; x.fillRect(0, 0, 512, 512);
      var pw = 86;
      for (var px = 0; px < 512; px += pw) {
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(px, 0, 3, 512);
        x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(px + 3, 0, 3, 512);
        for (var i = 0; i < 46; i++) {
          x.globalAlpha = .12 + rnd() * .3; x.strokeStyle = dark;
          var gx = px + 6 + rnd() * (pw - 12);
          x.beginPath(); x.moveTo(gx, 0);
          x.bezierCurveTo(gx + (rnd() - .5) * 7, 170, gx + (rnd() - .5) * 7, 340, gx + (rnd() - .5) * 5, 512);
          x.stroke();
        }
        x.globalAlpha = 1;
      }
      return v;
    }
    // bark
    function barkCanvas() {
      var v = cnv(256, 512), x = v.getContext('2d');
      x.fillStyle = '#5a4433'; x.fillRect(0, 0, 256, 512);
      for (var i = 0; i < 220; i++) {
        x.globalAlpha = .3 + rnd() * .5;
        x.fillStyle = ['#3f2f22', '#6e5540', '#7d6450', '#2f2318'][(rnd() * 4) | 0];
        var px = rnd() * 256; x.fillRect(px, rnd() * 512 - 60, 3 + rnd() * 9, 60 + rnd() * 190);
      }
      x.globalAlpha = 1; return v;
    }
    // leaf cluster
    function leafCanvas() {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = '#55684e'; x.fillRect(0, 0, 512, 512);
      for (var i = 0; i < 5200; i++) {
        var px = rnd() * 512, py = rnd() * 512, s = 5 + rnd() * 11, a = rnd() * Math.PI;
        x.save(); x.translate(px, py); x.rotate(a);
        x.globalAlpha = .55 + rnd() * .45;
        x.fillStyle = ['#61755a', '#6e8264', '#4d5f47', '#7c9070', '#8a9c7c', '#43543e'][(rnd() * 6) | 0];
        x.beginPath(); x.ellipse(0, 0, s, s * .42, 0, 0, 7); x.fill(); x.restore();
      }
      x.globalAlpha = 1; return v;
    }
    // concrete
    function concreteCanvas() {
      var v = cnv(512, 512), x = v.getContext('2d');
      x.fillStyle = '#a9a49a'; x.fillRect(0, 0, 512, 512);
      noiseOver(x, 512, 512, 9000, ['#97928a', '#bab5ab', '#8b867d', '#c4bfb4'], .15, .5, 1, 5);
      noiseOver(x, 512, 512, 260, ['#7e796f', '#c9c4b9'], .1, .3, 8, 40);
      return v;
    }
    // water normal map from blurred noise heightfield (Sobel)
    function waterNormalCanvas() {
      var S = 256, h = new Float32Array(S * S), v = cnv(S, S), x = v.getContext('2d');
      for (var i = 0; i < S * S; i++) h[i] = rnd();
      for (var pass = 0; pass < 3; pass++) {
        var h2 = new Float32Array(S * S);
        for (var yy = 0; yy < S; yy++) for (var xx = 0; xx < S; xx++) {
          var s = 0;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++)
            s += h[((yy + dy + S) % S) * S + ((xx + dx + S) % S)];
          h2[yy * S + xx] = s / 9;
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
    // equirect sky for IBL + background
    function skyCanvas() {
      var v = cnv(1024, 512), x = v.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#6f9cbd'); g.addColorStop(.42, '#b3d2e6');
      g.addColorStop(.55, '#d9ecf5'); g.addColorStop(.58, '#eef3ec');
      g.addColorStop(.62, '#a8b59a'); g.addColorStop(1, '#77876a');
      x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
      // sun glow
      var sx = 740, sy = 128;
      var rg = x.createRadialGradient(sx, sy, 4, sx, sy, 190);
      rg.addColorStop(0, 'rgba(255,250,230,1)'); rg.addColorStop(.12, 'rgba(255,240,200,.85)');
      rg.addColorStop(1, 'rgba(255,240,200,0)');
      x.fillStyle = rg; x.fillRect(0, 0, 1024, 512);
      // soft clouds
      for (var i = 0; i < 46; i++) {
        var cx = rnd() * 1024, cy = 40 + rnd() * 190, r = 26 + rnd() * 74;
        var cg = x.createRadialGradient(cx, cy, 2, cx, cy, r);
        cg.addColorStop(0, 'rgba(255,255,255,' + (0.32 + rnd() * 0.4) + ')');
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = cg;
        x.save(); x.translate(cx, cy); x.scale(1, .36); x.translate(-cx, -cy);
        x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore();
      }
      return v;
    }

    var grassTex = tex(grassCanvas(), 64, 42);
    var sidingTex = tex(sidingCanvas(), 3, 2);
    var shingleTex = tex(shingleCanvas(), 5, 3);
    var brickTex = tex(brickCanvas(), 1.4, 2.2);
    var doorTex = tex(woodCanvas('#6d4630', '#3f2718'), 1, 1);
    var deckTex = tex(woodCanvas('#8a6b4e', '#5d4630'), 3, 3);
    var barkTex = tex(barkCanvas(), 2, 2);
    var leafTex = tex(leafCanvas(), 2, 2);
    var concTex = tex(concreteCanvas(), 4, 4);
    var waterNorm = tex(waterNormalCanvas(), 7, 3, false);

    /* ---------- sky, environment, lights ---------- */
    var skyTex = tex(skyCanvas(), 1, 1);
    skyTex.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = skyTex;
    scene.backgroundIntensity = 0.92;
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(skyTex).texture;
    scene.environmentIntensity = 0.55;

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
      if (map) { m.bumpMap = map; m.bumpScale = 0.6; }
      return m;
    }
    function box(w, h, d, material, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
      (parent || scene).add(m); return m;
    }

    /* ---------- terrain with vertex-color blend ---------- */
    var tg = new THREE.PlaneGeometry(90, 60, 110, 72);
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
    var ground = new THREE.Mesh(tg, std(grassTex, 1, { vertexColors: true }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    /* ---------- water: reflective, animated normals ---------- */
    var water = new THREE.Mesh(new THREE.PlaneGeometry(90, 26, 1, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0x3d6e80, roughness: 0.06, metalness: 0,
        normalMap: waterNorm, normalScale: new THREE.Vector2(.55, .55),
        transparent: true, opacity: .88, envMapIntensity: 1.5,
        clearcoat: .6, clearcoatRoughness: .12
      }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.28, 17.5);
    water.receiveShadow = true; scene.add(water);

    /* ---------- house (detailed architecture) ---------- */
    var house = new THREE.Group();
    var siding = std(sidingTex, .82);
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
    var roofMat = std(shingleTex, .96);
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
    box(.85, 2.5, .85, std(brickTex, .95), 2.1, 5.6, -1.1, house);
    box(1.05, .18, 1.05, conc, 2.1, 6.92, -1.1, house);
    // porch: deck, posts, flat roof, steps
    var deckMat = std(deckTex, .9);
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

    /* ---------- path, fence, rocks, bushes ---------- */
    for (var i2 = 0; i2 < 6; i2++) {
      var stone = new THREE.Mesh(new THREE.CylinderGeometry(.55 + rnd() * .25, .62 + rnd() * .25, .12, 9), conc);
      stone.position.set(2.6 - i2 * .62, .05, 2.6 + i2 * 1.05);
      stone.rotation.y = rnd() * 3; stone.receiveShadow = stone.castShadow = true; scene.add(stone);
    }
    var fenceMat = std(deckTex, .95);
    for (var fx = -9; fx <= 1.5; fx += 1.5) box(.14, 1.05, .14, fenceMat, fx, .5, 4.6);
    [0.82, 0.42].forEach(function (fy) {
      var rail = box(11, .11, .06, fenceMat, -3.75, fy, 4.6); rail.rotation.z = .004;
    });
    function displaced(geo, amt) {
      var p = geo.attributes.position, v = new THREE.Vector3();
      for (var j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j);
        var n = 1 + (Math.sin(v.x * 5.1) * Math.cos(v.y * 4.3 + v.z * 3.7)) * amt + (rnd() - .5) * amt;
        p.setXYZ(j, v.x * n, v.y * n, v.z * n);
      }
      geo.computeVertexNormals(); return geo;
    }
    var leafMat = std(leafTex, 1);
    [[1.2, .9], [9.6, .6], [8.8, -5.4], [2.2, -5.8]].forEach(function (p) {
      var bush = new THREE.Mesh(displaced(new THREE.IcosahedronGeometry(.75, 3), .16), leafMat);
      bush.position.set(p[0], .55, p[1]); bush.scale.y = .78;
      bush.castShadow = bush.receiveShadow = true; scene.add(bush);
    });
    var rockMat = std(concTex, 1, { color: 0x9a968e });
    [[-3.5, 6.5, .8], [10.5, 5.5, 1.1], [-7, 8, .6], [12, -1, .9]].forEach(function (p) {
      var rock = new THREE.Mesh(displaced(new THREE.DodecahedronGeometry(p[2], 1), .22), rockMat);
      rock.position.set(p[0], p[2] * .42, p[1]); rock.rotation.set(rnd() * 3, rnd() * 3, 0);
      rock.castShadow = rock.receiveShadow = true; scene.add(rock);
    });

    /* ---------- trees: branched trunks + layered foliage ---------- */
    var barkMat = std(barkTex, 1);
    function tree(x, z, s) {
      var g = new THREE.Group();
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(.17 * s, .3 * s, 2.6 * s, 10), barkMat);
      trunk.position.y = 1.3 * s; trunk.castShadow = true; g.add(trunk);
      for (var b = 0; b < 4; b++) {
        var br = new THREE.Mesh(new THREE.CylinderGeometry(.05 * s, .1 * s, 1.7 * s, 7), barkMat);
        br.position.set(Math.cos(b * 1.7) * .55 * s, (2.6 + b * .28) * s, Math.sin(b * 1.7) * .55 * s);
        br.rotation.z = Math.cos(b * 1.7) * .75; br.rotation.x = -Math.sin(b * 1.7) * .75;
        br.castShadow = true; g.add(br);
      }
      [[0, 4.15, 0, 1.75], [-1.05, 3.5, .3, 1.2], [1.05, 3.6, -.25, 1.25], [.25, 3.35, .95, 1.05], [-.3, 3.45, -.95, 1.1]]
        .forEach(function (f) {
          var blob = new THREE.Mesh(displaced(new THREE.IcosahedronGeometry(f[3] * s, 3), .14), leafMat);
          blob.position.set(f[0] * s, f[1] * s, f[2] * s);
          blob.castShadow = blob.receiveShadow = true; g.add(blob);
        });
      g.position.set(x, 0, z); g.rotation.y = rnd() * 6.28; scene.add(g);
    }
    tree(-5.5, -3.5, 1.15); tree(-8.5, .5, .95); tree(11.5, -4.5, 1.25);
    tree(12.5, 1.8, .9); tree(-3, -6.5, 1.35); tree(-11, -5, 1.05); tree(15, -7, 1.4);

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
      var dist = 34 - e * 16;
      camera.position.set(
        5.4 + Math.sin(ang) * dist,
        8.6 - e * 4.9,
        -2.6 + Math.cos(ang) * dist);
      look.set(4.6 - e * .6, 2.3 - e * .5, -1.8);
      camera.lookAt(look);
      waterNorm.offset.set(t * 0.000012, t * 0.00002);         // drifting ripples
      water.position.y = -0.28 + Math.sin(t * 0.00045) * 0.02;
      renderer.render(scene, camera);
      if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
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
