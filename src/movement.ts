import { Group, Material, Path, Shape, MathUtils } from 'three'
import { Part, TAU, sin, cos, PI, polar, shell, ivory, silver, bright, satin, rhodium, carbon, ink, ruby, vermilion, dial, crystal, type Finish } from './geometry'

function repeat(n:number, f:(a:number,i:number)=>void, offset=0) {
  for(let i=0;i<n;i++) f(i*TAU/n+offset,i)
}

function gear(p: Part,r:number, teeth:number, spokes:number,m:Finish,h=.095) {
  const sh = new Shape(), pitch=TAU/teeth, d=Math.min(.075, pitch*r*.48)
  sh.moveTo(r-d,0)
  repeat(teeth,a=>{
    for(const [t,h] of [[.14,0],[.24,.24],[.31,.86],[.37,1],[.63,1],[.69,.86],[.76,.24],[.86,0],[1,0]])
      sh.lineTo(...polar(r-d+d*h,a+t*pitch))
  })
  sh.closePath()
  const w=TAU/spokes
  const rim=r*.87-d*.5, hub=r*.255
  repeat(spokes, a=>{
    const cut=new Path()
    cut.absarc(0,0,rim,a+.068,a+w-.068,false)
    cut.lineTo(...polar(hub,a+w-.185))
    cut.absarc(0,0,hub,a+w-.185,a+.185,true)
    cut.closePath()
    sh.holes.push(cut)
  })
  p.plate(sh,0,h,m,.004,0,0,0,6)
  p.ring(rim+.009,r-d*.96,h*.49,.011,bright,.004)
  p.ring(hub*.65,hub*1.1,h*.5,.02,rhodium,.006)
  p.ring(0,hub*.82,h*.65,.033,bright)
  p.ring(0,hub*.48,h*.8,.024,carbon)
  p.ring(0,hub*.32,h*.8+.01,.04,silver)
  if(r>.5) repeat(spokes,a=>{
    p.ring(0,.026,h*.5,.005,carbon,.002,...polar((rim+r-d)*.5,a),0,TAU,10)
  })
}

function pivot(p:Part,x:number,y:number,z:number,r=.15) {
  p.ring(0,r*1.26,z,.045,rhodium,.008,x,y)
  p.ring(0,r*1.1,z+.031,.053,bright,.01,x,y)
  p.ring(.68*r,.91*r,z+.055,.02,carbon,.007,x,y)
  p.ring(0,.73*r,z+.069,.042,ruby,.02,x,y)
  p.ring(0,.27*r,z+.09,.018,bright,.008,x,y)
}

function bridge(p:Part, points:number[][],z:number,h:number,m:Finish,b=.025) {
  const sh=new Shape()
  sh.moveTo(points[0][0],points[0][1])
  for(const [x,y,a,b,c,d] of points.slice(1)) {
    if(c!==undefined) sh.bezierCurveTo(x,y,a,b,c,d)
    else if(a!==undefined) sh.quadraticCurveTo(x,y,a,b)
    else sh.lineTo(x,y)
  }
  sh.closePath()
  p.plate(sh,z,h,m,b,0,0,0,18)
}

function barrel(p:Part) {
  p.ring(2.06,2.52,0,.135,satin,.033)
  p.ring(2.49,2.54,.06,.044,bright)
  p.ring(2.22,2.45,-.099,.075,carbon)
  p.ring(1.86,2.47,-.172,.115,ivory,.034)
  p.ring(2.28,2.39,-.237,.023,bright)
  p.ring(1.82,1.92,-.118,.163,silver)
  p.ring(1.74,1.78,-.126,.04,bright)
  p.ring(.38,.57,-.115,.11,satin)
  const sh=new Shape()
  sh.moveTo(.4,-.052)
  sh.bezierCurveTo(.75,-.08,1.49,-.02,1.95,-.31)
  sh.lineTo(1.95,.31)
  sh.bezierCurveTo(1.5,.015,.71,.12,.4,.052)
  sh.closePath()
  repeat(6,a=>{
    p.plate(sh,-.12,.09,rhodium,.013,0,0,a)
    p.ring(2.15,2.45,.09,.07,ivory,.021,0,0,a+.02,PI/3-.055)
    p.bolt(...polar(2.29,a+.135),.13,.071)
    p.ring(2.38,2.48,.24,.235,silver,.017,0,0,a+.22,.31)
    p.ring(2.36,2.54,.38,.081,bright,.015,0,0,a+.2,.35)
    p.ring(2.335,2.55,.47,.13,shell,.017,0,0,a+.18,.39)
    p.ring(2.4,2.57,.58,.047,bright,.009,0,0,a+.17,.41)
  })
  repeat(90,a=>p.box(...polar(2.52,a),-.005,.048,.042,.076,rhodium,a,0))
}

function middle(p:Part) {
  p.ring(2.21,2.36,-.21,.06,bright)
  p.ring(2.3,2.43,-.14,.095,carbon)
  p.ring(2.34,2.48,-.089,.054,silver)
  p.ring(2.44,2.46,-.022,.03,bright)
  repeat(3,(a,i)=>{
    const l=TAU/3
    p.ring(2.13,2.43,0,.145,ivory,.036,0,0,a+.12,l-.16)
    p.ring(2.11,2.14,.072,.022,silver,.007,0,0,a+.12,l-.16)
    p.ring(2.32,2.445,.1,.041,satin,.01,0,0,a+.21,l*.44)
    p.bolt(...polar(2.25,a+.25),.082,.054,true)
    p.bolt(...polar(2.264,a+l-.18),.082,.057)
    p.ring(2.37,2.395,.134,.016,bright,.008,0,0,a+1.32,.32)
    const [x,y]=polar(2.275,a+.81)
    p.ring(0,.115,.115,.07,silver,.008,x,y)
    p.ring(0,.058,.245,.31,rhodium,.007,x,y)
    p.ring(0,.09,.37,.09,satin,.013,x,y)
    if(i===1) p.ring(0,.096,.31,.019,vermilion,.004,x,y)
  },.11)
  // Ceramic train bridges follow the wheel pivots.
  bridge(p,[[2.15,.88],[1.76,.94,1.56,.67,1.58,.04],[1.55,-.34,1.18,-.34,1.1,-.04],
    [1.01,.36,.92,.79,.43,.84],[.04,.89,.06,1.29,.44,1.36],
    [1.14,1.48,1.5,1.25,1.88,1.32],[2.12,1.23,2.15,.88]],.105,.18,ivory)
  bridge(p,[[-2.25,.25],[-1.85,.16,-1.53,.28,-.92,.403],[-.64,.48,-.65,.78,-.94,.88],
    [-1.46,1.01,-1.25,1.54,-1.05,1.99],[-1.49,1.94,-1.85,1.48],
    [-1.69,1.05,-1.49,.62,-2.16,.72],[-2.29,.51,-2.25,.25]],.045,.17,satin)
  bridge(p,[[.11,-1.65],[.72,-1.62,1.19,-1.91,1.46,-1.72],[1.32,-1.38,1.22,-1.34,1.18,-1.06],
    [1.08,-.78,.78,-.8,.73,-1.09],[.56,-1.26,.32,-1.21,.14,-1.25],[-.075,-1.29,-.13,-1.57,.11,-1.65]],.02,.16,shell)
  pivot(p,1.32,.08,.2,.125)
  pivot(p,.45,1.08,.2,.125)
  pivot(p,-.98,.65,.133,.15)
  pivot(p,.97,-1.05,.11,.115)
  pivot(p,.14,-1.45,.11,.095)
  p.bolt(-1.48,.619,.13,.06)
  p.bolt(1.58,1.132,.2,.078)
  p.bolt(1.003,-1.49,.109,.066,true)
  p.bolt(-1.46,1.45,.136,.07,true)
}

const bx=-.76, by=-.73
function escapement(p:Part) {
  p.ring(.862,.954,0,.092,silver,.013)
  p.ring(.796,.829,0,.04,rhodium,.009)
  p.ring(.905,.921,.046,.006,carbon,.002)
  repeat(18,(a,i)=>{
    if(i%3===0) {
      p.ring(.804,.958,.062,.047,satin,.007,0,0,a-.09,.18,7)
      p.bolt(...polar(.875,a),.086,.034)
    } else p.box(...polar(.873,a),.047,.048,.025,.02,bright,a,0)
  })
  repeat(3,a=>p.box(...polar(.49,a),-.012,.811,.085,.062,silver,a,.012))
  p.ring(0,.19,.015,.09,satin)
  p.ring(.133,.169,.065,.016,bright)
}

function spring(p:Part) {
  const spiral:number[][]=[]
  for(let i=0;i<=300;i++) {
    const a=TAU*8*i/300, r=.14+.612*i/300
    spiral.push([...polar(r,a),0])
  }
  p.wire(spiral,.012,carbon,380,6)
  p.ring(0,.104,0,.33,silver)
  pivot(p,0,0,.17,.1)
}

function chapter(p:Part) {
  p.ring(2.13,2.48,0,.158,ivory,.034)
  p.ring(2.164,2.447,.079,.005,dial,.001)
  p.ring(2.482,2.501,-.006,.095,bright,.009)
  p.ring(2.44,2.505,-.062,.019,rhodium,.004)
  p.ring(2.074,2.147,-.045,.045,silver,.009)
  p.ring(2.091,2.132,.005,.066,satin,.008)
  p.ring(2.02,2.044,.053,.026,bright,.01)
  p.ring(2.315,2.48,-.119,.061,silver,.015)
  p.ring(2.333,2.459,-.169,.04,carbon,.008)
  p.ring(2.394,2.51,-.196,.03,bright,.007)
  repeat(83,(angle,i)=>{
    const a=PI-angle
    if(i%10===0 && i!==80) {
      p.box(...polar(2.102,a),.105,.198,.06,.061,bright,a,.012)
      p.box(...polar(2.102,a),.137,.173,.036,.007,i?ink:vermilion,a,.002)
    } else p.box(...polar(2.185,a),.088,.072,.012,.014,ink,a,0)
  },PI/2)
  repeat(4,(a,i)=>{
    p.ring(2.478,2.54,-.007,.122,satin,.014,0,0,a,.13,10)
    p.bolt(...polar(2.496,a+.065),.064,.029,i%2===0)
  },.274)
}

function hand(p: Part) {
  bridge(p,[[-.51,.039],[-.51,-.039],[.16,-.026],[2.825,-.009],[2.97,0],[2.825,.009],[.16,.026]],0,.035,vermilion,.004)
  p.ring(.07,.121,.001,.04,vermilion,.009,-.51,0)
  p.ring(0,.153,.015,.095,bright,.015)
  p.ring(0,.119,.065,.04,carbon,.007)
  p.ring(0,.083,.09,.028,vermilion)
  p.ring(0,.041,.105,.031,bright)
}

export function movement(root:Group, material:Material, glass:Material, anchors:Group[]) {
  const rear=new Part(root)
  barrel(rear)
  rear.finish(material)
  const train=new Part(root)
  const wheels: {wheel:Part,rate:number}[]=[]
  // Axles span the train. Adjacent gears turn in opposite directions.
  const layout: [number,number,number,number,number,number,Finish][]=[
    [-.98,.65,-.24,.923,66,8,silver],[.45,1.08,-.24,.627,44,6,satin],
    [1.32,.08,-.24,.756,54,7,rhodium],[.97,-1.05,-.24,.508,36,6,silver],
    [.14,-1.45,-.24,.478,34,5,satin],[bx,by,-.335,.76,54,8,rhodium],
    [0,0,-.061,.554,40,5,silver],[1.341,.079,-.055,.327,19,4,silver],
    [-.98,.65,-.065,.312,21,5,rhodium],[-.147,1.596,-.412,.536,38,7,silver],
    [-1.52,-.126,-.08,.345,24,5,satin]
  ]
  layout.forEach(([x,y,z,r,teeth,spokes,m],i)=>{
    const wheel=new Part(train,x,y,z)
    gear(wheel,r,teeth,spokes,m)
    wheel.finish(material)
    wheels.push({wheel,rate:(i%2===0?1:-1)*4.7/teeth})
    train.ring(0,.072,-.225,.636,bright,.007,x,y)
    if(i<5) {
      train.ring(.092,.167,z-.1,.073,carbon,.009,x,y)
      train.ring(0,.117,z+.076,.091,satin,.012,x,y)
    }
  })
  middle(train)
  train.finish(material)
  const balance=new Part(root,bx,by), wheel=new Part(balance)
  escapement(wheel)
  wheel.finish(material)
  const coil=new Part(balance,0,0,.116)
  spring(coil)
  coil.finish(material)
  balance.ring(.947,1,.028,.052,bright,.01,0,0,.45,4.7)
  bridge(balance,[[-1.48,.003],[-1.17,.09,-.681,.13,-.17,.125],[-.07,.108,-.07,-.089,-.197,-.101],
    [-.57,-.069,-.93,-.079,-1.22,-.274],[-1.38,-.206,-1.48,.003]],.25,.089,[0xdbdddf,.77,.345,1,2],.013)
  balance.bolt(-1.25,-.06,.295,.064)
  balance.ring(0,.082,-.18,.79,rhodium,.01,-1.25,-.06)
  balance.ring(0,.112,.187,.055,bright,.011,-1.25,-.06)
  // Regulating index and a fine adjustment scale on the balance cock.
  balance.ring(.261,.396,.251,.071,satin,.012,0,0,2.29,1.58)
  for(let i=0;i<=20;i++){
    const angle=2.36+i*.072
    balance.box(...polar(.335,angle),.287,i%5===0?.077:.043,.006,.003,ink,angle,0)
  }
  balance.box(...polar(.3,2.815),.3,.238,.028,.018,vermilion,2.815)
  balance.ring(.124,.202,.279,.043,bright,.01)
  balance.ring(.178,.185,.301,.005,carbon,.002)
  balance.ring(.16,.168,.301,.005,rhodium,.002)
  balance.finish(material)
  const spindle=new Part(root)
  spindle.ring(0,.086,.2,1.64,bright)
  spindle.ring(0,.23,.073,.245,carbon)
  spindle.ring(.086,.265,.182,.098,silver,.019)
  spindle.ring(.082,.19,.26,.061,ivory)
  spindle.ring(0,.142,.617,.12,silver)
  spindle.ring(.082,.185,.705,.054,bright)
  for(let i=0;i<5;i++)spindle.ring(.079,.119,.359+.034*i,.022,rhodium,.004)
  spindle.finish(material)
  const face=new Part(root)
  chapter(face)
  face.finish(material)
  const lens=new Part(face)
  lens.ring(1.67,2.126,-.028,.051,crystal,.012)
  lens.finish(glass)
  const needle=new Part(root)
  hand(needle)
  needle.finish(material)
  const bezel=new Part(root)
  bezel.ring(2.604,2.643,0,.038,bright,.011)
  bezel.ring(2.669,2.686,.009,.017,silver,.005,0,0,1.6,4.01)
  repeat(12,(a,i)=>{
    bezel.ring(2.592,2.652,.01,.054,i===3?vermilion:rhodium,.009,0,0,a-.029,.058,6)
  })
  bezel.finish(material)
  const casing=new Part(root)
  repeat(3,(a,i)=>{
    const len=[1.49,1.78,1.32][i]
    casing.ring(2.488,2.615,-.444,.342,ivory,.036,0,0,a,len)
    casing.ring(2.522,2.627,-.647,.051,bright,.012,0,0,a+.013,len-.026)
    casing.ring(2.55,2.625,-.686,.029,carbon,.007,0,0,a+.031,len-.062)
    casing.ring(2.538,2.589,-.23,.04,silver,.009,0,0,a+.027,len-.054)
    for(const f of [.07,len-.07]) casing.bolt(...polar(2.551,a+f),-.277,.037)
    casing.ring(2.491,2.568,-.471,.257,silver,.01,0,0,a+len+.138,.186)
  },.15)
  casing.finish(material)
  // Three threaded guide pins lift off the posts when the dial separates.
  const pins=new Part(root)
  repeat(3,a=>{
    const [x,y]=polar(2.275,a)
    pins.ring(0,.044,-.1,.38,silver,.007,x,y,0,TAU,20)
    pins.ring(0,.086,.091,.065,satin,.008,x,y,0,TAU,22)
    pins.ring(.035,.089,.056,.016,bright,.004,x,y,0,TAU,22)
    pins.box(x,y,.124,.138,.016,.004,carbon,a,0)
    for(let i=0;i<6;i++)pins.ring(.039,.052,-.267+.023*i,.012,rhodium,.003,x,y,0,TAU,16)
  },.92)
  pins.finish(material)
  const satellites=new Part(root)
  satellites.ring(2.74,2.754,-.58,.016,silver,.006,0,0,-2.5,4.78)
  satellites.ring(2.788,2.796,-.621,.012,rhodium,.004,0,0,-1.9,1.87)
  satellites.finish(material)
  for (const [part,x,y,z] of [[face,-1.45,1.58,.1],[casing,2.43,-.78,-.31],[balance,0,0,.36],[balance,.68,.59,.05],[balance,-1.25,-.06,.31],[rear,-1.95,.7,0]] as const) {
    const node=new Group()
    node.position.set(x,y,z)
    part.add(node)
    anchors.push(node)
  }
  // Outer, frost-covered voussoirs follow the pointer before peeling off the dial.
  const rock:Finish=[0x9ca7b4,.31,.79,0,3]
  const lit:Finish=[0xe7f7ff,.2,.1,0,4]
  const outer:Part[]=[]
  repeat(41,(a,i)=>{
    const block=new Part(root)
    const pitch=TAU/41
    const radius=2.93+.047*sin(7*a)+.027*cos(13*a)
    block.ring(2.62,radius,-.08,1.76,rock,.067,0,0,a,pitch-.008,14)
    block.ring(2.71,radius-.028,.79,.112,rock,.028,0,0,a+.006,pitch-.018,10)
    block.ring(2.667,2.699,.814,.037,lit,.008,0,0,a+.007,pitch-.022,10)
    block.ring(radius-.008,radius+.017,-.62,.056,satin,.008,0,0,a,pitch-.01,11)
    block.ring(radius-.008,radius+.018,.46,.046,silver,.008,0,0,a,pitch-.01,11)
    if(i%3===0)block.bolt(...polar(2.806,a+.074),.844,.055,true)
    else block.box(...polar(2.819,a+.073),.846,.104,.012,.007,carbon,a+.073)
    const capacity=sin(a+.29)
    if(capacity>.18)block.rime(radius,a-.012,pitch+.015,.39*capacity**1.5,[0xf4f8ff,.02,.72,0,5])
    block.finish(material)
    outer.push(block)
  })
  const halo=new Part(root)
  halo.ring(2.564,2.648,.56,.11,lit,.014)
  halo.ring(2.52,2.562,.58,.055,rhodium,.014)
  halo.ring(2.53,2.73,-.51,1.1,carbon,.025)
  halo.finish(material)
  for(const i of [5,13,19,1]){
    const node=new Group()
    node.position.set(...polar(2.805,(i+.5)*TAU/41),.86)
    outer[i].add(node)
    anchors.push(node)
  }
  return function pose(t:number,phase:number,energy:number,hover:number,mobile:boolean,aim:number,hold:number) {
    const lift=MathUtils.smoothstep(phase,0,.47)
    outer.forEach((block,i)=>{
      const a=TAU*(i+.5)/outer.length
      const strength=hover*Math.exp(5*(cos(a-aim)-1))
      const weight=.82+.18*sin(17*a)
      const gap=(.044+.81*strength+hold*.62+lift*1.72+MathUtils.smoothstep(phase,.48,.96)*6)*weight
      block.position.set(gap*cos(a),gap*sin(a),.42*strength+lift*(sin(7*a)*.52-.32))
      block.rotation.z=lift*.146+.018*strength
      block.rotation.x=.047*cos(7*a)*(lift+hold)
    })
    halo.position.z=-lift*.92
    const open=MathUtils.smoothstep(phase,0,.82)
    const travel=MathUtils.smoothstep(phase,.16,1)
    const vibration=.027*energy
    const separate=MathUtils.smoothstep(phase,.1,.452)*(1-MathUtils.smoothstep(phase,.5,.88))
    rear.position.z=-.947-1.42*open
    rear.rotation.z=-.195*open-.017*t
    train.position.z=-.12-.44*open+.295*separate
    for(const {wheel,rate} of wheels) wheel.rotation.z=t*rate
    balance.position.z=.2+.23*travel+vibration+.856*separate
    balance.rotation.z=.35*separate
    balance.position.x=bx+.21*separate
    wheel.rotation.z=.24*t
    coil.rotation.z=.047*t
    const exit=MathUtils.smoothstep(phase,.37,.98)
    const throwDistance=exit*(mobile?10:4.6)
    pins.position.z=.462+open*1.53+throwDistance
    pins.visible=phase<.88
    face.position.z=.797+open*1.71+travel*1.3+hover*.163+vibration+throwDistance
    face.rotation.z=.23*open
    bezel.position.z=1.124+2.6*open+travel*1.9+.23*hover+2*vibration+throwDistance
    bezel.rotation.z=-.041*t+open*.83
    needle.position.z=1.023+open*1.87+travel*1.56+hover*.111+vibration+throwDistance
    needle.rotation.z=PI/2-(12+t)*TAU/83
    casing.position.z=-open*.62+.018*energy
    casing.rotation.z=.029*t-.54*open
    satellites.position.z=-1.24*open
    satellites.rotation.z=-.031*t
    satellites.rotation.x=.14+.075*sin(t*.23)+travel*.62
    satellites.rotation.y=.041*cos(t*.256)-.41*open
  }
}
