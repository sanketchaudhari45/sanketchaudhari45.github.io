import {
  AmbientLight, BackSide, BoxGeometry, CircleGeometry, Color, DirectionalLight, Euler, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NoToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, ShaderMaterial, SphereGeometry,
  SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, Box3, type Texture,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

import { CLOUDS_OPEN, CLOUDS_SHUT, ease, type Hero } from './hero-shared'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const outBack = (t: number) => { const c = 1.5, u = clamp(t) - 1; return 1 + (c + 1) * u ** 3 + c * u ** 2 }
const RAD = Math.PI / 180
/** Positions and turns are written as they are in Blender (z up). */
const pos = (x: number, y: number, z: number) => new Vector3(x, z, -y)
const turn = (rx: number, ry: number, rz: number) => new Euler(rx * RAD, rz * RAD, -ry * RAD, 'YZX')

type Float = { o: Object3D; home: Vector3; rot: Euler; phase: number; far?: boolean }

export async function createHero(canvas: HTMLCanvasElement, calm: boolean): Promise<Hero> {
  const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = NoToneMapping // keeps the letter colours as strong as they are in Blender
  renderer.shadowMap.enabled = !small
  renderer.shadowMap.type = PCFShadowMap
  let ratio = Math.min(devicePixelRatio, small ? 1.6 : 2)

  const scene = new Scene(), camera = new PerspectiveCamera(29.8, 1, 0.1, 300)

  // A small painted sky gives the glossy letters something to reflect.
  const env = new Scene()
  env.add(new Mesh(new SphereGeometry(50, 32, 16), new ShaderMaterial({
    side: BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(1.,.93,.84),vec3(.42,.72,1.),smoothstep(.35,.8,h));gl_FragColor=vec4(c*.95,1.);}',
  })))
  const lamp = new Mesh(new BoxGeometry(30, 12, 1), new MeshBasicMaterial({ color: new Color(5, 4.8, 4.4) }))
  lamp.position.set(-12, 30, 30); lamp.lookAt(0, 0, 0); env.add(lamp)
  const pm = new PMREMGenerator(renderer)
  scene.environment = pm.fromScene(env, 0.03).texture
  scene.environmentIntensity = 0.58
  scene.add(new AmbientLight('#cfe4ff', 0.3))
  const sun = new DirectionalLight('#fff1d6', 2.15)
  sun.position.set(-13, 24, 24)
  sun.castShadow = !small
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -14, near: 1, far: 80 })
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.09; sun.shadow.radius = 5
  scene.add(sun)

  const textures = new TextureLoader()
  const tex = async (name: string) => { const t = await textures.loadAsync(`/art/${name}.webp`); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t }
  const [gltf, portrait, screen, lantern, leaf, ticket] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/art/hero.glb'),
    tex('me-plain'), tex('phone'), tex('t0'), tex('t2'), tex('t3'),
  ])

  const part = (name: string, shadow = true) => {
    const g = new Group(), src = gltf.scene.getObjectByName(name)
    if (!src) throw new Error(`Missing model: ${name}`)
    const o = src.clone()
    o.traverse((m) => { if (m instanceof Mesh) { m.castShadow = shadow; m.receiveShadow = shadow } })
    g.add(o)
    return g
  }
  gltf.scene.traverse((m) => {
    if (m instanceof Mesh && m.name.startsWith('cloud')) m.material = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, emissive: '#b9d8f5', emissiveIntensity: 0.34 })
  })
  const flat = (t: Texture, w: number, h: number, disc = false) => new Mesh(disc ? new CircleGeometry(w / 2, 64) : new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }))

  // ---- name
  const tilt = [[-5, 0.1], [3, -0.25], [-3, 0.2], [4, -0.1], [-4, 0.15], [5, -0.1]]
  const letters = [...'SANKET'].map((_, i) => {
    const g = part(`L${i}`), b = new Box3().setFromObject(g), w = b.max.x - b.min.x
    g.children[0].position.x -= (b.max.x + b.min.x) / 2
    if (i === 1) { // the small hole of the A only shows its own bright walls, so put shade inside it
      const h = b.max.y - b.min.y, shade = new Mesh(new PlaneGeometry(w * 0.16, h * 0.24), new MeshBasicMaterial({ color: '#8c2414' }))
      shade.position.set((0.46 - 0.5) * w, b.min.y + h * 0.6, 0.8); g.add(shade)
    }
    scene.add(g)
    return { g, w, home: new Vector3(), hop: 0, spin: 0 }
  })

  // ---- train and track
  const train = part('train'), rod = part('rod')
  train.add(rod); scene.add(train)
  const line = new Group()
  for (let i = -9; i < 9; i++) { const t = part('track'); t.position.x = i * 6; line.add(t) }
  line.position.copy(pos(0, -4.2, 0.15)); scene.add(line)
  const puffs = Array.from({ length: 9 }, (_, i) => { const g = part(`cloud${i % 3}`, false); g.visible = false; scene.add(g); return { g, life: 1, x: 0, y: 0 } })

  // ---- things floating around the name
  const floats: Float[] = []
  const float = (o: Object3D, at: [number, number, number], r: [number, number, number], s = 1, far = false) => {
    o.scale.setScalar(s); scene.add(o); o.traverse((m) => { m.castShadow = false })
    floats.push({ o, home: pos(...at), rot: turn(...r), phase: floats.length * 1.7, far }); return o
  }
  const phone = part('phone'), face = flat(screen, 2.08, 4.48); face.position.z = 0.145; phone.add(face)
  const medal = part('medal'), back = new Mesh(new CircleGeometry(1.93, 64), new MeshBasicMaterial({ color: '#ff8a3d', toneMapped: false })), photo = flat(portrait, 3.86, 3.86 * 1.3)
  back.position.z = 0.27; photo.position.set(0, 3.86 * 0.15, 0.3); medal.add(back, photo) // the head pops out over the rim
  float(phone, [-10.6, -4.6, 9.0], [8, -16, 24], 0.8)
  float(medal, [9.9, -5.2, 8.35], [0, 0, -7], 0.86)
  float(part('boxA'), [-6.6, -5.2, 10.5], [12, 14, -24])
  float(part('boxB'), [-4.8, -4.4, 11.4], [-10, -18, 20])
  float(part('play'), [-10.7, -5, 1.7], [6, 10, 12], 0.85)
  float(part('bolt'), [-2.9, -5.2, 10.2], [0, 16, -12])
  float(flat(ticket, 1.6, 1.6), [-0.1, -5, 9.9], [0, -8, 0])
  float(flat(lantern, 1.7, 1.7), [9.6, -7, 2.4], [0, -10, 0])
  float(flat(leaf, 1.3, 1.3), [-11.2, -7, 5], [0, 12, 0])
  float(part('isleA'), [-15, 12, 7.5], [0, 0, 0], 1, true)
  float(part('isleB'), [16, 16, 4.5], [0, 0, 0], 1, true)
  float(part('isleC'), [4.5, 30, 14.6], [0, 0, 0], 1, true)

  const clouds = ([[-20, 14, 13, 2], [21, 20, 14, 2.4], [-11, 30, -1, 3.2], [12, 30, -2, 3.4], [-26, 24, 0, 3], [27, 24, 0, 3], [0, 30, -5, 4]] as const).map(([x, y, z, s], i) => {
    const g = part(`cloud${i % 3}`, false); g.scale.setScalar(s); scene.add(g); return { g, home: pos(x, y, z), i }
  })
  // The bank that shuts over the hero and opens on Maplewick.
  const bank = Array.from({ length: small ? 12 : 16 }, (_, i) => {
    const g = part(`cloud${i % 3}`, false), n = small ? 12 : 16
    g.scale.setScalar(1.5 + (i % 4) * 0.28); scene.add(g)
    return { g, x: ((i * 7) % n) / (n - 1) * 2 - 1, y: (i % 4) / 3, d: 9 + (i % 3) * 1.3, i }
  })

  // ---- layout for the current screen shape
  let tall = false, dist = 31, aimY = 5.6, W = 1, H = 1
  const layout = () => {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false)
    camera.aspect = W / H; camera.updateProjectionMatrix()
    tall = camera.aspect < 0.95
    const half = Math.tan((camera.fov / 2) * RAD) * camera.aspect
    dist = tall ? Math.max(7.6 / half, 16 / Math.tan((camera.fov / 2) * RAD), 31) : Math.max(13.1 / half, 32.2)
    aimY = tall ? 6.2 : 5.05
    const rows = tall ? [[0, 1, 2], [3, 4, 5]] : [[0, 1, 2, 3, 4, 5]]
    rows.forEach((row, k) => {
      const gap = 0.08, total = row.reduce((a, i) => a + letters[i].w, 0) + gap * (row.length - 1)
      let x = -total / 2
      for (const i of row) { letters[i].home = pos(x + letters[i].w / 2, 0, (tall ? (k ? 2.6 : 9.1) : 2.7) + tilt[i][1]); x += letters[i].w + gap }
    })
    dirty = true
  }

  let s = 0, view = 0, mx = 0, my = 0, px = 0, py = 0, dirty = true, frame = 0, last = performance.now(), born = last, toot = 0, puffClock = 0, slow = 0, dead = false
  const target = new Vector3()

  const draw = (now: number) => {
    if (dead) return
    frame = requestAnimationFrame(draw)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    const before = view
    view = calm ? s : view + (s - view) * (1 - Math.exp(-dt * 7))
    const shown = view < CLOUDS_OPEN + 0.05
    canvas.style.visibility = shown ? 'visible' : 'hidden'
    if (!shown || document.hidden) return
    if (calm && !dirty && Math.abs(before - view) < 1e-4) return
    dirty = false
    px += (mx - px) * (1 - Math.exp(-dt * 4)); py += (my - py) * (1 - Math.exp(-dt * 4))
    const t = calm ? 0 : now / 1000, since = calm ? 9 : (now - born) / 1000
    const go = ease(0.12, 1.7, view), away = view > CLOUDS_SHUT

    camera.position.set(px * 1.5, 4.6 + py * 0.8 + go * 1.4, dist - go * 9)
    camera.lookAt(target.set(px * 0.3, aimY + go * 0.8, 0))

    letters.forEach((l, i) => {
      const drop = outBack((since - 0.15 - i * 0.09) / 0.8), f = ease(0.3 + ((i * 5) % 6) * 0.07, 1.55 + ((i * 5) % 6) * 0.05, view)
      l.hop = Math.max(0, l.hop - dt * 1.5); l.spin = Math.max(0, l.spin - dt * 1.1)
      const side = l.home.x === 0 ? 0.4 : l.home.x
      l.g.position.set(l.home.x + side * f * 0.75, l.home.y + (1 - drop) * 16 + Math.sin(l.hop * Math.PI) * 2.2 + f * (i % 2 ? 6 : -3), l.home.z + f * (dist + 2))
      l.g.rotation.set(f * (i % 2 ? -1.1 : 0.9) + py * 0.04, f * side * 0.07 + px * 0.09 + ease(0, 1, l.spin) * Math.PI * 2, tilt[i][0] * -RAD + f * (i % 2 ? 0.7 : -0.6))
      l.g.visible = !away && l.g.position.z < camera.position.z - 0.5
    })

    const roll = calm ? 0 : (1 - (1 - clamp(since / 2.6)) ** 3) * 34 - 34
    const tx = -0.6 + roll + ease(0.05, 1.5, view) * 38, ty = 0.28 + (calm ? 0 : Math.sin(t * 13) * 0.012)
    train.position.set(tx, ty, 4.2)
    train.scale.setScalar(tall ? 0.94 : 1)
    const wheel = tx * 2.9
    rod.position.set(Math.cos(wheel) * 0.09, Math.sin(wheel) * 0.09, 0)
    train.visible = line.visible = !away

    // steam: more when the train is moving or whistling
    toot = Math.max(0, toot - dt)
    puffClock += dt * (toot > 0 ? 9 : 2.6)
    if (!calm && puffClock > 1 && train.visible) {
      puffClock = 0
      const p = puffs.reduce((a, b) => (b.life > a.life ? b : a)); p.life = 0; p.x = tx + 4.46; p.y = ty + 2.35
    }
    puffs.forEach((p, i) => {
      p.life += dt * 0.42
      p.g.visible = p.life < 1 && !away
      if (p.g.visible) { p.g.position.set(p.x - p.life * 3.2, p.y + p.life * 1.5, 4.4 + (i % 3) * 0.1); p.g.scale.setScalar(0.06 + Math.sin(Math.min(1, p.life * 1.15) * Math.PI) * 0.3) }
    })

    floats.forEach(({ o, home, rot, phase, far }, i) => {
      const pop = far ? 1 : outBack((since - 0.7 - i * 0.07) / 0.6), k = tall && !far ? (o === medal ? 0.47 : 0.56) : 1, spread = far ? go * 0.25 : go * (0.7 + (i % 3) * 0.35)
      const lift = tall && !far ? (home.y > 6 ? 6.7 : -0.4) : 0
      o.position.set(home.x * k * (1 + spread) + px * (far ? -0.5 : 0.35), home.y * (tall && !far && home.y > 6 ? 1.02 : 1) + lift + Math.sin(t * 0.9 + phase) * 0.16 + (far ? 0 : go * (home.y > 6 ? 5 : -4)), home.z + (far ? 0 : go * 9))
      o.rotation.set(rot.x + Math.sin(t * 0.7 + phase) * 0.07 - py * 0.12, rot.y + Math.sin(t * 0.5 + phase) * 0.12 + px * 0.2, rot.z + go * (i % 2 ? 0.8 : -0.8) * (far ? 0 : 1), 'YZX')
      o.visible = !away && pop > 0.01
      if (!far) { const b = (o.userData.s ??= o.scale.x) as number; o.scale.setScalar(b * Math.max(0.001, pop) * (tall ? (o === medal ? 1.12 : 0.86) : 1)) }
    })
    clouds.forEach(({ g, home, i }) => { g.visible = !away; g.position.set(home.x + Math.sin(t * 0.08 + i) * 1.2 - px * 0.7, home.y, home.z) })

    // cloud bank, placed in camera space so it always fills the screen
    const shut = ease(1.05, 1.75, view), open = ease(CLOUDS_SHUT + 0.05, CLOUDS_OPEN, view), vh = Math.tan((camera.fov / 2) * RAD)
    bank.forEach(({ g, x, y, d, i }) => {
      g.visible = shut > 0.001 && open < 1
      if (!g.visible) return
      const h = vh * d, w = h * camera.aspect, wide = Math.max(1, camera.aspect * 0.62)
      g.position.set(x * w * (1.05 + open * 1.7), -h * 2.4 + shut * h * (1.5 + y * 1.75) - open * h * 1.2 + Math.sin(t * 0.5 + i) * 0.05, -d)
      g.scale.setScalar((1.05 + (i % 4) * 0.2) * (small && tall ? 0.8 : wide))
      camera.updateMatrixWorld(); g.position.applyMatrix4(camera.matrixWorld); g.quaternion.copy(camera.quaternion)
    })
    renderer.render(scene, camera)

    // Tell the page where the portrait is, so its speech bubble can follow.
    if (view < 1.2) {
      medal.getWorldPosition(target); const reach = target.x - 2.35 * medal.scale.x; const y = target.y; target.set(reach, y, target.z).project(camera)
      const st = canvas.parentElement!.style; st.setProperty('--mx', (((target.x + 1) / 2) * W).toFixed(1)); st.setProperty('--my', (((1 - target.y) / 2) * H).toFixed(1))
    }

    // Drop the resolution if this device cannot keep up.
    if (since > 4 && !document.hidden) { slow = slow * 0.95 + dt * 0.05; if (slow > 0.026 && ratio > 1) { ratio = Math.max(1, ratio * 0.75); slow = 0.016; layout() } }
  }

  const ray = new Raycaster(), ndc = new Vector2()
  const find = (x: number, y: number) => {
    if (view > 1.2) return null
    ray.setFromCamera(ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2), camera)
    if (ray.intersectObject(train, true).length) return { kind: 'train' as const, i: -1 }
    const i = letters.findIndex((l) => ray.intersectObject(l.g, true).length)
    return i < 0 ? null : { kind: 'letter' as const, i }
  }

  layout()
  addEventListener('resize', layout)
  renderer.compile(scene, camera)
  born = last = performance.now()
  frame = requestAnimationFrame(draw)

  return {
    scroll(v) { s = v; dirty = true },
    pointer(x, y) { if (!calm) { mx = x; my = y } },
    hit: (x, y) => find(x, y)?.kind ?? null,
    tap(x, y) {
      const f = find(x, y)
      if (f?.kind === 'train') toot = 1.2
      if (f?.kind === 'letter' && !calm) { letters[f.i].hop = 1; letters[f.i].spin = 1 }
      return f?.kind ?? null
    },
    dispose() { dead = true; cancelAnimationFrame(frame); removeEventListener('resize', layout); pm.dispose(); renderer.dispose() },
  }
}
