import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute,
  Group, Material, Mesh, Shape, TubeGeometry, Vector3
} from 'three'

export const TAU = Math.PI * 2
export const { sin, cos, PI } = Math
export type Finish = [number, number, number, number, number?] // albedo, metalness, roughness, lathe finish, print
export const ivory: Finish = [0xfffefa, .025, .28, 0]
export const shell: Finish = [0xeaeae6, .16, .37, 0]
export const silver: Finish = [0xf8f8fc, .97, .175, .38]
export const bright: Finish = [0xffffff, 1, .075, .12]
export const satin: Finish = [0xebecee, .87, .36, 1]
export const rhodium: Finish = [0xaaaeb4, .94, .22, .58]
export const carbon: Finish = [0x38393e, .86, .31, .75]
export const ink: Finish = [0x191b1d, .24, .38, 0]
export const ruby: Finish = [0xce160c, .35, .15, .12]
export const vermilion: Finish = [0xff3814, .04, .23, .05]
export const dial: Finish = [0xfffefa,.025,.28,0,1]
export const crystal: Finish = [0xeaf0f3, .15, .14, 0]
type XY = [number, number]
export function polar(r: number, a: number): XY { return [r*cos(a), r*sin(a)] }

// Batch all surfaces that move as a single part, with a separate finish per vertex.
export class Part extends Group {
  private positions: number[] = []
  private normals: number[] = []
  private paint: number[] = []
  private surface: number[] = []
  private indices: number[] = []
  constructor(parent: Group, x=0, y=0, z=0) {
    super()
    this.position.set(x,y,z)
    parent.add(this)
  }

  private vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,m:Finish,r:number) {
    this.positions.push(x,y,z)
    this.normals.push(nx,ny,nz)
    this.paint.push(m[0]>>16,(m[0]>>8)&255,m[0]&255, m[4] || 0)
    this.surface.push(m[1],m[2],m[3],r)
  }

  // Revolve a bevelled cross-section. Hard edges keep independent normals.
  ring(inner:number,outer:number,z:number,h:number,m:Finish,b=.01,
       x=0,y=0, a=0, length=TAU, resolution=0) {
    b = Math.min(b, h*.49, (outer-inner)*.48)
    const lo=z-h/2, hi=z+h/2
    const n=resolution || Math.max(12,Math.ceil(Math.min(240,36+outer*82)*length/TAU))
    const path: number[][] = []
    const corner=(r:number,height:number,start:number) => {
      for(let j=0;j<=2;j++){
        const angle=start+PI*j/4
        path.push([r+b*cos(angle),height+b*sin(angle),cos(angle),sin(angle)])
      }
    }
    if(inner>0) corner(inner+b,lo+b,PI)
    else path.push([0,lo,0,-1])
    corner(outer-b,lo+b,-PI/2)
    corner(outer-b,hi-b,0)
    if(inner>0) {
      corner(inner+b,hi-b,PI/2)
      path.push(path[0])
    } else path.push([0,hi,0,1])
    const offset=this.positions.length/3, row=path.length
    for(let i=0;i<=n;i++) {
      const t=a+length*i/n, c=cos(t), s=sin(t)
      for(let j=0;j<row;j++) {
        const [r,zz,nr,nz]=path[j]
        this.vertex(x+r*c,y+r*s,zz,nr*c,nr*s,nz,m,r)
        if(i>0 && j>0) {
          const k=offset+i*row+j
          this.indices.push(k-row-1,k-1,k,k-row-1,k,k-row)
        }
      }
    }
    if(length<TAU-.0001) {
      for(const side of [0,1]) {
        const t=a+side*length, c=cos(t), s=sin(t), d=side*2-1
        const base=this.positions.length/3
        this.vertex(x+c*(inner+outer)/2,y+s*(inner+outer)/2,z,-s*d,c*d,0,m,inner)
        path.forEach(([r,zz],j)=>{
          this.vertex(x+r*c,y+r*s,zz,-s*d,c*d,0,m,r)
          if(j) this.indices.push(base,base+j+side,base+j+1-side)
        })
      }
    }
    return this
  }

  private append(g:BufferGeometry, m:Finish, x:number,y:number,z:number, rot=0) {
    const {position:p,normal:n}=g.attributes
    const start=this.positions.length/3, c=cos(rot), s=sin(rot)
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i)
      this.vertex(x+u*c-v*s,y+v*c+u*s,z+p.getZ(i),
        c*n.getX(i)-s*n.getY(i),c*n.getY(i)+s*n.getX(i),n.getZ(i),m,Math.hypot(u,v))
    }
    if(g.index) for(let i=0;i<g.index.count;i++) this.indices.push(start+g.index.getX(i))
    else for(let i=0;i<p.count;i++) this.indices.push(start+i)
    g.dispose()
    return this
  }

  plate(shape:Shape,z:number,h:number,m:Finish,b=.008,x=0,y=0,a=0,segments=12) {
    b=Math.min(b,h*.475)
    const geo=new ExtrudeGeometry(shape, {steps:1,depth:h-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:segments})
    return this.append(geo,m,x,y,z-h/2+b,a)
  }

  wire(coords:number[][], radius:number, m:Finish, n=60, sides=8) {
    const curve=new CatmullRomCurve3(coords.map(p=>new Vector3(...p)))
    return this.append(new TubeGeometry(curve,n,radius,sides),m,0,0,0)
  }

  box(x:number,y:number,z:number,l:number,w:number,h:number,m:Finish,a=0,b=.003) {
    b=Math.min(l*.45,w*.45,h*.45,b)
    const u=l/2-b, v=w/2-b, sh=new Shape()
    sh.moveTo(-u,-v); sh.lineTo(u,-v); sh.lineTo(u,v); sh.lineTo(-u,v); sh.closePath()
    return this.plate(sh,z,h,m,b,x,y,a,1)
  }

  // Snow accumulates on the exposed arcs. Shape both lips so the deposit
  // can be seen in profile as the stones move apart.
  rime(r:number,angle:number,span:number,depth:number,m:Finish){
    const W=18,H=38
    const base=this.positions.length/3
    for(let i=0;i<=W;i++){
      const u=i/W,a=angle+u*span,ca=cos(a),sa=sin(a)
      for(let j=0;j<=H;j++){
        const v=j/H
        const ridge=.55+.19*sin(48*a+9*v)+.13*cos(83*a-14*v)+.067*sin(110*a+68*v)+.06*cos(445*a-108*v)
        const edge=Math.pow(sin(PI*v)*sin(PI*u),.22)
        const height=r-.028+depth*edge*ridge
        const z=-.99+1.93*v+.061*sin(61*a+v*1.1)
        this.vertex(ca*height,sa*height,z,ca,sa,0,m,height)
        if(i>0&&j>0){
          const k=base+i*(H+1)+j
          this.indices.push(k-H-2,k-1,k,k-H-2,k,k-H-1)
        }
      }
    }
    return this
  }

  bolt(x:number,y:number,z:number,r=.055, dark=false) {
    this.ring(.68*r,1.34*r,z,.024,rhodium,.006,x,y,0,TAU,20)
    this.ring(0,1.1*r,z+.01,.016,carbon,.003,x,y,0,TAU,20)
    this.ring(0,r,z+.025,.032,dark?carbon:silver,.009,x,y,0,TAU,20)
    this.box(x,y,z+.041,1.84*r,r*.23,.004,dark?silver:ink,8*x+7*y,0)
  }

  finish(material:Material) {
    if(this.indices.length) {
      const geo=new BufferGeometry()
      geo.setAttribute('position',new Float32BufferAttribute(this.positions,3))
      geo.setAttribute('normal',new Float32BufferAttribute(this.normals,3))
      geo.setAttribute('paint',new BufferAttribute(new Uint8Array(this.paint),4,true))
      geo.setAttribute('surface',new Float32BufferAttribute(this.surface,4))
      geo.setIndex(this.indices)
      geo.computeBoundingSphere()
      this.add(new Mesh(geo,material))
      this.indices=[];this.positions=[];this.normals=[];this.surface=[];this.paint=[]
    }
    return this
  }
}
