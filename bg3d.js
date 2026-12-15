// Lightweight canvas, mobile-safe, respects prefers-reduced-motion.
(function(){
  var c=document.getElementById('bg3d'); if(!c) return;
  var ctx=c.getContext('2d');
  var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W,H,DPR,t=0,raf;
  function size(){DPR=Math.min(devicePixelRatio||1,1.25);W=c.clientWidth;H=c.clientHeight;c.width=W*DPR;c.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
  size(); addEventListener('resize',size);
  function proj(x,y,z){var s=1/(0.35+z);return [W/2+x*W*0.55*s, H*0.92-(y+z*0.55)*H*s*0.9, s];}
  function draw(){
    t+=0.008;
    ctx.fillStyle='#e8f4f9'; ctx.fillRect(0,0,W,H);
    // terrain grid (3D projected, animated waves)
    for(var zi=0;zi<16;zi++){var z=zi/15;ctx.beginPath();
      for(var xi=0;xi<=40;xi++){var x=-1.2+xi*0.06;var y=Math.sin(x*3+t*2+z*5)*0.03*(1-z)+Math.cos(x*5-t+z*3)*0.015;
        var p=proj(x,y,z); xi?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
      ctx.strokeStyle='rgba(11,110,153,'+(0.05+z*0.18)+')';ctx.lineWidth=1.4;ctx.stroke();}
    // water band
    ctx.beginPath();
    for(var xi2=0;xi2<=40;xi2++){var x2=-1.2+xi2*0.06;var y2=0.02+Math.sin(x2*4+t*3)*0.012;var p2=proj(x2,y2,0.55);xi2?ctx.lineTo(p2[0],p2[1]):ctx.moveTo(p2[0],p2[1]);}
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle='rgba(46,196,230,.12)';ctx.fill();
    if(!reduced) raf=requestAnimationFrame(draw);
  }
  draw();
  var visible=true;
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible&&!reduced&&!document.hidden)draw();else cancelAnimationFrame(raf);}).observe(c);}
  document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else if(!reduced&&visible)draw();});
})();
