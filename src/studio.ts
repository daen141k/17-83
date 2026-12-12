import { passField, blizzard, randomField } from './field'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import {
  WebGLRenderer,
  WebGLRenderTarget,
  Mesh,
  Group,
  Scene,
  OrthographicCamera,
  PerspectiveCamera,
  Vector3,
  Vector2,
  CanvasTexture,
  ShaderMaterial,
  MeshDepthMaterial,
  Matrix4,
  DepthTexture,
  PlaneGeometry,
  MathUtils,
  Color,
} from 'three'
import { movement } from './movement'
import vertexShader from './metal.vert?raw'
import fragmentShader from './metal.frag?raw'
import composite from './finish.frag?raw'

function engrave() {
  const c = document.createElement('canvas')
  const s = (c.width = c.height = 2048)
  const g = c.getContext('2d')!
  g.fillStyle = 'white'
  g.fillRect(0, 0, s, s)
  g.fillStyle = '#242624'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '600 55px Arial'
  g.translate(s / 2, s / 2)
  for (let i = 0; i < 332; i++) {
    const major = i % 40 === 0 && i !== 320
    const w = major ? 8 : i % 4 === 0 ? 5 : 3
    g.fillStyle = i === 0 ? '#ee2f0e' : '#101214'
    g.fillRect(-w / 2, -994, w, major ? 17 : i % 4 === 0 ? 14 : 9)
    if (major) g.fillText(i === 0 ? '83' : String(i / 4), 0, -948)
    g.rotate((Math.PI * 2) / 332)
  }
  g.fillStyle = '#444440'
  g.font = '500 108px "IBM Plex Mono",monospace'
  g.fillText('17:83', 0, 0)
  const map = new CanvasTexture(c)
  map.anisotropy = 4
  return map
}
const mix = MathUtils.lerp
export function studio(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: false, powerPreference: 'high-performance' })
  renderer.autoClear = false
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.35, 112)
  const light = new OrthographicCamera(-4, 4, 4, -4, 0.2, 21)
  const source = new Vector3(5.7, 4.8, 1.52).normalize()
  light.position.copy(source).multiplyScalar(10)
  light.lookAt(0, 0, 0)
  light.updateMatrixWorld()
  const shadowSize = 2048
  const shadow = new WebGLRenderTarget(shadowSize, shadowSize, {
    depthTexture: new DepthTexture(shadowSize, shadowSize),
  })
  const depthPass = new MeshDepthMaterial()
  const uniforms = {
    lightMatrix: { value: new Matrix4().multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse) },
    shadows: { value: shadow.depthTexture },
    imprint: { value: engrave() },
    source: { value: source },
    pulse: { value: 0 },
    glint: { value: new Vector3() },
    time: { value: 0 },
    wind: { value: 0 },
    opening: { value: 0 },
    screenHeight: { value: 1 },
    randomField: { value: randomField },
  }
  const metal = new ShaderMaterial({ vertexShader, fragmentShader, uniforms })
  const glass = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    defines: { LENS: 1 },
  })
  const mechanism = new Group()
  scene.add(mechanism)
  const anchors: Group[] = []
  const pose = movement(mechanism, metal, glass, anchors)

  const { field, posts, sizePosts, gusts } = passField(uniforms, metal)
  const flakes = blizzard(uniforms)
  scene.add(field, flakes)
  const target = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1), samples: 4 })
  const grade = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  const pass = new Scene()
  const screen = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const viewAngle = 2 * Math.tan((camera.fov * Math.PI) / 360)
  const params = {
    ...uniforms,
    travel: { value: new Vector3() },
    lens: { value: 0 },
    zMap: { value: target.depthTexture },
    picture: { value: target.texture },
    frustum: { value: new Vector3(camera.near, camera.far, viewAngle) },
    size: { value: new Vector2() },
    pointer: { value: new Vector2() },
    focus: { value: new Vector3() },
  }
  const quad = new PlaneGeometry(2, 2)
  pass.add(
    new Mesh(
      quad,
      new ShaderMaterial({
        uniforms: params,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: composite,
      }),
    ),
  )
  const output = new Scene()
  const fxaa = new ShaderMaterial({
    ...FXAAShader,
    fragmentShader: FXAAShader.fragmentShader.replace('texture( tex2D, uv )', 'textureLod( tex2D, uv, 0. )'),
    depthTest: false,
    depthWrite: false,
  })
  fxaa.uniforms.tDiffuse.value = grade.texture
  output.add(new Mesh(quad, fxaa))
  let w = 1,
    h = 1,
    ratio = 1,
    level = 1
  const focus = new Vector3()
  const clear = new Color(0)
  function resize(quality = level) {
    w = innerWidth
    h = innerHeight
    ratio = w / h
    level = quality
    sizePosts(ratio)
    const scale = Math.min(
      2.15,
      Math.max(1.46, devicePixelRatio) * quality,
      Math.sqrt(3340000 / (w * h)) * Math.sqrt(quality),
    )
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    renderer.setSize(width, height, false)
    target.setSize(width, height)
    grade.setSize(width, height)
    params.size.value.set(width, height)
    fxaa.uniforms.resolution.value.set(1 / width, 1 / height)
    uniforms.screenHeight.value = height
  }
  anchors.push(...posts)
  const targets = anchors.map(() => new Vector3())
  const frame = { targets, cx: 0, cy: 0, radius: 0 }
  function draw(
    t: number,
    clock: number,
    p: number,
    energy: number,
    x: number,
    y: number,
    hover: number,
    hold: number,
    intro: number,
  ) {
    const mobile = ratio < 1.09
    const zoom = MathUtils.smoothstep(p, 0.36, 1)
    const wide = Math.sin(Math.PI * p) ** 2
    const height =
      mix(Math.max(10.56, 7.82 / ratio), mobile ? Math.max(5.41, 3.74 / ratio) : 3.45, zoom) + wide * 0.71
    const cx = mix(mobile ? 0.5 : 0.641, mobile ? 0.5 : 0.695, zoom) - x * 0.009 - wide * 0.061
    const cy = mix(mobile ? 0.612 : 0.508, mobile ? 0.591 : 0.502, zoom) + y * 0.009
    const distance = (height / viewAngle) * (1 + intro * 0.36 + hold * 0.047)
    const orbit = x * 0.138 + Math.sin(t * 0.14) * 0.017 + 0.36 * wide - 0.31 * intro
    const elevation = 0.106 + 0.041 * y + 0.176 * wide + 0.135 * intro
    camera.position
      .set(Math.sin(orbit) * Math.cos(elevation), Math.sin(elevation), Math.cos(orbit) * Math.cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h)
    mechanism.rotation.set(
      -0.26 - 0.52 * wide - 0.17 * zoom,
      -0.56 + 0.37 * zoom - 0.26 * wide,
      0.21 - 0.82 * p,
      'ZYX',
    )
    focus.set(-0.76, -0.73, 0.43).applyQuaternion(mechanism.quaternion).multiplyScalar(-zoom)
    mechanism.position.copy(focus)
    mechanism.position.y += wide * 0.55 + hold * 0.22
    const aim = Math.atan2(y + cy * 2 - 1, (x + 1 - cx * 2) * ratio) - mechanism.rotation.z
    pose(clock, p, energy, hover, mobile, aim, hold)
    field.position.y = -MathUtils.smoothstep(p, 0.046, 0.68) * 6.41
    uniforms.pulse.value = energy
    uniforms.time.value = t
    uniforms.wind.value = hold + 0.24 * hover
    uniforms.opening.value = zoom
    uniforms.glint.value.set((x * 0.5 + 0.5 - cx) * ratio * height, (y * 0.5 + cy - 0.5) * height, hover)
    params.focus.value.set(cx, 1 - cy, distance - 0.23 * zoom)
    params.pointer.value.set(x, y)
    params.travel.value.set(t, p, hold)
    params.lens.value = intro * 0.86 + 0.58 * Math.sin(Math.PI * p * 2) ** 4
    field.visible = flakes.visible = false
    scene.overrideMaterial = depthPass
    renderer.setRenderTarget(shadow)
    renderer.clear()
    renderer.render(scene, light)
    scene.overrideMaterial = null
    field.visible = flakes.visible = true
    renderer.setRenderTarget(target)
    renderer.setClearColor(clear, 0)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(grade)
    renderer.render(pass, screen)
    renderer.setRenderTarget(null)
    renderer.render(output, screen)
    frame.cx = cx * w
    frame.cy = cy * h
    frame.radius = (3 * h) / (distance * viewAngle)
    anchors.forEach((node, i) => {
      const point = targets[i].setFromMatrixPosition(node.matrixWorld).project(camera)
      point.x = ((point.x + 1) * w) / 2
      point.y = ((1 - point.y) * h) / 2
    })
    return frame
  }
  return { draw, resize, gusts }
}
