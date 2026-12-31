/* Ironside Extraction Ark. Units use +Z forward and +Y up.
   Hard-surface panels are accumulated directly into a few vertex-colour batches. */
function makeArk() {
  const T=THREE, ark=new T.Group(), point=(x,y,z)=>new T.Vector3(x,y,z);
  ark.name='Ironside Extraction Ark';
  const {sin,cos,PI}=Math, both=[-1,1], up=point(0,1,0), front=point(0,0,1);
  const ice=0xe7e6dc, pearl=0xc6c7c1, steel=0x849099, zinc=0x505e69, grey=0x303943,
    black=0x19202b, seam=0x0b141c, yellow=0xf5ac32, orange=0xff6224, blue=0x31dffc,
    white=0xe4ffff;
  const positions=[[],[],[],[]], colors=[[],[],[],[]], palette=new Map();
  const lit=1, energy=2, plume=3, uv=[], axes=[];
  // The jet and its halo are projected together as a single soft edged ribbon.
  // Carry the actual endpoints in position for bounds and distance culling.
  function flare(p,d,length,radius,kind) {
    for(const [x,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      const pos=axis(p,d,length*v);
      positions[plume].push(pos.x,pos.y,pos.z);
      axes.push(d.x,d.y,d.z,radius);
      uv.push(x,v,kind);
    }
  }
  function tri(a,b,c,tint,batch=0) {
    if (!palette.has(tint)) palette.set(tint,new T.Color(tint));
    const {r,g,b:bl}=palette.get(tint);
    positions[batch].push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    colors[batch].push(r,g,bl,r,g,bl,r,g,bl);
  }
  function panel(a,b,c,d,tint,batch) {
    tri(a,b,c,tint,batch); tri(a,c,d,tint,batch);
  }
  function sides(lo,hi,tint,batch) {
    for(let i=0;i<lo.length;i++) {
      const j=(i+1)%lo.length;
      panel(lo[i],lo[j],hi[j],hi[i],Array.isArray(tint)?tint[i%tint.length]:tint,batch);
    }
  }
  function cap(ring,tint,batch) {
    for (let i=2;i<ring.length;i++) tri(ring[0],ring[i-1],ring[i],tint,batch);
  }
  function mix(a,b,t) {return a.clone().lerp(b,t)}
  function axis(p,dir,t) {return p.clone().addScaledVector(dir,t)}
  // Local basis for a beam or turned assembly.
  function basis(d) {
    const u=point(0,0,0).crossVectors(d,Math.abs(d.z)<.95?front:up).normalize();
    return [u,d.clone().cross(u)];
  }
  function rect(origin,u,v,s,t) {
    return [[-s,-t],[s,-t],[s,t],[-s,t]].map(([a,b])=>axis(axis(origin,u,a),v,b));
  }
  function bar(a,b,width,tint,depth=width,batch) {
    const [u,v]=basis(b.clone().sub(a).normalize());
    const end=p=>rect(p,u,v,width/2,depth/2);
    const lo=end(a),hi=end(b);
    sides(lo,hi,tint,batch); cap(lo.reverse(),tint,batch); cap(hi,tint,batch);
  }
  function box(x,y,z,w,h,d,tint,batch) {
    const end=height=>[point(x-w/2,height,z+d/2),point(x+w/2,height,z+d/2),
      point(x+w/2,height,z-d/2),point(x-w/2,height,z-d/2)];
    const a=end(y-h/2),b=end(y+h/2);
    sides(a,b,tint,batch);cap(a.reverse(),tint,batch);cap(b,tint,batch);
  }
  function round(p,d,t,r,n=12) {
    const [u,v]=basis(d),center=axis(p,d,t);
    return Array.from({length:n},(_,i)=>{
      const a=(i+.5)*PI*2/n;return axis(axis(center,u,r*cos(a)),v,r*sin(a));
    });
  }
  function lathe(p,d,profile,n=12) {
    let last;
    for(const [t,r,c,batch] of profile) {
      const ring=round(p,d,t,r,n);
      if(last) sides(last,ring,c,batch);
      else cap(ring.slice().reverse(),c,batch);
      last=ring;
    }
    const [, ,tint,batch]=profile[profile.length-1];
    cap(last,tint,batch);
  }
  // A chamfered octagon. Each span is kept intact for trusses and armour seams.
  function deck(y,w,d,cut,z=0) {
    return [[-w+cut,d],[w-cut,d],[w,d-cut],[w,-d+cut],[w-cut,-d],
      [-w+cut,-d],[-w,-d+cut],[-w,d-cut]].map(([x,f])=>point(x,y,z+f));
  }
  function border(ring,size,tint,batch) {
    ring.forEach((a,i)=>bar(a,ring[(i+1)%ring.length],size,tint,size,batch));
  }
  function tier(lo,hi,color,top=color) {sides(lo,hi,color);cap(hi,top)}
  function stripePanel(a,b,c,d) {
    panel(a,b,c,d,black);
    // Inset each diagonal to avoid painting over the machined edges.
    const ab=b.clone().sub(a),ac=d.clone().sub(a);
    const lift=ab.clone().cross(ac).normalize().multiplyScalar(.009);
    function uv(x,y) {return mix(mix(a,b,x),mix(d,c,x),y).add(lift)}
    for(let i=0;i<4;i++){
      const x=i*.235;
      panel(uv(x,0),uv(x+.116,0),uv(x+.26,1),uv(x+.145,1),yellow);
    }
  }
  function truss(a,b,depth,step,tint) {
    const n=Math.ceil(a.distanceTo(b)/step);
    const vertex=(i,high)=>axis(mix(a,b,i/n),up,high?depth:0);
    bar(a,b,.066,tint);
    bar(vertex(0,true),vertex(n,true),.065,tint);
    for(let i=0;i<n;i++){
      bar(vertex(i,i%2),vertex(i+1,!(i%2)),.047,tint);
      if(i%4===0) bar(vertex(i,0),vertex(i,1),.045,tint);
    }
  }
  // Keel, sloping reinforced glacis and the open steel lattice under the flight deck.
  const keel=deck(-1.97,2.25,2.3,.93,-.17), belly=deck(-1.51,3.02,2.87,1.15,-.17),
    lip=deck(.27,5.7,4.46,2.05,-.20), capRail=deck(.8,5.68,4.44,2.03,-.20);
  cap(keel.slice().reverse(),grey);
  tier(keel,belly,zinc,black);
  border(keel,.09,black);
  border(belly,.135,grey);
  sides(belly,lip,grey);
  for(let i=0;i<8;i++){
    const j=(i+1)%8, count=i%2?3:4;
    const dir=lip[j].clone().sub(lip[i]).cross(lip[i].clone().sub(belly[i])).normalize();
    function hull(u,v,e=.055) {
      return axis(mix(mix(belly[i],belly[j],u),mix(lip[i],lip[j],u),v),dir,e);
    }
    function plate(x0,x1,y0,y1,c,offset=.055) {
      panel(hull(x0,y0,offset),hull(x1,y0,offset),hull(x1,y1,offset),hull(x0,y1,offset),c);
    }
    for(let k=0;k<count;k++){
      const a=(k+.018)/count,b=(k+.982)/count;
      plate(a,b,.048,.213,steel);
      plate(a,b,.229,.78,[pearl,ice,pearl,0xd1d6d2][(i+k)%4]);
      plate(a,b,.794,.97,steel);
      for(const u of [a+.02,b-.02])bar(hull(u,.264,.06),hull(u,.31,.06),.034,zinc);
      if((k+i)%2===0) {
        plate(a+.03,b-.03,.816,.943,seam,.066);
        for(let l=1;l<5;l++) {
          const s=a+.03+(b-a-.06)*l/5;plate(s,s+.006,.813,.946,zinc,.073);
        }
      }
    }
    if(i%2===1)stripePanel(hull(.26,.057,.08),hull(.74,.057,.08),hull(.74,.204,.08),hull(.26,.204,.08));
    // External corner armour straps.
    bar(hull(.005,.02,.074),hull(.005,.98,.074),.128,grey);
    bar(hull(.005,.18,.135),hull(.005,.83,.135),.072,steel);
    truss(lip[i],lip[j],.51,.48,steel);
  }
  const hangarBase=deck(.27,5.1,3.97,1.84,-.2), hangarTop=deck(.8,5.1,3.97,1.84,-.2);
  sides(hangarBase,hangarTop,seam);
  border(deck(.505,5.16,4.0,1.84,-.2),.062,zinc);
  border(lip,.102,zinc);border(capRail,.13,grey);cap(capRail,zinc);
  border(deck(.885,5.56,4.32,2,-.2),.055,pearl);
  border(deck(.86,5.22,3.98,1.94,-.2),.032,yellow);

  // Paired four-stage vectored ion bells, tilted outboard under the corners.
  for(const sx of both)for(const sz of both) {
    const p=point(sx*2.85,-.21,sz*1.92-.22), d=point(sx*.55,-1,sz*.255).normalize();
    const [u,v]=basis(d);
    lathe(p,d,[[0,.86,zinc],[.49,1.02,black],[.55,1.07,steel],[.95,1.07,grey],
      [1.02,1.1,black],[1.14,1.1,zinc],[1.27,.96,grey],[1.31,.99,black],[1.39,.98,yellow],
      [1.43,.96,black],[1.81,.79,zinc],[1.91,.81,seam],[1.99,.795,steel],[2.03,.7,black],
      [2.035,.605,zinc],[2.04,.5,blue,lit],[2.043,.34,white,lit]],12);
    for(let i=0;i<12;i++) {
      const a=i*PI/6, n=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
      bar(axis(axis(p,d,.63),n,1.02),axis(axis(p,d,.985),n,1.02),.092,steel);
      bar(axis(axis(p,d,1.44),n,.948),axis(axis(p,d,1.8),n,.78),.092,i%3===0?pearl:grey);
    }
    flare(axis(p,d,2.042),d,1.77,.65,0);
    flare(axis(p,d,2.17),d,0,1.09,1);
    const a=point(sx*3.91,.92,sz*2.12-.2);
    lathe(a,up,[[-.11,.813,grey],[.02,.80,black],[.088,.69,steel],[.12,.64,grey],
      [.135,.566,black],[.139,.426,blue,lit],[.144,.384,grey],[.146,.286,zinc]],12);
    for(let i=-2;i<=2;i++) box(a.x+i*.122,1.08,a.z,.042,.028,.366,black);
    box(sx*5.34,.95,sz*1.9-.22,.17,.13,.36,grey);
    box(sx*5.34,1.05,sz*1.9-.22,.153,.085,.28,orange,lit);
  }
  // Orbital extraction lance. Cyan charge segments surround the compressor bore.
  const muzzle=point(0,-1.1,0);
  flare(axis(muzzle,front,5.35),front,0,1.36,2);
  lathe(muzzle,front,[[2.2,1.19,grey],[2.97,1.19,zinc],[3.27,1,grey],[3.42,.99,steel],
    [3.52,.96,black],[3.59,.88,grey],[3.615,.83,zinc],[3.63,.782,seam],[3.645,.746,blue,lit],
    [3.65,.675,black],[3.91,.675,zinc],[4.03,.582,grey],[4.08,.59,seam],
    [4.73,.589,blue,energy],[4.77,.656,black],[4.97,.655,grey],[5,.675,steel],
    [5.2,.675,pearl],[5.29,.57,zinc],[5.31,.509,black],[5.322,.425,blue,lit],
    [5.325,.377,seam],[5.333,.343,blue,energy],[5.35,.204,white,energy]],20);
  for(let i=0;i<10;i++) {
    const n=point(cos(i*PI/5),sin(i*PI/5),0);
    function rail(r,z) {return axis(axis(muzzle,n,r),front,z)}
    bar(rail(.66,3.69),rail(.66,4.9),.12,i%2?steel:zinc,.205);
    bar(rail(.69,3.76),rail(.69,4.01),.165,pearl,.23);
    bar(rail(.684,4.84),rail(.684,5.16),.081,grey,.121);
    bar(rail(1.18,2.82),rail(.97,3.43),.102,black,.18);
  }
  for(const s of both) {
    bar(point(.639*s,-1,3.32),point(1.23*s,.2,4.04),.25,grey);
    bar(point(.75*s,-.87,3.607),point(1.14*s,.04,4.114),.137,steel);
    box(s*1.21,.312,4.29,.354,.146,.133,grey);
    box(s*1.21,.312,4.372,.234,.055,.038,blue,lit);
  }
  // Navigation bridge and stepped command tower.
  tier(deck(.815,3.3,3.22,1.06,-.33),deck(1.09,3.18,3.06,1.02,-.33),black,grey);
  const lower=deck(1.13,3.14,2.94,1.13,-.37),upper=deck(1.90,2.265,2.12,.8,-.46);
  tier(lower,upper,pearl,zinc);border(lower,.085,ice);border(upper,.065,grey);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    const n=upper[j].clone().sub(upper[i]).cross(upper[i].clone().sub(lower[i])).normalize();
    const p=(x,y,z)=>axis(mix(mix(lower[i],lower[j],x),mix(upper[i],upper[j],x),y),n,z);
    const q=(x1,x2,y1,y2,z,c,batch)=>panel(p(x1,y1,z),p(x2,y1,z),p(x2,y2,z),p(x1,y2,z),c,batch);
    const count=i%2===0?7:3;
    for(let k=0;k<count;k++) {
      const a=k/count,b=(k+1)/count;
      q(a+.003,b-.003,.055,.959,.01,k%2?pearl:ice);
      if(i%2===0&&(k===1||k===count-2)){
        q(a+.02,b-.02,.14,.84,.027,grey);
        for(let l=1;l<6;l++)q(a+.022,b-.022,l*.123+.08,l*.123+.134,.033,seam);
      }
      if(i%2===1)q(a+.003,b-.003,.15,.265,.028,k===1?yellow:zinc);
      bar(p(a,.02,.008),p(a,.982,.008),.031,zinc);
    }
  }
  // Black recessed compass band with split wraparound cyan panes.
  function tower(y,w,d) { return deck(y,w,d,.45,-.52) }
  tier(tower(1.914,2.081,1.79),tower(2.235,1.672,1.322),pearl,grey);
  border(tower(1.964,2.042,1.748),.07,grey);
  border(tower(2.235,1.69,1.334),.084,ice);
  const sill=tower(2.295,1.496,1.185), roof=tower(2.587,1.361,1.109);
  tier(sill,roof,seam);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const n=roof[j].clone().sub(roof[i]).cross(roof[i].clone().sub(sill[i])).normalize();
    const glass=(v,u)=>axis(mix(mix(sill[i],sill[j],v),mix(roof[i],roof[j],v),u),n,.017);
    const num=i%2?2:6;
    for (let k=0;k<num;k++) {
      const a=(k+.045)/num,b=(k+.955)/num;
      panel(glass(a,.08),glass(b,.08),glass(b,.84),glass(a,.84),blue,lit);
      panel(glass(a,.84),glass(b,.84),glass(b,.965),glass(a,.965),white,lit);
    }
  }
  tier(tower(2.59,1.541,1.277),tower(2.77,1.263,1.021),ice,pearl);
  tier(tower(2.775,.989,.741),tower(2.891,.76,.568),grey,steel);
  for(const s of both) {
    box(.286*s,2.908,-.524,.478,.05,.816,grey);
    for(let i=-2;i<3;i++)box(.286*s,2.946,i*.146-.524,.379,.027,.073,zinc);
  }

  // Cable-stayed gantries, port and starboard, and communications masts.
  function mast(x,y,z,h) {
    lathe(point(x,y,z),up,[[0,.133,zinc],[.16,.131,grey],[.21,.074,steel],[h*.66,.056,grey],
      [h*.72,.037,steel],[h,.028,zinc]],6);
    box(x,y+h*.62,z,.25,.047,.057,steel);
    box(x,y+h,z,.073,.08,.073,orange,lit);
  }
  for(const s of both){
    const x=3.61*s,z=-.49;
    box(x,1.03,z,.486,.413,.566,black);
    box(x,1.245,z,.5,.079,.577,yellow);
    truss(point(x-.165,1.26,z),point(x+.165,1.26,z),.959,.21,steel);
    for(const k of both)bar(point(x+.2*k,1.26,z),point(x+.101*k,2.416,z),.087,zinc);
    truss(point(3.41*s,1.805,z),point(5.593*s,1.805,z),.215,.245,grey);
    bar(point(x,2.425,z),point(5.363*s,2.02,z),.038,zinc);
    bar(point(5.416*s,1.848,z),point(5.416*s,1.393,z),.022,black);
    box(5.416*s,1.397,z,.102,.116,.127,yellow);
    box(x,2.441,z,.17,.115,.21,steel);
    mast(s*2.64,1.48,-1.565,1.96);
    mast(s*1.48,2.04,-1.602,.959);
    mast(s*.655,2.764,-.826,.84);
    // Broad ribbed rear intake banks and cyan stacks.
    for(let i=0;i<3;i++){
      const bx=s*(.627+i*.95),bz=-3.70;
      box(bx,.949,bz,.82,.294,1.23,grey);
      box(bx,1.117,bz,.691,.066,1.062,seam);
      for(let k=0;k<5;k++)box(bx,1.169,bz-.369+k*.18,.578,.072,.071,steel);
      box(bx,1.03,-4.334,.577,.091,.067,blue,lit);
    }
    // Paired bow hatches.
    box(s*1.707,.879,3.144,1.135,.152,.7,black);
    box(s*1.707,.966,3.144,1.024,.073,.565,steel);
    box(s*1.707,1.011,3.144,.753,.058,.436,grey);
    stripePanel(point(s*1.71-.566,.841,3.67),point(s*1.71+.566,.841,3.67),
      point(s*1.71+.566,.841,3.451),point(s*1.71-.566,.841,3.451));
  }
  // Corps crest inlaid on the foredeck.
  for(const s of both) {
    bar(point(s*.785,.89,2.805),point(s*.213,.89,3.223),.142,pearl);
    bar(point(s*.758,.89,3.145),point(s*.213,.89,3.56),.102,yellow);
  }
  box(0,.878,3.226,.23,.075,.927,ice);box(0,.879,2.773,.491,.078,.125,ice);

  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const charge=glow.clone();
  const jet=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    side:T.DoubleSide,forceSinglePass:true,uniforms:{thrust:{value:1},fire:{value:0}},
    vertexShader:`
      attribute vec4 nozzle;
      attribute vec3 flareUV;
      varying vec3 coords;
      uniform float thrust,fire;
      void main(){
        coords=flareUV;
        vec4 v=modelViewMatrix*vec4(position,1.);
        vec3 a=(modelViewMatrix*vec4(nozzle.xyz,0.)).xyz;
        float scale=length(a);
        if(coords.z<.5){
          vec3 side=normalize(cross(a,v.xyz));
          v.xyz+=side*coords.x*nozzle.w*scale+a*coords.y*(thrust-1.);
        } else {
          float size=nozzle.w*(coords.z>1.5 ? .8+fire : .98);
          v.xyz-=normalize(v.xyz)*scale*(coords.z>1.5 ? .55 : .12);
          v.xy+=vec2(coords.x,coords.y*2.-1.)*size*scale;
        }
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 coords;
      uniform float thrust,fire;
      void main(){
        float x=coords.x,y=coords.y;
        vec3 c;
        if(coords.z<.5) {
          float f=max(0.,1.-y), beam=exp(-x*x*4./(f+.001))*f;
          c=vec3(.025,.72,1.)*beam+vec3(.48,.57,.79)*beam*beam;
          c*=thrust*(1.-smoothstep(.75,1.,abs(x)));
        } else {
          float r=x*x+(2.*y-1.)*(2.*y-1.);
          float amp=coords.z>1.5 ? .54+fire*.91 : thrust*.75;
          c=amp*(1.-smoothstep(.48,1.,r))*(vec3(.02,.57,1.)*exp(-4.*r)+vec3(.4,.91,1.)*exp(-19.*r));
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
  const materials=[new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:32,
    specular:0x40464b,side:T.DoubleSide}),glow,charge,jet];
  for (let k=0;k<materials.length;k++){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions[k],3));
    if(k===plume) {
      geo.setAttribute('nozzle',new T.Float32BufferAttribute(axes,4));
      geo.setAttribute('flareUV',new T.Float32BufferAttribute(uv,3));
    } else geo.setAttribute('color',new T.Float32BufferAttribute(colors[k],3));
    if(!k) geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,materials[k]);
    mesh.name=['Armour','Running lights','Lance','Ion wash'][k];
    if(!k)mesh.castShadow=true;
    ark.add(mesh);
  }
  ark.userData.animate=(time,moving,firing=0)=>{
    const q=Math.max(0,Math.min(1,firing));
    jet.uniforms.thrust.value=(moving ? 1.08 : .87)+.076*sin(time*28)+.033*sin(time*57);
    jet.uniforms.fire.value=q;
    charge.color.setScalar(.53+.096*sin(time*5)+q*(3+.61*sin(time*33)));
    glow.color.setScalar(1+.064*sin(time*3.65)+q*.4);
  };
  return ark;
}
