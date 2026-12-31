// Imperial Extraction Corps. Build the immutable vertex buffers once per chassis.
// Coordinates are in world units, +Z forward. Each independent linkage gets one
// vertex-colored shell and, where necessary, one unlit batch for lenses / lamps.
function makeCorps(type) {
  return imperialFoundry(type);
}

const imperialFoundry = (() => {
  const kits = new Map(), colors = new Map();
  const enamel = 0xe5e4d9, frost = 0xa6b5b9, steel = 0x62737e,
    gun = 0x35424d, joint = 0x1a2431, carbon = 0x0d1822, yellow = 0xffbb32,
    glass = 0x13475e, blue = 0x217ba0, ice = 0x37e7ff, hot = 0xc5ffff,
    amber = 0xff9823, red = 0xff562c;
  const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], sides = [-1,1], tau = Math.PI * 2;
  const plus = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const minus = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul = (a,m) => [a[0]*m,a[1]*m,a[2]*m];
  const unit = a => mul(a,1/(Math.hypot(...a)||1));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mix = (a,b,t) => plus(a,mul(minus(b,a),t));
  function color(c) {
    if (!colors.has(c)) colors.set(c,new THREE.Color(c).toArray());
    return colors.get(c);
  }
  const shell = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.25});
  const lens = new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const blur = new THREE.MeshBasicMaterial({color:0xbddae6,transparent:true,opacity:.16,
    depthWrite:false,side:THREE.DoubleSide});
  const rotorDisk = new THREE.CircleGeometry(.792,24);
  rotorDisk.rotateX(-Math.PI/2);

  // The drawing helpers append directly to the active batch. No intermediate
  // mesh instances survive assembly. Wheels, collars and hinge pins share a lathe.
  function build(type) {
    const parts = [];
    let current;
    function part(name,pivot=[0,0,0],animate=null) {
      current = {name,pivot,animate,solid:{v:[],n:[],c:[]},glow:{v:[],n:[],c:[]}};
      parts.push(current);
    }
    function face(a,b,c,d,paint,glow=false) {
      const dst = glow ? current.glow : current.solid;
      const n = unit(cross(minus(b,a),minus(c,a))), col = color(paint);
      dst.v.push(...a,...b,...c);
      dst.n.push(...n,...n,...n);
      dst.c.push(...col,...col,...col);
      if (d) {
        dst.v.push(...a,...c,...d);
        dst.n.push(...n,...n,...n);
        dst.c.push(...col,...col,...col);
      }
    }
    function cap(r,c,glow) {
      for (let i=1; i<r.length-1; i++) face(r[0],r[i],r[i+1],null,c,glow);
    }
    function band(r,s,c,glow=false) {
      for (let i=0; i<r.length; i++) {
        const j = (i+1)%r.length;
        face(r[i],r[j],s[j],s[i],c,glow);
      }
    }
    function basis(a,b) {
      const axis = unit(minus(b,a)), up = Math.abs(axis[0])>.95 ? Y : X;
      const v = unit(cross(axis,up)), u = cross(v,axis);
      return [u,v,axis];
    }
    function cylinder(a,b,r,c,n=8,r2=r,glow=false) {
      const [u,v] = basis(a,b), bottom=[], top=[];
      for (let i=0; i<n; i++) {
        const t = tau*(i+.5)/n;
        const p = plus(mul(u,Math.cos(t)),mul(v,Math.sin(t)));
        bottom.push(plus(a,mul(p,r))); top.push(plus(b,mul(p,r2)));
      }
      band(bottom,top,c,glow);
      cap(bottom.reverse(),c,glow); cap(top,c,glow);
    }
    function axle(p,axis,r,len,c,n=8,glow=false) {
      cylinder(plus(p,mul(axis,-len/2)),plus(p,mul(axis,len/2)),r,c,n,r,glow);
    }
    // A cut-corner rectangular section is also useful for armored bubble windows.
    function section(o,u,v,w,h,b) {
      const coords=b>0 ?
        [[w-b,h],[-w+b,h],[-w,h-b],[-w,-h+b],[-w+b,-h],[w-b,-h],[w,-h+b],[w,h-b]]:
        [[w,h],[-w,h],[-w,-h],[w,-h]];
      return coords.map(([x,y])=>plus(o,plus(mul(u,x),mul(v,y))));
    }
    function bar(a,b,w,h,c,cut=0,glow=false) {
      const [u,v,axis] = basis(a,b);
      const f = Math.min(cut,w*.45,h*.45,Math.hypot(...minus(b,a))*.43);
      if (!f) {
        const start = section(a,u,v,w*.5,h*.5,f), end = section(b,u,v,w*.5,h*.5,f);
        band(start,end,c,glow);
        cap(start.reverse(),c,glow); cap(end,c,glow);
      } else {
        const k=f*.52;
        const r = section(plus(a,mul(axis,k)),u,v,w*.5,h*.5,f);
        const s = section(plus(b,mul(axis,-k)),u,v,w*.5,h*.5,f);
        const head = section(a,u,v,w*.5-k,h*.5-k,f*.46);
        const foot = section(b,u,v,w*.5-k,h*.5-k,f*.46);
        band(head,r,c,glow); band(r,s,c,glow); band(s,foot,c,glow);
        cap(head.reverse(),c,glow); cap(foot,c,glow);
      }
    }
    function box(x,y,z,w,h,d,c,cut=0,glow=false) {
      bar([x,y,z-d*.5],[x,y,z+d*.5],w,h,c,cut,glow);
    }
    function lamp(x,y,z,w,h,d,c=ice,cut=0) {
      box(x,y,z,w,h,d,c,cut,true);
    }
    function bulb(x,y,z,w,h,d,c,squareness=1,glow=false) {
      const s = t=>Math.sign(t)*Math.pow(Math.abs(t),squareness);
      const {v,n}=glow?current.glow:current.solid;
      const start=v.length;
      let last;
      for (let j=0; j<=7; j++) {
        const ring=[], t = (j/7-.5)*Math.PI;
        for(let i=0; i<12; i++) {
          const a = tau*(i+.5)/12;
          ring.push([x+w*s(Math.cos(a)*Math.cos(t)),y+h*s(Math.sin(t)),z-d*s(Math.sin(a)*Math.cos(t))]);
        }
        if (last) band(last,ring,c,glow);
        last=ring;
      }
      // The ceramic pressure suit and the bubble visor are moulded parts.
      // Blend the superellipsoid's normals with the facet normals at each seam.
      if(!glow) {
        const normal=q=>Math.sign(q)*Math.abs(q)**(2/squareness-1);
        for(let k=start;k<v.length;k+=3) {
          const smooth=unit([normal((v[k]-x)/w)/w,normal((v[k+1]-y)/h)/h,normal((v[k+2]-z)/d)/d]);
          const a=unit(mix([n[k],n[k+1],n[k+2]],smooth,.85));
          n[k]=a[0]; n[k+1]=a[1]; n[k+2]=a[2];
        }
      }
    }
    function stripes(o,u,v,w,h,count=3) {
      const pt=(x,y)=>plus(o,plus(mul(u,x*w),mul(v,y*h)));
      for(let i=0; i<count; i++) {
        const x = (i+.5)/count-.5, l=.46/count;
        face(pt(x-l,-.5),pt(x,-.5),pt(x+l,.5),pt(x,.5),yellow);
      }
    }
    function vent(x,y,z,w,h,n) {
      box(x,y,z,w,h,.04,carbon,.014);
      for (let i=0; i<n; i++) box(x,y+h*((i+.5)/n-.5),z+.022,w*.82,h*.42/n,.018,steel);
    }
    // A pair of diagonal tripods alternately lifts and advances. Two batches
    // per walking unit keep the draw count independent of the number of legs.
    const step = (sign,rate,height,stride) => (node,t,moving) => {
      const p=t*rate;
      node.position.y=moving?Math.max(0,sign*Math.sin(p))*height:0;
      node.position.z=moving?sign*Math.cos(p)*stride:0;
    };
    if (type==='warden') {
      part('Ash-Warden • pressure suit');
      box(0,.894,-.25,.49,.55,.32,gun,.07);
      box(0,.941,-.424,.217,.227,.05,steel,.025);
      for(let i=0;i<4;i++) box(0,.889+i*.038,-.45,.183,.022,.026,joint);
      lamp(0,.775,-.415,.175,.04,.024,ice);
      for (const s of sides) {
        axle([s*.217,.93,-.297],Y,.122,.47,steel,10);
        for (const y of [.755,1.115]) axle([s*.217,y,-.297],Y,.133,.068,joint,10);
        cylinder([s*.217,1.131,-.297],[s*.217,1.226,-.297],.121,enamel,10,.08);
        axle([s*.217,1.23,-.297],Y,.077,.039,gun);
        axle([s*.217,1.257,-.297],Y,.057,.018,ice,8,true);
      }
      bulb(0,.765,0,.293,.304,.21,joint,.75);
      bulb(0,.92,0,.328,.215,.227,enamel,.66);
      box(0,.63,.014,.555,.115,.398,steel,.032);
      for (const s of sides) {
        box(s*.184,.626,.195,.14,.136,.078,gun,.018);
        box(s*.31,.625,-.075,.132,.15,.187,enamel,.03);
      }
      box(0,.949,.195,.344,.144,.097,gun,.031);
      lamp(0,.96,.249,.195,.039,.022,ice);
      axle([0,1.112,0],Y,.302,.131,gun,12);
      bulb(0,1.299,.023,.303,.292,.285,enamel,.91);
      bulb(0,1.281,.19,.277,.213,.161,joint,.71);
      bulb(0,1.287,.225,.25,.183,.147,steel,.72);
      bulb(0,1.289,.25,.232,.161,.139,glass,.68);
      const visor=current.glow.v.length;
      bulb(0,1.286,.291,.215,.143,.108,blue,.69,true);
      for(let k=visor;k<current.glow.v.length;k+=3) {
        const {v,c}=current.glow;
        const u=v[k]/.215, l=(v[k+1]-1.329)/.143;
        const f=Math.max(0,Math.min(1,1-.93*u*u-.87*l*l));
        const rgb=mix(color(glass),color(ice),f);
        for(let a=0;a<3;a++) c[k+a]=rgb[a];
      }
      lamp(-.073,1.376,.391,.107,.014,.008,hot);
      box(0,1.124,.32,.193,.087,.106,gun,.028);
      for(const s of sides) {
        axle([s*.284,1.263,.04],X,.121,.076,gun,10);
        axle([s*.323,1.263,.04],X,.087,.03,frost,10);
        axle([s*.339,1.263,.04],X,.049,.01,steel);
        axle([s*.157,1.129,.304],Z,.074,.095,joint);
        axle([s*.157,1.129,.358],Z,.051,.022,frost);
        axle([s*.157,1.129,.37],Z,.026,.014,carbon);
        bulb(s*.36,.994,.021,.172,.153,.19,gun,.84);
        bulb(s*.378,1.026,.035,.161,.136,.184,enamel,.75);
        box(s*.38,.985,.185,.172,.079,.055,joint,.009);
        stripes([s*.38,.985,.214],X,Y,.172,.079);
        bar([s*.398,.955,.026],[s*.399,.763,.187],.199,.192,steel,.04);
        bulb(s*.392,.748,.211,.121,.13,.127,joint);
        const wrist = [s*.149,s<0?.754:.766,s<0?.322:.545];
        bar([s*.393,.748,.201],wrist,.203,.179,enamel,.048);
        bulb(...wrist,.108,.091,.106,joint,.77);
      }
      part('Ash-Warden • arc rifle',[0,.82,.31],(o,t,m,f)=>{o.position.z=.31-f*.083; o.rotation.x=-f*.126;});
      box(-.045,.82,.351,.196,.194,.512,gun,.038);
      bar([-.057,.663,.307],[-.057,.858,.365],.086,.09,carbon,.012);
      box(-.045,.884,.497,.25,.125,.429,steel,.022);
      box(-.045,.929,.433,.161,.084,.184,carbon,.018);
      lamp(-.045,.892,.534,.264,.057,.169);
      axle([-.045,.857,.726],Z,.108,.269,ice,10,true);
      for (let i=0;i<5;i++) axle([-.045,.857,.662+i*.04],Z,.117,.015,steel,10);
      axle([-.045,.857,.905],Z,.135,.16,gun,10);
      axle([-.045,.857,.987],Z,.11,.015,frost,10);
      axle([-.045,.857,.996],Z,.084,.014,carbon,10);
      axle([-.045,.857,1.007],Z,.057,.013,ice,10,true);
      for (const s of sides) {
        part('Ash-Warden • greave '+s,[0,0,0],step(s,12,.095,.105));
        const z=s*.104;
        const knee=[s*.232,.335,z+.055], ankle=[s*.258,.143,z-.015];
        bar([s*.14,.589,0],knee,.207,.225,gun,.042);
        bar([s*.168,.558,.044],knee,.236,.214,frost,.044);
        bar(knee,ankle,.224,.211,steel,.042);
        bulb(...knee,.129,.125,.126,joint,.84);
        box(s*.232,.333,z+.141,.184,.185,.118,enamel,.041);
        box(s*.257,.092,z+.041,.268,.184,.399,gun,.042);
        box(s*.257,.042,z+.041,.279,.084,.416,carbon,.018);
        box(s*.257,.14,z+.142,.244,.11,.19,frost,.035);
      }
    }
    if (type==='tick'||type==='rail') {
      const spider=type==='tick';
      part(spider?'Core-Tick • extraction tank':'Anvil • turret mount');
      if (spider) {
        box(0,.509,0,.77,.434,1.08,gun,.13);
        box(0,.577,.248,.736,.425,.703,enamel,.107);
        box(0,.582,.534,.544,.344,.218,frost,.104);
        box(0,.596,.61,.506,.282,.134,joint,.085);
        for (const [x,y] of [[0,.645],[-.128,.575],[.128,.575]]) {
          axle([x,y,.679],Z,.067,.037,steel);
          axle([x,y,.703],Z,.052,.033,ice,8,true);
          axle([x,y,.722],Z,.027,.016,hot,8,true);
        }
        const a=[0,.626,.064], b=[0,1.051,-.718];
        const tank=(lo,hi,r,c,glow=false,r2=r) => cylinder(mix(a,b,lo),mix(a,b,hi),r,c,12,r2,glow);
        tank(-.04,.31,.324,joint);
        tank(.095,.284,.349,frost);
        tank(.145,.25,.36,enamel);
        tank(.31,.9,.273,0xed4b1a,true);
        tank(.34,.635,.277,amber,true);
        tank(.34,.417,.282,0xffdf78,true);
        tank(.647,.818,.277,0x9f3520);
        tank(.85,1,.301,gun);
        tank(.911,1,.311,enamel);
        tank(1,1.06,.267,steel,false,.21);
        tank(1.05,1.07,.21,joint);
        tank(1.063,1.085,.114,steel);
        tank(1.084,1.089,.073,amber,true);
        // Scattered flecks of superheated ore under the glass sleeve.
        const [u,v] = basis(a,b);
        for (let i=0;i<37;i++) {
          const angle=i*2.4, dir=plus(mul(u,Math.sin(angle)),mul(v,Math.cos(angle)));
          const mid=plus(mix(a,b,.352+.485*((i*13)%37)/37),mul(dir,.276));
          const side=cross(dir,unit(minus(b,a)));
          const r=.013+(i%4)*.006;
          face(plus(mid,mul(side,r)),plus(mid,mul(dir,.014)),plus(mid,[0,r*1.6,.004]),null,0xffe284,true);
          cylinder(mid,plus(mid,mul(dir,.008)),r*.76,i%3?0xffc44a:0xffeeac,4,r*.63,true);
        }
        for (const s of sides) {
          bar([s*.271,.72,-.124],[s*.271,1.044,-.718],.043,.06,steel);
          axle([s*.378,.468,.144],X,.104,.093,joint);
          axle([s*.425,.468,.144],X,.063,.042,frost);
        }
        const pivot=[0,.428,.529];
        const tip=[0,.065,1.097], axis=unit(minus(tip,pivot));
        part('Core-Tick • auger',pivot,(o,t,m,f)=>{
          o.quaternion.setFromAxisAngle(o.userData.spinAxis,t*(m?12:21));
          o.position.y=.428-f*.035;
        });
        current.spin=axis;
        cylinder(pivot,mix(pivot,tip,.309),.184,steel,10,.163);
        cylinder(mix(pivot,tip,.154),mix(pivot,tip,.263),.191,joint,10);
        cylinder(mix(pivot,tip,.22),tip,.114,gun,10,.009);
        for (let i=0;i<4;i++) {
          const t=.292+i*.153, r=.161-i*.029;
          cylinder(mix(pivot,tip,t),mix(pivot,tip,t+.118),r,i===1?frost:steel,10,r-.065);
        }
        bar(mix(pivot,tip,.28),mix(pivot,tip,.355),.35,.07,yellow);
      } else {
        box(0,.804,-.155,1.368,.447,1.754,joint,.123);
        box(0,.914,-.13,1.261,.383,1.785,frost,.084);
        axle([0,1.127,-.242],Y,.654,.185,gun,12);
        axle([0,1.21,-.242],Y,.584,.079,steel,12);
        box(0,1.325,-.527,.935,.613,1.21,enamel,.151);
        box(0,1.49,-.544,.957,.317,1.127,gun,.102);
        box(0,.93,.749,.749,.351,.165,gun,.062);
        vent(0,.921,.843,.41,.246,4);
        for (const s of sides) {
          lamp(s*.273,.984,.846,.069,.124,.055);
          box(s*.534,1.377,-.563,.208,.579,1.071,enamel,.087);
          axle([s*.607,1.461,-.287],X,.289,.197,steel,12);
          axle([s*.701,1.461,-.287],X,.232,.079,joint,12);
          axle([s*.751,1.461,-.287],X,.149,.053,frost,10);
          axle([s*.777,1.461,-.287],X,.087,.035,gun,10);
          box(s*.499,1.352,.171,.242,.281,.552,frost,.055);
          box(s*.499,1.359,.433,.188,.213,.109,joint,.031);
          lamp(s*.499,1.367,.493,.097,.107,.034,ice);
        }
        part('Anvil • recoil cradle',[0,1.62,-.241],(o,t,m,f)=>{o.position.z=-.241-f*.228;});
        const breech=[0,1.553,-1.215], nose=[0,1.935,1.968];
        const segment=(a,b,w,h,c,bv=0,y=0,glow=false)=>{
          const adj=[0,y,0];
          bar(plus(mix(breech,nose,a),adj),plus(mix(breech,nose,b),adj),w,h,c,bv,glow);
        };
        segment(0,.434,.733,.552,frost,.105);
        segment(.038,.249,.754,.589,enamel,.086);
        segment(.144,.181,.768,.599,steel,.098);
        segment(.259,.359,.763,.583,gun,.097);
        segment(.365,.441,.706,.593,enamel,.117);
        segment(.048,.232,.379,.071,gun,.019,.29);
        for(let i=0;i<4;i++) segment(.066+i*.043,.085+i*.043,.328,.024,steel,0,.331);
        const sight=[0,1.985,-.143];
        axle(sight,Z,.105,.433,gun,10);
        axle([0,1.985,.068],Z,.124,.078,frost,10);
        axle([0,1.985,.114],Z,.095,.025,ice,10,true);
        bar([.109,1.983,-.265],[.109,1.983,.007],.033,.047,ice,0,true);
        segment(.423,.98,.236,.253,joint,.037);
        segment(.416,.965,.33,.088,ice,.014,0,true);
        for (const s of sides) {
          segment(.398,1,.385,.139,steel,.032,s*.147);
          segment(.452,.815,.408,.089,enamel,.026,s*.181);
          segment(.855,.89,.412,.145,gun,.027,s*.147);
          segment(.928,1.014,.448,.196,frost,.049,s*.161);
          segment(.993,1.026,.371,.148,joint,.021,s*.157);
        }
        lamp(0,1.942,1.935,.264,.125,.174,hot,.027);
      }
      for(const phase of sides) {
        part('Tripod '+phase,[0,0,0],step(phase,spider?14:7,spider ? .069 : .093,spider ? .087 : .146));
        for (let i=-1;i<=1;i++) {
          if (!spider && !i) continue;
          const s=(spider?i===0:i===1)?phase:-phase;
          if(spider) {
            const hip=[s*.293,.436,i*.317];
            const elbow=[s*(i ? .551 : .65),.681,i*.505];
            const ankle=[s*(i ? .784 : .904),.255,i*.724];
            const claw=[s*(i ? .729 : .843),.011,i*.773];
            cylinder(hip,elbow,.075,gun);
            axle(elbow,X,.105,.132,gun);
            axle(plus(elbow,[s*.066,0,0]),X,.064,.035,frost);
            bar(elbow,ankle,.151,.155,steel,.024);
            bar(mix(elbow,ankle,.114),mix(elbow,ankle,.814),.183,.174,enamel,.032);
            axle(ankle,X,.084,.167,joint);
            axle(plus(ankle,[s*.087,0,0]),X,.046,.022,yellow);
            cylinder(ankle,claw,.074,joint,6,.014);
          } else {
            const hip=[s*.61,.883,i*.57-.123];
            const knee=[s*.971,1.084,i*.805-.123];
            const ankle=[s*1.226,.238,i*1.072-.123];
            cylinder(hip,knee,.149,steel);
            axle(knee,Z,.185,.316,gun,10);
            axle(plus(knee,[0,0,.153]),Z,.102,.071,steel);
            bar(knee,ankle,.222,.261,joint,.043);
            bar(mix(knee,ankle,.135),mix(knee,ankle,.681),.331,.369,enamel,.051);
            const p=mix(knee,ankle,.503);
            const [u,v,axis]=basis(knee,ankle);
            bar(mix(knee,ankle,.389),mix(knee,ankle,.617),.339,.381,joint);
            stripes(plus(p,mul(v,.192)),u,mul(axis,-1),.338,.204);
            stripes(plus(p,mul(u,.171)),mul(v,-1),mul(axis,-1),.38,.204);
            stripes(plus(p,mul(u,-.171)),v,mul(axis,-1),.38,.204);
            axle(ankle,Z,.15,.343,gun);
            axle(plus(ankle,[0,0,.172]),Z,.097,.047,frost);
            box(ankle[0],.11,ankle[2],.376,.218,.474,steel,.04);
            box(ankle[0],.054,ankle[2],.415,.106,.552,carbon,.03);
          }
        }
      }
    }
    if (type==='moth') {
      part('Frost-Moth • flight frame');
      // Narrow faceted greenhouse and tapered tail boom.
      let rear;
      for (const [z,y,w,h,c] of [
        [-1.47,.095,.11,.093,steel],[-.675,.049,.206,.127,frost],
        [-.411,0,.347,.241,gun],[.246,0,.332,.293,enamel],
        [.441,-.012,.329,.274,frost],[.813,-.061,.305,.243,glass],
        [1.189,-.189,.253,.169,glass],[1.349,-.226,.186,.129,enamel]
      ]) {
        const ring=section([0,y,z],X,Y,w,h,.45*Math.min(w,h));
        if (!rear) cap(ring.slice().reverse(),gun,false);
        else band(rear,ring,c);
        rear=ring;
      }
      cap(rear,frost,false);
      bar([0,.272,.407],[0,.196,.814],.039,.043,enamel);
      bar([0,.196,.814],[0,-.015,1.191],.043,.044,enamel);
      box(0,-.228,1.343,.16,.132,.126,joint,.03);
      lamp(0,-.222,1.413,.097,.079,.038,ice,.01);
      bar([0,.296,.016],[0,.25,.359],.36,.078,frost,.02);
      for(const s of sides) {
        bar([0,.083,-1.146],[s*.637,.151,-1.317],.079,.273,frost,.021);
        box(s*.529,.149,-1.301,.116,.105,.232,gun,.016);
        bar([s*.514,.135,-1.281],[s*.606,.502,-1.477],.061,.202,enamel,.016);
        bar([s*.349,-.037,.449],[s*.279,-.19,1.194],.063,.132,enamel,.023);
        bar([s*.351,.062,.417],[s*.263,.166,.809],.058,.054,frost);
        bar([s*.263,.167,.809],[s*.216,-.02,1.195],.056,.055,enamel);
        bar([s*.272,.189,.823],[s*.322,-.293,.805],.042,.051,frost);
        box(s*.279,-.205,.998,.077,.086,.26,gun,.018);
        lamp(s*.315,-.204,.998,.027,.049,.15);
        axle([s*.449,.026,-.122],Z,.217,1.006,enamel,10);
        axle([s*.449,.026,.354],Z,.232,.249,gun,10);
        axle([s*.449,.026,.487],Z,.189,.054,steel,10);
        axle([s*.449,.026,.52],Z,.147,.041,blue,10,true);
        axle([s*.449,.026,.543],Z,.097,.016,ice,10,true);
        axle([s*.449,.026,-.683],Z,.187,.171,joint,10);
        axle([s*.449,.026,-.776],Z,.126,.038,ice,10,true);
        bar([s*.191,.214,.022],[s*1.366,.116,-.072],.143,.404,enamel,.042);
        bar([s*.812,.133,-.032],[s*1.081,.119,-.054],.158,.431,joint,.026);
        stripes([s*.936,.221,-.042],X,[0,0,-1],.228,.371,2);
        lamp(s*1.36,.128,.144,.143,.06,.031);
        lamp(s*.322,.266,.011,.144,.034,.24);
        box(s*1.363,.092,-.062,.346,.391,.402,enamel,.097);
        axle([s*1.363,.281,-.062],Y,.118,.136,gun,10);
        axle([s*1.363,-.156,-.062],Y,.154,.163,steel,10);
        axle([s*1.363,-.242,-.062],Y,.122,.101,joint,10);
        axle([s*1.363,-.293,-.062],Y,.096,.027,ice,10,true);
        for (const z of [-.317,.658]) {
          const a=[s*.184,-.228,z], b=[s*.42,-.436,z-.067], c=[s*.428,-.698,z+.064];
          cylinder(a,b,.047,steel);
          axle(b,X,.07,.116,joint);
          cylinder(b,c,.048,gun,6,.019);
          cylinder(a,mix(a,b,.58),.063,enamel);
        }
      }
      for(const s of sides) {
        part('Frost-Moth • rotor '+s,[s*1.363,.367,-.062],(o,t)=>{o.rotation.y=t*s*42;});
        current.disk=true;
        axle(current.pivot,Y,.094,.119,steel);
        for(let i=0;i<3;i++) {
          const dir=[Math.cos(tau*i/3),0,Math.sin(tau*i/3)];
          const edge=[-dir[2],0,dir[0]];
          function wing(r,d) {return plus(current.pivot,plus(mul(dir,r),mul(edge,d)));}
          face(wing(.061,.047),wing(.781,.079),wing(.766,-.09),wing(.061,-.021),gun);
          face(...[wing(.69,.076),wing(.755,.075),wing(.749,-.084),wing(.685,-.081)].map(a=>plus(a,[0,.003,0])),yellow);
        }
      }
    }
    if (type==='lifter') {
      part('Gantry Lifter • hoist ship');
      box(0,0,-.063,1.581,1.174,3.582,gun,.22);
      box(0,.012,-.154,1.661,1.28,3.117,frost,.239);
      for (const z of [-1.191,-.144,.891]) {
        box(0,.023,z,1.693,1.301,.953,enamel,.198);
        box(0,.02,z-.458,1.731,1.374,.114,steel,.154);
        box(0,.047,z-.42,1.756,1.395,.063,joint,.161);
        box(0,.684,z,.734,.074,.573,steel,.032);
        box(0,.718,z,.639,.039,.451,gun,.027);
        for(let i=0;i<4;i++) box(0,.741,z-.152+.1*i,.56,.027,.041,frost);
        lamp(0,.711,z+.369,.375,.022,.041);
        for (const s of sides) {
          box(s*.839,.027,z,.082,.688,.817,frost,.019);
          box(s*.871,.016,z,.061,.571,.728,enamel,.024);
          box(s*.897,.151,z+.262,.046,.168,.052,steel);
          box(s*.852,-.252,z,.094,.086,.689,steel);
          box(s*.652,.632,z,.138,.086,.744,steel,.017);
          box(s*.881,-.219,z,.061,.139,.728,joint);
          stripes([s*.914,-.219,z],[0,0,-s],Y,.706,.129,5);
        }
      }
      // Cockpit mask.
      box(0,0,1.458,1.594,1.203,.751,enamel,.157);
      box(0,.026,1.729,.898,1.14,.439,gun,.101);
      box(0,.213,1.817,.779,.606,.345,glass,.079);
      box(0,.21,1.992,.057,.622,.035,steel);
      box(0,.563,1.882,.832,.116,.246,frost,.023);
      box(0,-.202,1.904,.68,.219,.119,carbon,.034);
      lamp(0,-.208,1.974,.372,.061,.03);
      for (const s of sides) {
        vent(s*.603,.102,1.837,.257,.659,6);
        box(s*.561,-.398,1.841,.347,.184,.087,carbon);
        stripes([s*.561,-.397,1.886],X,Y,.347,.178);
        axle([s*.462,-.571,1.716],Z,.136,.218,gun,10);
        axle([s*.462,-.571,1.846],Z,.087,.056,ice,10,true);
        box(s*.929,.219,-1.139,.633,.761,1.607,enamel,.119);
        box(s*.929,.223,-1.312,.679,.79,.331,steel,.089);
        box(s*.929,.223,-1.228,.702,.813,.165,joint,.096);
        vent(s*.994,.196,-.333,.423,.507,5);
        axle([s*.926,.231,-1.911],Z,.302,.238,gun,12);
        axle([s*.926,.231,-2.049],Z,.219,.058,ice,12,true);
        bar([s*.851,-.041,-1.293],[s*1.49,-.322,-1.547],.104,.586,frost,.032);
        box(s*1.484,-.32,-1.548,.142,.127,.505,enamel,.021);
        lamp(s*1.49,-.32,-1.29,.084,.061,.03,s>0?red:ice);
        for (const z of [-1.289,.895]) {
          axle([s*.659,-.492,z],Y,.232,.311,steel);
          axle([s*.659,-.641,z],Y,.199,.171,joint);
          axle([s*.659,-.739,z],Y,.16,.059,ice,10,true);
        }
      }
      part('Gantry Lifter • grapples',[0,-.607,0],(o,t,m,f)=>{
        o.rotation.x=(m ? .122 : 0)+.047*Math.sin(t*3.3);
        o.scale.y=1+f*.46;
      });
      for (const s of sides) for (const z of [-.976,1.269]) {
        const x=s*.53;
        axle([x,-.892,z],Y,.029,.579,carbon,6);
        box(x,-1.152,z,.102,.294,.182,gun,.022);
        box(x,-1.208,z,.141,.11,.189,yellow,.014);
        axle([x,-1.272,z],X,.072,.106,steel);
        bar([x,-1.286,z],[x,-1.442,z-.039],.059,.055,joint);
        bar([x,-1.442,z-.039],[x,-1.456,z+.091],.061,.055,joint);
        bar([x,-1.456,z+.091],[x,-1.366,z+.124],.058,.053,joint);
      }
    }
    if (!parts.length) throw new Error('Unknown Imperial chassis: '+type);
    function pack(data,pivot) {
      const g = new THREE.BufferGeometry();
      for (const [attr,values] of [['position',data.v],['normal',data.n],['color',data.c]]) {
        g.setAttribute(attr,new THREE.Float32BufferAttribute(values,3));
      }
      g.translate(...mul(pivot,-1)); g.computeBoundingSphere();
      return g;
    }
    return parts.map(({name,pivot,animate,solid,glow,disk,spin})=>({
      name,pivot,animate,disk,spin,
      armor:pack(solid,pivot), lamps:glow.v.length?pack(glow,pivot):null
    }));
  }
  return type => {
    if (!kits.has(type)) kits.set(type,build(type));
    const root=new THREE.Group(), motors=[];
    root.name=type;
    for (const kit of kits.get(type)) {
      const node=new THREE.Mesh(kit.armor,shell);
      node.name=kit.name;
      node.castShadow=true; node.receiveShadow=true;
      node.position.fromArray(kit.pivot);
      if (kit.spin) node.userData.spinAxis=new THREE.Vector3(...kit.spin);
      if (kit.lamps) node.add(new THREE.Mesh(kit.lamps,lens));
      if (kit.disk) node.add(new THREE.Mesh(rotorDisk,blur));
      if (kit.animate) motors.push({node,act:kit.animate});
      root.add(node);
    }
    root.userData.animate=(time,moving=false,firing=0)=>{
      for (const motor of motors) motor.act(motor.node,time,moving,firing);
    };
    return root;
  };
})();
