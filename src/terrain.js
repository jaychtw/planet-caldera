// The vents, scree and columnar basalt at the edges of the playable basin.
// One repeatable geological field supplies surface relief, fracture distance,
// low-frequency flow noise and individual plate variation.
function makeTerrain(scene) {
  const T = THREE, {sin, cos, floor, abs, max, min, sqrt} = Math;
  const group = new T.Group();
  group.name = 'Caldera • the rift';
  scene.add(group);
  let seed = 827232;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const range = (a,b) => a + (b-a) * rand();
  const sat = x => min(1,max(0,x));
  const lerp = (x,y,k) => x + (y-x)*k;

  function stoneField() {
    const n = 512, pixels = n*n, data = new Uint8Array(pixels*4);
    const noise = new Float32Array(pixels), relief = new Float32Array(pixels);
    for(let k=4; k<=n; k*=2) {
      const f = k/n, amplitude = .46 * Math.pow(4/k,.49);
      const lattice = new Float32Array(k*k);
      for(let i=0;i<k*k;i++) lattice[i]=rand()-.5;
      // Interpolate along scanlines to avoid four lattice lookups per pixel.
      const rows=new Float32Array(k);
      for(let j=0;j<n;j++) {
        const y=j*f,Y=floor(y),a=Y*k,b=((Y+1)&(k-1))*k;
        let v=y-Y; v*=v*(3-2*v);
        for(let x=0;x<k;x++) rows[x]=lerp(lattice[a+x],lattice[b+x],v);
        for(let i=0;i<n;i++) {
          const x=i*f, X=floor(x);
          let u=x-X;u*=u*(3-2*u);
          noise[j*n+i]+=amplitude*lerp(rows[X],rows[(X+1)&(k-1)],u);
        }
      }
    }
    const at=(x,y)=>noise[(x&(n-1))+n*(y&(n-1))];
    const cells=Array.from({length:64},()=>[range(.1,.9),range(.1,.9),rand()]);
    for(let i=0;i<pixels;i++) {
      const x=i%n, y=floor(i/n);
      const a=noise[i], b=at(x+189,y+243);
      const u=x/64+1.02*a+.11*at(x*5,y*5), v=y/64+1.05*b+.11*at(x*4,y*4);
      let d=8, e=8, c=0;
      for(let j=floor(v)-1;j<=floor(v)+1;j++)
      for(let k=floor(u)-1;k<=floor(u)+1;k++) {
        const p=cells[(k&7)+8*(j&7)], dx=k+p[0]-u, dy=j+p[1]-v;
        const r=dx*dx+dy*dy;
        if(r<d) {e=d;d=r;c=p[2];} else if(r<e) e=r;
      }
      const edge=sqrt(e)-sqrt(d);
      const grain=abs(at(x*2,y*2))+.41*abs(at(x*5,y*5))+.17*at(x*13,y*13);
      relief[i] = .3*a+.6*b+.32*at(x*3,y*3)-grain*.32 + .10*min(1,edge*5) + .04*c;
      data[i*4]=255*sat(.5+1.42*a);
      data[i*4+2]=255*sat(edge*1.3);
      data[i*4+3]=255*c;
    }
    const atRelief=(x,y)=>relief[(x&(n-1))+n*(y&(n-1))];
    for(let i=0;i<pixels;i++){
      const x=i%n, y=floor(i/n);
      const shadow=2.6*(atRelief(x-1,y-1)-atRelief(x+1,y+1))+.88*(atRelief(x-3,y-4)-atRelief(x+3,y+4));
      data[i*4+1]=255*sat(.5+shadow);
    }
    const map=new T.DataTexture(data,n,n);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    return map;
  }

  // Radial falloff from a branching network of vents. A single channel is
  // enough for the molten core, its cooler lip and the surrounding glow.
  function faults() {
    const n=1024, data=new Uint8Array(n*n);
    const edge=(x,z,u,w,r,s)=>{
      const dx=u-x,dz=w-z,den=max(dx*dx+dz*dz,.01);
      const left=max(0,floor(min(x,u)-r-1)),right=min(n-1,max(x,u)+r+1);
      const back=max(0,floor(min(z,w)-r-1)),front=min(n-1,max(z,w)+r+1);
      for(let j=back;j<=front;j++) for(let i=left;i<=right;i++) {
        const t=sat(((i-x)*dx+(j-z)*dz)/den);
        const h=i-x-t*dx,v=j-z-t*dz;
        const a=sat(1.-sqrt(h*h+v*v)/lerp(r,s,t));
        data[i+j*n]=max(data[i+j*n],floor(255*a));
      }
    };
    function split(x,z,u,w,r,s,depth) {
      if(depth<1) {edge(x,z,u,w,r,s);return;}
      const bend=range(-.28,.28), f=range(.39,.61);
      const X=lerp(x,u,f)+(w-z)*bend, Z=lerp(z,w,f)-(u-x)*bend;
      const R=lerp(r,s,f)*range(.78,1.15);
      split(x,z,X,Z,r,R,depth-1);
      split(X,Z,u,w,R,s,depth-1);
      if(depth>1 && rand()<.43){
        const turn=rand()<.5?-1:1;
        split(X,Z,X+(w-Z)*turn*.52+(u-X)*.4,Z-(u-X)*turn*.52+(w-Z)*.4,R*.67,1.8,depth-2);
      }
    }
    for(const sign of [-1,1])for(let i=0;i<10;i++){
      const z=range(.04,.15)+i*.082;
      const len=i%4===1 ? .31 : range(.10,.24);
      split(n*(.5+sign*.33),n*z,n*(.5+sign*(.33-len)),n*(z+range(-.11,.11)),range(10,23),2,5);
    }
    const map=new T.DataTexture(data,n,n,T.RedFormat);
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    return map;
  }

  const field=stoneField(), rift=faults(), clock={value:0};
  function batch(name,geometry,fragment,extra={}) {
    const shader = new T.ShaderMaterial({
      uniforms: {...T.UniformsUtils.clone(T.UniformsLib.fog), t:clock, field:{value:field},rift:{value:rift}},
      fog:true,
      vertexShader:`
        #include <fog_pars_vertex>
        attribute vec4 tint;
        varying vec4 v;
        varying vec3 p;
        void main(){
          p=position; v=tint;
          vec4 mvPosition=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`
        #include <fog_pars_fragment>
        varying vec4 v;
        varying vec3 p;
        uniform sampler2D field,rift;
        uniform float t;
        void main(){
          ${fragment}
          #include <fog_fragment>
        }`,
      ...extra
    });
    const mesh=new T.Mesh(geometry,shader);
    mesh.name=name;group.add(mesh);
  }

  const basin = new T.PlaneGeometry(115,87).rotateX(-Math.PI/2).translate(0,-.032,-12.5);
  batch('Lava field',basin,`
    vec2 uv=p.xz;
    vec4 m=texture2D(field,uv*.027);
    vec4 n=texture2D(field,(mat2(.82,.57,-.57,.82)*uv)*.059);
    vec4 d=texture2D(field,uv*.177);
    vec4 detail=texture2D(field,uv*.47);
    float face = .5 + .33*m.g + .41*n.g + .20*d.g + .13*detail.g;
    float grit = d.r*.24+detail.r*.17 + n.a*.12+m.a*.08;
    float ash = clamp( .95*m.r + n.r*.57 + grit-.54,0.,1.);
    vec3 rock = mix(vec3(.064,.079,.118),vec3(.259,.291,.326),ash);
    float ao = smoothstep(.025,.15,n.b)*.34 + smoothstep(.0,.15,d.b)*.08 + .58;
    rock *= ao * face * face;
    rock += vec3(.08,.031,.014)*max(0.,.9-ash);
    rock += vec3(.13,.08,.027)*smoothstep(1.24,1.55,face);
    // Subsurface flow follows the two fault lines. Narrow hot fissures fan
    // out from them, leaving the heart of the basin cooler and darker.
    float x=abs(p.x);
    float bend=sin(p.z*.31+p.x*.09)*1.68 + sin(p.z*.73+2.6)*.6;
    float r=abs(x - 20.8 - bend + (m.r-.5)*5. + (n.r-.5)*2.3 + (d.r-.5)*.84);
    float side=smoothstep(7.,23.,x);
    float hot=(1.-smoothstep(.02,4.8,r))*smoothstep(12.,17.,x);
    float strand=m.b + n.b*.058;
    float energy=max(hot,side*.41+.4*n.r-.19+.25*(m.a-.33));
    float crack=strand - max(0.,energy*energy*.39);
    float channel=min(crack, (r-.65+(m.a-.5)*1.12+.53*d.r)*.38);
    float glow = (1.-smoothstep(-.12,.245,channel)) * smoothstep(.05,.56,energy);
    float lava = 1.-smoothstep(-.018,.035,channel);
    float fire=texture2D(field,vec2(uv.x*.18,uv.y*.079+t*.073)+n.r*.13).r;
    float melt=clamp(fire*.47 + .39*hot + .26*d.r - .4*channel,0.,1.);
    vec3 magma=mix(vec3(.92,.105,.012),vec3(1.,.467,.043),smoothstep(.1,.7,melt));
    magma=mix(magma,vec3(1.,.94,.55),smoothstep(.75,1.11,melt));
    rock += vec3(.41,.084,.002)*glow*(.75+.45*fire);
    rock += vec3(.129,.039,.0)*hot*face;
    rock = mix(rock,magma,lava*smoothstep(.12,.31,energy));
    vec2 disp=vec2(d.r-.5,detail.r-.5)*.17+vec2(m.r-.5,n.r-.5)*.5;
    float seam=texture2D(rift,(uv+disp+vec2(32.,42.))/64.).r;
    float exposed=smoothstep(.04,.29,m.r*.45+fire*.33+n.r*.43);
    float vein=smoothstep(.72,.90,seam+.12*(d.r-.5))*exposed;
    rock=rock*(1.-.58*smoothstep(.14,.59,seam)) + vec3(.74,.107,.001)*seam*seam*exposed;
    rock=mix(rock,vec3(1.,.17+.46*fire,.038),vein);
    gl_FragColor=vec4(rock,1.);
  `);

  const cliffs={p:[],c:[]}, shadows={p:[],c:[]}, sparks={p:[],c:[]};
  function collect(b) {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    geometry.setAttribute('tint',new T.Float32BufferAttribute(b.c,4));
    return geometry;
  }
  const tri=(b,a,c,d,A,C=A,D=A)=>{
    b.p.push(...a,...c,...d);
    b.c.push(...A,...C,...D);
  };
  const quad=(b,a,c,d,e,A,C=A,D=A,E=A)=>{
    tri(b,a,c,d,A,C,D);tri(b,a,d,e,A,D,E);
  };
  function contact(x,z,r,s) {
    const y=-.024, k=.79;
    quad(shadows,[x-r,y,z-s],[x-r,y,z+s],[x+r,y,z+s],[x+r,y,z-s],
      [-1,-1,k,0],[-1,1,k,0],[1,1,k,0],[1,-1,k,0]);
  }
  // Each broken column has a sheared crown, split edges and a narrow,
  // irregular bevel. Light and ambient occlusion are baked per facet.
  function column(x,y,z,r,h,lean=0,tilt=0,gem=false) {
    const a0=rand()*6.28, k=5+floor(rand()*3);
    const small=h<1.1;
    const pitch=range(-.26,.26), bevel=range(.66,.95);
    const flatten=range(.65,1.14), shade=range(.72,1.13);
    const cut=range(-.37,.37), swell=gem ? .87 : small ? .71 : range(.63,.95);
    let stem=[],top=[],rim=[],sides=[];
    const peak = [x+lean+r*pitch,y+h,z+tilt+r*cut];
    for(let j=0;j<k;j++){
      const a=a0+6.283185*j/k;
      const X=r*cos(a)*range(.82,1.12), Z=r*sin(a)*range(.82,1.12)*flatten;
      const q=(gem ? .66 : bevel)+(pitch*X+cut*Z)*.35/r+range(-.067,.067);
      stem.push([x+X,y,z+Z]);
      rim.push([x+lean*q+X*swell,y+h*q,z+tilt*q+Z*swell]);
      top.push(gem?peak:[
        x+lean+(X*.82+r*pitch)*swell,y+h*(1+pitch*X*.49/r+cut*Z*.49/r),
        z+tilt+(Z*.82+r*cut)*swell
      ]);
      sides.push(.44+.57*cos(a+2.21)+.13*rand());
    }
    const heat=abs(x)<12 ? .025 : abs(x)<20 ? .12 : range(.15,.47);
    for(let j=0;j<k;j++) {
      let l=(j+1)%k;
      const lum=max(.08,sides[j])*shade;
      if(gem){
        const root=[.38,.038,.007,1], mid=[1.,.25+.25*lum,.015+.05*lum,1];
        const light=[1.,.55+.28*lum,.096+.31*lum,1], tip=[1.,.95,.64,1];
        quad(cliffs,stem[j],rim[j],rim[l],stem[l],root,light,mid,root);
        tri(cliffs,rim[j],peak,rim[l],light,tip,mid);
        continue;
      }
      const stone=(f,glow)=>[
        .039+f*.23+glow,.055+f*.25+glow*.27,.084+f*.26+glow*.048, 0
      ];
      const base=stone(lum*.15,heat), side=stone(lum,heat*.13);
      const edge=stone(lum*.91+.32,heat*.06), crown=stone(.42+lum*.58,0);
      quad(cliffs,stem[j],rim[j],rim[l],stem[l],base,side,side,base);
      if(!small) quad(cliffs,rim[j],top[j],top[l],rim[l],side,edge,edge,side);
      const cap=small?rim:top;
      if(j>0&&j<k-1)tri(cliffs,cap[0],cap[l],cap[j],crown);
    }
  }
  function gems(x,z,r) {
    const y=.05,h=r*range(1.9,2.88);
    for(let j=0;j<7;j++) {
      const a=j*2.4, v=j?range(.28,.74):1, dr=j?r*range(.44,.89):.14;
      column(x+cos(a)*dr,-.16,z+sin(a)*dr,r*.43*v,h*v,cos(a)*dr,sin(a)*dr,true);
    }
    const w=r*2.5;
    quad(sparks,[x-w,y,z],[x+w,y,z],[x+w,y,z],[x-w,y,z],
         [-1,-1,w,.5],[1,-1,w,.5],[1,1,w,.5],[-1,1,w,.5]);
  }
  for(const s of [-1,1]) {
    for(let i=0;i<25;i++) {
      const z=-53+i*2.63, bulge=.5+.5*sin(.38*z+s*1.51);
      const height=(.48+.52*bulge)*range(15,26);
      const cx=s*range(31,36);
      for(let j=0;j<5;j++){
        const x=cx+range(-4.3,4.3), r=range(1.25,4.6), h=height*range(.44,1.15);
        column(x,-.9,z+range(-2.5,2.5),r,h,-s*range(-.4,2.4),range(-1.1,1.1));
      }
      for(let j=0;j<7;j++){
        const x=s*range(24.7,29), r=range(.55,2), h=range(1.5,9.6)*(.43+.62*bulge);
        column(x,-.53,z+range(-2.1,2.1),r,h,-s*range(-.2,1.37),range(-.4,.4));
      }
    }
    for(let j=0;j<120;j++) {
      const z=range(-47,11),x=s*range(22.55,26.4),r=range(.2,1.58);
      column(x,-.28,z,r,range(.62,2.77),-s*rand()*.54);
      contact(x,z,r*1.83,r*1.41);
    }
    for(const z of [-37,-24,-12,2,9]) gems(s*range(20.6,22.7),z+3*s,range(1.1,2.48));
  }
  for(let j=0;j<123;j++) {
    const x=range(-26,26), z=range(-49,-37);
    if(abs(x)<9&&z>-45)continue;
    column(x,-.28,z,range(.45,2.4),range(.42,2.7)*(.54+abs(x)*.074),range(-.83,.83));
  }
  for(let j=0;j<226;j++){
    let x=range(-24,24), z=range(-37,11);
    const nearEdge=abs(x)>16;
    const r=range(.056,.23)*(nearEdge?1.6:1);
    for(let l=0;l<5;l++) {
      let a=rand()*6.28,d=l===0?0:range(.21,1.06);
      const u=x+cos(a)*d,v=z+sin(a)*d;
      const R=l===0?r:r*range(.14,.58);
      column(u,-.055,v,R,R*range(.53,1.38)+.033);
      contact(u,v,R*2.2,R*1.8);
    }
  }
  // Several narrow cataracts emerge through the outer wall, each a small
  // set of sloping runs that share one animated lava shader.
  const falls={p:[],c:[]};
  for(const [s,z,h] of [[1,-22,7.3],[-1,-31,9.2]]) {
    for(const [offset,w,f] of [[0,1,1],[-1.2,.19,.94],[1.3,.39,.78]]) {
      const width=w*range(.55,.93);
      const run=(i,side)=>{
        const a=i/18, y=h*f*(1-a*a);
        const x=s*(28.6-5.8*(1.-Math.pow(1.-a,6))-.91*a+.079*sin(a*25+z));
        const Z=z+offset+side*width*(.78+.27*a)+.15*sin(7*a+z);
        return [x+s*side*width*.12, y, Z];
      };
      for(let i=0;i<18;i++){
        const a=i/18,b=(i+1)/18;
        quad(falls,run(i,-1),run(i+1,-1),run(i+1,1),run(i,1),
               [-1,a,w,z],[-1,b,w,z],[1,b,w,z],[1,a,w,z]);
      }
    }
    column(s*25.7,-.35,z,2.51,h+0.22,-s*.32);
    for(let j=0;j<9;j++){
      const x=s*range(22.1,23.4),Z=z+range(-2.2,2.2);
      column(x,-.32,Z,range(.32,.82),range(.72,1.23));
    }
    const X=s*21.62, y=h*.32, r=h*.82;
    quad(sparks,[X-r,y,z],[X+r,y,z],[X+r,y,z],[X-r,y,z],
         [-1,-1,r,.41],[1,-1,r,.41],[1,1,r,.41],[-1,1,r,.41]);
  }
  batch('Lava falls',collect(falls),`
    vec2 uv=vec2(v.x*.37*v.z+v.w,v.y*.74-t*.29);
    float detail=texture2D(field,uv*vec2(2.,1.)).r;
    float b=texture2D(field,uv*.78+detail*.1).r;
    float a=abs(v.x)*.47-.29*detail+.11*sin(v.y*18.);
    float heat=clamp(.91*b-a+.28,0.,1.);
    vec3 lava=mix(vec3(.68,.077,.016),vec3(1.,.4,.018),smoothstep(.09,.49,heat));
    lava=mix(lava,vec3(1.,.94,.51),smoothstep(.53,1.,heat));
    gl_FragColor=vec4(lava,1.);
  `,{side:T.DoubleSide});
  batch('Broken basalt and crystal seams',collect(cliffs),`
    vec2 uv=vec2(p.x+.74*p.z,p.y+.27*p.z);
    vec4 s=texture2D(field,uv*.088);
    vec4 d=texture2D(field,uv*.39);
    float f=.58+.31*s.g+.28*d.g+.20*s.a;
    f*=.81+.22*smoothstep(.00,.14,s.b);
    vec3 rock=v.rgb*f;
    float layer=fract(p.y*1.4+s.r*2.+d.r*.23);
    rock+=vec3(.07,.046,.032)*smoothstep(.93,1.,layer)*max(0.,s.g-.16);
    vec3 gem=v.rgb+vec3(.071,.12,.078)*sin(p.y*2.63+t*2.+s.r)+vec3(.086,.063,.016)*d.r;
    gl_FragColor=vec4(mix(rock,gem,v.a),1.);
  `);
  batch('Scree occlusion',collect(shadows),`
    float a=max(0.,1.-dot(v.xy,v.xy));
    gl_FragColor=vec4(.008,.009,.016,a*a*v.z);
  `,{transparent:true,depthWrite:false});

  const halo=collect(sparks);
  const bloom=new T.ShaderMaterial({
    uniforms:{t:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 tint;
      varying vec4 uvw;
      void main(){
        uvw=tint;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        pos.xy+=vec2(0.,tint.z*.36)+tint.xy*tint.z;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec4 uvw;
      uniform float t;
      void main(){
        float f=max(0.,1.-length(uvw.xy));
        gl_FragColor=vec4(1.,.21,.023,f*f*uvw.w*(.91+.087*sin(t*2.1)));
      }`
  });
  const halos=new T.Mesh(halo,bloom);halos.name='Crystal glow';group.add(halos);
  return time=>{clock.value=time};
}
