/* Perspective mesh and scroll beats. Decorative only, no network or form sends. */
(() => {
  'use strict';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'), pointer=matchMedia('(pointer: fine)');
  const form=document.getElementById('contact-preview');
  if(form)form.addEventListener('submit',e=>{e.preventDefault();const out=document.getElementById('form-status');if(out)out.textContent='This is a design preview. Nothing was sent. Use the official Festival website to contact the organizer.';});
  const stage=document.querySelector('[data-tilt]');
  if(stage&&pointer.matches){stage.addEventListener('pointermove',e=>{if(reduce.matches)return;const b=stage.getBoundingClientRect();stage.style.setProperty('--mx',((e.clientX-b.left)/b.width-.5)*24+'px');stage.style.setProperty('--my',((e.clientY-b.top)/b.height-.5)*18+'px');},{passive:true});stage.addEventListener('pointerleave',()=>{stage.style.setProperty('--mx','0px');stage.style.setProperty('--my','0px');});}
  const canvas=document.getElementById('sculpture'), section=document.querySelector('.preview-experience');
  if(!canvas||!section)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const cards=[...section.querySelectorAll('[data-scene]')], parent=canvas.parentElement;
  const pi2=Math.PI*2, rings=[{radius:1.37,tube:.155,angles:[.12,.15,-.66],color:[243,183,97]},{radius:1.16,tube:.14,angles:[1.22,.5,.35],color:[102,159,240]},{radius:.96,tube:.105,angles:[-.4,1.04,.17],color:[221,224,221]}];
  const spin=(x,y,z,a,b,c)=>{const cy=Math.cos(a),sy=Math.sin(a),cx=Math.cos(b),sx=Math.sin(b),cz=Math.cos(c),sz=Math.sin(c);const X=x*cy+z*sy,Z=-x*sy+z*cy,Y=y*cx-Z*sx;return [X*cz-Y*sz,X*sz+Y*cz,y*sx+Z*cx];};
  const mesh=rings.map(r=>{let points=[],normals=[];for(let i=0;i<48;i++)for(let j=0;j<10;j++){const u=i*pi2/48,w=j*pi2/10,cu=Math.cos(u),su=Math.sin(u),cv=Math.cos(w),sv=Math.sin(w),d=r.radius+r.tube*cv;points.push(spin(d*cu,r.tube*sv,d*su,...r.angles));normals.push(spin(cv*cu,sv,cv*su,...r.angles));}return {...r,points,normals};});
  let pending=0,lastActive=-1,near=true;
  function draw(progress){
    const width=canvas.clientWidth,height=canvas.clientHeight;if(width<1||height<1)return;
    const dpr=Math.min(1.65,devicePixelRatio||1);const W=Math.round(width*dpr),H=Math.round(height*dpr);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const scale=Math.min(width,height)*.24, cx=width*.5,cy=height*.46,p=reduce.matches?.24:progress;
    const yaw=-.53+p*3.2,pitch=.6+Math.sin(p*pi2*.8)*.32,roll=.17-p*.51, polygons=[];
    const projected=([x,y,z])=>{const zoom=4.9/(4.9-z);return [cx+x*scale*zoom,cy+y*scale*zoom];};
    for(const m of mesh){
      const mP=m.points.map(k=>spin(...k,yaw,pitch,roll)),xy=mP.map(projected),ns=m.normals.map(k=>spin(...k,yaw,pitch,roll));
      for(let i=0;i<48;i++)for(let j=0;j<10;j++){
        const next=(i+1)%48,w=(j+1)%10, idx=[i*10+j,next*10+j,next*10+w,i*10+w];
        const z=idx.reduce((val,k)=>val+mP[k][2],0)/4;
        const n=ns[idx[0]], light=Math.max(0,n[0]*-.43+n[1]*-.55+n[2]*.7), rim=Math.pow(Math.max(0,n[2]),10);
        const rgb=m.color.map((d,k)=>Math.round(Math.min(255,16+d*(.24+light*.83)+rim*(k===2?47:57))));
        polygons.push({z,idx,xy,col:'rgb('+rgb.join(',')+')'});
      }
    }
    polygons.sort((a,b)=>a.z-b.z);
    const shade=ctx.createRadialGradient(cx,cy+height*.29,4,cx,cy+height*.29,scale*1.43);
    shade.addColorStop(0,'rgba(0,6,20,.5)');shade.addColorStop(1,'rgba(0,6,20,0)');ctx.save();ctx.translate(0,(cy+height*.29)*.69);ctx.scale(1,.31);ctx.fillStyle=shade;ctx.fillRect(0,0,width,height*3);ctx.restore();
    for(const {idx,xy,col} of polygons){ctx.beginPath();idx.forEach((j,k)=>k?ctx.lineTo(...xy[j]):ctx.moveTo(...xy[j]));ctx.closePath();ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=.48;ctx.fill();ctx.stroke();}
    parent.classList.add('has-mesh');
  }
  function update(){pending=0;if(!near)return;const box=section.getBoundingClientRect(),den=Math.max(200,box.height-innerHeight), p=Math.max(0,Math.min(1,(innerHeight*.19-box.top)/den));const i=reduce.matches?0:Math.min(2,Math.floor(p*3));if(i!==lastActive){cards.forEach((x,k)=>x.classList.toggle('active',i===k));lastActive=i;}draw(p);}
  function schedule(){if(!pending)pending=requestAnimationFrame(update);}
  document.documentElement.classList.add('motion-scroll');
  if('IntersectionObserver' in window){new IntersectionObserver(e=>{near=e[0].isIntersecting;if(near)schedule();},{rootMargin:'250px'}).observe(section);}
  addEventListener('resize',schedule,{passive:true});addEventListener('scroll',schedule,{passive:true});reduce.addEventListener?.('change',schedule);schedule();
})();
