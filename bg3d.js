// Animated 3D background: projected terrain + water contours + houses.
// Lightweight canvas, mobile-safe, respects prefers-reduced-motion.
(function(){
  var c=document.getElementById('bg3d'); if(!c) return;
  var ctx=c.getContext('2d');
  var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W,H,DPR,t=0,raf;
  function size(){DPR=Math.min(devicePixelRatio||1,1.25);W=c.clientWidth;H=c.clientHeight;c.width=W*DPR;c.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
  size(); addEventListener('resize',size);
  var houses=[]; for(var i=0;i<14;i++) houses.push({x:-1+i*0.16+((i*37)%10)/90,z:0.25+((i*53)%60)/100,h:0.05+((i*29)%40)/600,c:['#ff7a59','#ffb703','#7b61ff','#00b4d8','#06d6a0'][i%5]});
  function proj(x,y,z){var s=1/(0.35+z);return [W/2+x*W*0.55*s, H*0.92-(y+z*0.55)*H*s*0.9, s];}
  function draw(){
    t+=0.008;
    var g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#aee7ff'); g.addColorStop(.55,'#d8f7ff'); g.addColorStop(1,'#fff3d6');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    // sun
    ctx.fillStyle='rgba(255,183,3,.85)'; ctx.beginPath(); ctx.arc(W*0.94,H*0.10,20,0,7); ctx.fill();
    // terrain grid (3D projected, animated waves)
    for(var zi=0;zi<16;zi++){var z=zi/15;ctx.beginPath();
      for(var xi=0;xi<=40;xi++){var x=-1.2+xi*0.06;var y=Math.sin(x*3+t*2+z*5)*0.03*(1-z)+Math.cos(x*5-t+z*3)*0.015;
        var p=proj(x,y,z); xi?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
      ctx.strokeStyle='rgba(0,119,182,'+(0.10+z*0.35)+')';ctx.lineWidth=1.4;ctx.stroke();}
    // water band
    ctx.beginPath();
    for(var xi2=0;xi2<=40;xi2++){var x2=-1.2+xi2*0.06;var y2=0.02+Math.sin(x2*4+t*3)*0.012;var p2=proj(x2,y2,0.55);xi2?ctx.lineTo(p2[0],p2[1]):ctx.moveTo(p2[0],p2[1]);}
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle='rgba(0,180,216,.20)';ctx.fill();
    // houses with bobbing roofs
    houses.forEach(function(hs,i){var bob=Math.sin(t*2+i)*0.004;var base=proj(hs.x,bob,hs.z);var s=base[2];var w=34*s,hh=hs.h*H*s;
      ctx.fillStyle='rgba(255,255,255,.92)';ctx.fillRect(base[0]-w/2,base[1]-hh,w,hh);
      ctx.fillStyle=hs.c;ctx.beginPath();ctx.moveTo(base[0]-w*0.62,base[1]-hh);ctx.lineTo(base[0],base[1]-hh-w*0.42);ctx.lineTo(base[0]+w*0.62,base[1]-hh);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(23,50,58,.75)';ctx.fillRect(base[0]-w*0.11,base[1]-hh*0.55,w*0.22,hh*0.55);});
    if(!reduced) raf=requestAnimationFrame(draw);
  }
  draw();
  var visible=true;
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible&&!reduced&&!document.hidden)draw();else cancelAnimationFrame(raf);}).observe(c);}
  document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else if(!reduced&&visible)draw();});
})();
