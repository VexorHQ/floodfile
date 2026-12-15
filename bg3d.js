// Realistic scroll-zoom 3D scene (Three.js): house, terrain, water, trees.
// Camera dollies in as you scroll. Reduced-motion / no-WebGL = static frame.
(function(){
  var c=document.getElementById('bg3d'); if(!c) return;
  var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  import('./three.module.min.js').then(function(THREE){
    var renderer;
    try{ renderer=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true}); }
    catch(e){ c.style.background='#eef5f8'; return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    var scene=new THREE.Scene(); scene.fog=new THREE.Fog(0xeef5f8,18,42);
    var camera=new THREE.PerspectiveCamera(42,1,0.1,100);
    scene.add(new THREE.HemisphereLight(0xdff2ff,0x8a9a7a,1.15));
    var sun=new THREE.DirectionalLight(0xfff2dd,2.4); sun.position.set(6,10,4);
    sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
    var mat=function(col,rough){return new THREE.MeshStandardMaterial({color:col,roughness:rough==null?0.85:rough,metalness:0.02});};
    // terrain
    var ground=new THREE.Mesh(new THREE.PlaneGeometry(60,40,48,32),mat(0x9db98a,1));
    var pos=ground.geometry.attributes.position;
    for(var i=0;i<pos.count;i++){var x=pos.getX(i),y=pos.getY(i);
      pos.setZ(i,Math.max(0,(Math.abs(x)-7))*0.06+Math.sin(x*0.35)*Math.cos(y*0.3)*0.18);}
    ground.geometry.computeVertexNormals();
    ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
    // water plane (calm, reflective sheen — not cartoon waves)
    var water=new THREE.Mesh(new THREE.PlaneGeometry(60,14),
      new THREE.MeshPhysicalMaterial({color:0x2e7fa8,roughness:0.12,metalness:0,transparent:true,opacity:0.72,clearcoat:0.7}));
    water.rotation.x=-Math.PI/2; water.position.set(0,0.06,7.5); water.receiveShadow=true; scene.add(water);
    // house
    var house=new THREE.Group();
    var walls=new THREE.Mesh(new THREE.BoxGeometry(4.6,2.6,3.6),mat(0xf3ead9,0.9));
    walls.position.y=1.3; walls.castShadow=walls.receiveShadow=true; house.add(walls);
    var roofGeo=new THREE.CylinderGeometry(0.01,3.1,1.7,4,1);
    var roof=new THREE.Mesh(roofGeo,mat(0x8a4b38,0.95));
    roof.rotation.y=Math.PI/4; roof.scale.set(1.18,1,0.92); roof.position.y=3.45; roof.castShadow=true; house.add(roof);
    var door=new THREE.Mesh(new THREE.BoxGeometry(0.8,1.7,0.08),mat(0x5b3a2a,0.8));
    door.position.set(-0.9,0.85,1.84); house.add(door);
    [[0.9,1.55],[ -1.7,1.55]].forEach(function(p){
      var win=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.95,0.06),
        new THREE.MeshPhysicalMaterial({color:0xbfe3f2,roughness:0.08,metalness:0.1,clearcoat:1}));
      win.position.set(p[0],p[1],1.84); house.add(win);
      var frame=new THREE.Mesh(new THREE.BoxGeometry(1.05,0.08,0.07),mat(0xffffff,0.6));
      frame.position.set(p[0],p[1]+0.52,1.85); house.add(frame);});
    var chimney=new THREE.Mesh(new THREE.BoxGeometry(0.55,1.2,0.55),mat(0x9a6a58,0.95));
    chimney.position.set(1.5,3.9,-0.6); chimney.castShadow=true; house.add(chimney);
    house.position.set(5.2,0,-2.5); house.scale.setScalar(0.82); house.rotation.y=-0.32; scene.add(house);
    // trees
    [[-4.5,-3],[-6.5,0.5],[7.5,-4],[6,1.5],[-2.5,-5.5]].forEach(function(p,idx){
      var trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.2,1.4,8),mat(0x6b4a33,1));
      trunk.position.set(p[0],0.7,p[1]); trunk.castShadow=true; scene.add(trunk);
      var crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05+(idx%3)*0.22,1),mat(idx%2?0x5d8a5a:0x4e7d52,1));
      crown.position.set(p[0],2.1,p[1]); crown.castShadow=true; scene.add(crown);});
    function size(){var w=c.clientWidth,h=c.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
    size(); addEventListener('resize',size);
    var target=0,current=0,raf,visible=true;
    function onScroll(){
      var r=c.parentElement.getBoundingClientRect();
      target=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height*0.9)));
    }
    addEventListener('scroll',onScroll,{passive:true}); onScroll();
    function frame(t){
      current+=(target-current)*0.07;
      var z=21-current*8.5, y=7.4-current*3.6, x=9.5-current*4.2;
      camera.position.set(x,y,z);
      camera.lookAt(2.8,1.4,-1.6);
      water.position.y=0.06+Math.sin(t*0.0006)*0.015;
      renderer.render(scene,camera);
      if(!reduced&&visible&&!document.hidden) raf=requestAnimationFrame(frame);
    }
    if(reduced){current=0.25;frame(0);} else raf=requestAnimationFrame(frame);
    if('IntersectionObserver' in window){new IntersectionObserver(function(en){
      visible=en[0].isIntersecting;
      if(visible&&!reduced&&!document.hidden) raf=requestAnimationFrame(frame);
      else cancelAnimationFrame(raf);}).observe(c);}
    document.addEventListener('visibilitychange',function(){
      if(document.hidden)cancelAnimationFrame(raf);
      else if(!reduced&&visible)raf=requestAnimationFrame(frame);});
  }).catch(function(){ c.style.background='#eef5f8'; });
})();
