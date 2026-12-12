import {
  DataTexture,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  PlaneGeometry,
  ShaderMaterial,
  Mesh,
  Group,
  DoubleSide,
  MathUtils,
  Float32BufferAttribute,
  Points,
  BufferGeometry,
} from 'three'
import ground from './ground.frag?raw'
import { Part, carbon, satin, vermilion, ivory } from './geometry'

let seed = 1783
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const data = Uint8Array.from({ length: 256 * 256 * 4 }, () => rnd() * 256)
export const randomField = new DataTexture(data, 256, 256)
randomField.wrapS = randomField.wrapT = RepeatWrapping
randomField.magFilter = LinearFilter
randomField.minFilter = LinearMipmapLinearFilter
randomField.generateMipmaps = true
randomField.needsUpdate = true
const { lerp, smoothstep } = MathUtils
const sample = (i: number, j: number) => data[4 * ((i & 255) + 256 * (j & 255))] / 255
function noise(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smoothstep(x - i, 0, 1),
    v = smoothstep(z - j, 0, 1)
  return lerp(lerp(sample(i, j), sample(i + 1, j), u), lerp(sample(i, j + 1), sample(i + 1, j + 1), u), v)
}
function hill(x: number, z: number, sx: number, sz: number) {
  return Math.exp(-((x * x) / sx / sx + (z * z) / sz / sz))
}
function elevation(x: number, z: number) {
  const distance = Math.max(0, -z)
  let a = 0.58,
    ridge = 0,
    snow = 0
  let u = ((x - 0.39 * z) * 0.28) / (1 + 0.075 * distance),
    v = (z * 0.31) / (1 + 0.031 * distance)
  u += 0.63 * noise(u, v)
  for (let i = 0; i < 7; i++) {
    const n = noise(u + 11, v + 1) - 0.5
    ridge += (0.26 - Math.abs(n)) * a
    snow += a * n
    a *= 0.51
    const t = u
    u = 1.94 * t + 0.66 * v
    v = 1.94 * v - 0.66 * t
  }
  const crag = smoothstep(distance, 5, 21)
  const bed = -1.52 - 0.034 * z + 0.12 * Math.sin(x * 1.35 + z * 0.48) + snow * 0.73
  const drifts =
    0.83 * hill(x + 4.5, z - 5, 2.4, 1.8) +
    0.94 * hill(x - 4.1, z - 6, 2.4, 2.3) +
    0.48 * hill(x - 0.8, z - 2.27, 1.43, 1.04) +
    0.24 * hill(x + 2, z - 1.6, 1.3, 1)
  const peaks =
    7 * hill(x + 17, z + 23, 9, 7) +
    5 * hill(x + 4, z + 43, 17, 8) +
    8.7 * hill(x - 14, z + 18, 7, 9) +
    7 * hill(x - 23, z + 38, 12, 8)
  const back = distance * 0.024 + peaks * 0.74 + ridge * (2 + 0.31 * distance) + snow * 2
  return (
    bed +
    drifts +
    crag * back +
    ridge * 0.32 +
    2.1 * hill(x - 7, z + 5, 4, 3) +
    1.62 * hill(x + 10, z + 6, 3, 5)
  )
}

export function passField(uniforms: ShaderMaterial['uniforms'], metal: ShaderMaterial) {
  const field = new Group()
  const geo = new PlaneGeometry(1, 1, 440, 316)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const f = pos.getY(i) + 0.5
    const z = 15 - 25 * f - 58 * f ** 4 + 27 * Math.max(0, 1 - f * 6) ** 3
    const x = pos.getX(i) * (22 + Math.max(0, -z) * 2.1 + 88 * (2 * pos.getX(i)) ** 8)
    pos.setXYZ(i, x, elevation(x, z), z)
  }
  geo.computeVertexNormals()
  const exposure = new Float32Array(pos.count)
  for (let row = 0; row < 317; row++) {
    let crest = -40,
      previous = 0
    for (let x = 440; x >= 0; x--) {
      const i = row * 441 + x
      const u = pos.getX(i),
        y = pos.getY(i)
      crest = x === 440 ? y : Math.max(crest - (previous - u) * 0.342, y)
      exposure[i] = 1 - smoothstep(crest - y, 0, 0.28)
      previous = u
    }
  }
  geo.setAttribute('exposure', new Float32BufferAttribute(exposure, 1))
  field.add(
    new Mesh(
      geo,
      new ShaderMaterial({
        uniforms,
        fragmentShader: ground,
        vertexShader: `varying vec3 p,n;
    attribute float exposure;varying float lightLevel;
    void main(){lightLevel=exposure;p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      }),
    ),
  )

  // Narrow wind pennants mark the traverse up to the pass.
  const posts: Group[] = []
  const gusts: { value: number }[] = []
  for (const [x, z, height, tilt] of [
    [-5.02, 6.1, 1.04, 0.09],
    [-3.84, 3.8, 0.72, -0.07],
    [-3.71, 1, 0.62, 0.115],
    [3.46, 0.45, 0.99, -0.12],
    [4.64, -3.3, 0.73, 0.11],
  ]) {
    const mount = new Group()
    field.add(mount)
    mount.position.set(x, elevation(x, z) - 0.13, z)
    mount.rotation.z = tilt
    const post = new Part(mount)
    post.rotation.x = -Math.PI * 0.5
    post.ring(0, 0.014, height * 0.5, height, carbon, 0.002)
    for (let i = 0; i < 4; i++)
      post.ring(0, 0.016, height - 0.12 - i * 0.105, 0.053, i % 2 ? ivory : vermilion, 0.002)
    post.ring(0, 0.023, height, 0.037, satin, 0.004)
    post.ring(0, 0.024, height - 0.089, 0.025, carbon, 0.002)
    post.finish(metal)
    const gust = { value: 0 }
    gusts.push(gust)
    const flag = new Mesh(
      new PlaneGeometry(1, 1, 35, 5),
      new ShaderMaterial({
        side: DoubleSide,
        uniforms: { ...uniforms, gust, base: { value: height }, seed: { value: x } },
        vertexShader: `uniform float time,base,seed,gust;varying vec2 tex;varying float shade;
      void main(){
       tex=uv;float t=time*4.+seed;
       float w=uv.x, f=w*9.-t+sin(5.*w-t*.44);
       vec3 p=vec3(w*base*.49,base-.052+(.5-uv.y)*.083+w*(sin(f)*.047-.065+.045*sin(t*.71)),w*(.094*cos(f)+.043*sin(f*2.35)));
       p.x+=gust*w*.21;
       p.y+=gust*w*(.15+.081*sin(f*1.6));
       p.z+=gust*w*.13*cos(f*1.6);
       shade=.8+.24*sin(f)+.12*sin(2.35*f);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
        fragmentShader: `varying vec2 tex;varying float shade;void main(){
        if(tex.x>.87+.26*abs(tex.y-.5)+.011*sin(tex.y*93.))discard;
        gl_FragColor=vec4(vec3(.99,.215,.062)*shade+.032,1.);
      }`,
      }),
    )
    mount.add(flag)
    const pin = new Group()
    pin.position.y = height
    mount.add(pin)
    posts.push(pin)
  }
  function sizePosts(ratio: number) {
    posts[1].parent!.visible = posts[2].parent!.visible = ratio >= 0.8
    const x = ratio < 0.8 ? -2.63 : -5.02,
      z = ratio < 0.8 ? 4.08 : 6.1
    posts[0].parent!.position.set(x, elevation(x, z) - 0.13, z)
  }
  return { field, posts, sizePosts, gusts }
}

export function blizzard(uniforms: ShaderMaterial['uniforms']) {
  const cloud = new BufferGeometry()
  const p = []
  for (let i = 0; i < 20200; i++) p.push(rnd(), rnd(), rnd())
  cloud.setAttribute('position', new Float32BufferAttribute(p, 3))
  const fog = new Points(
    cloud,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
    uniform float time,opening,wind,screenHeight;
    uniform vec3 glint;
    varying float alpha,blur,streak;
    void main(){
      float seed=position.z*544.;
      float t=time*(.64+.57*fract(seed));
      vec3 p=vec3(fract(position.x+.055*t+.023*sin(seed+t*.54))-.5,fract(position.y-.043*t+.012*sin(t*1.3+seed))-.5,fract(position.z+.011*time));
      p=p*vec3(32.,17.,31.)-vec3(0,0,10.);
      p.z+=cameraPosition.z-5.+opening*1.83;
      vec2 d=p.xy-glint.xy;
      p.xy+=d*exp(-dot(d,d)*.51)*glint.z*.51;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      float z=-mv.z;
      float r=fract(seed*72.63);
      blur=1.-smoothstep(1.,8.,z);
      alpha=(.61+.45*r)*smoothstep(.72,3.8,z)*(1.-smoothstep(14.,25.,z))*(1.-blur*.43);
      streak=.83-wind*.59;
      gl_PointSize=clamp(screenHeight*(.018+.056*r*r+blur*.061)/max(z,.5),1.2,screenHeight*.038);
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `varying float alpha,blur,streak;
    void main(){
     vec2 q=mat2(.91,-.41,.41,.91)*(gl_PointCoord-.5);
     q.y*=1.+streak*(1.-blur);
     float shape=1.-smoothstep(.04,.5,length(q));
     gl_FragColor=vec4(.985,.993,1.,shape*alpha);
    }`,
    }),
  )
  fog.frustumCulled = false
  fog.renderOrder = 10
  return fog
}
