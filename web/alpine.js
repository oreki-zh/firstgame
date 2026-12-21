// An orthographic stage keeps pixel art crisp. The terrain, scenery, shadow
// casters and camera share one world space. HUD hit areas track projected feet.
const Alpine = (() => {
  const T = Alpine3D
  const lerp = T.MathUtils.lerp
  const paper = '#fcf4e4'
  const atlas = document.getElementById('traveler-atlas')
  const beast = document.getElementById('beast-atlas')
  const ready = Promise.all([atlas.decode(), beast.decode()])
  function tile(id) {
    const img = id === 3 ? beast : atlas
    const tex = new T.Texture(img)
    tex.magFilter = T.NearestFilter
    tex.colorSpace = T.SRGBColorSpace
    if (id !== 3) {
      const [x, y, w, h] = frames[id]
      tex.offset.set(x / 1774, 1 - (y + h) / 887)
      tex.repeat.set(w / 1774, h / 887)
    }
    tex.needsUpdate = true
    return tex
  }
  function make(host, combat) {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
    })
    if (!context) return null
    const renderer = new T.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
    })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.setClearColor(0, 0)
    canvas.className = 'landscape'
    host.prepend(canvas)
    let released = false,
      initialized = false
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-12, 12, 6, -6, 0.1, 110)
    const hemi = new T.HemisphereLight(0xcedfff, 0xbab4a6, 1.88)
    const sun = new T.DirectionalLight(combat ? 0xffe6c6 : 0xfff5e5, 2.28)
    sun.position.set(-10, 12, -8)
    sun.castShadow = true
    sun.shadow.mapSize.set(1536, 1536)
    Object.assign(sun.shadow.camera, {
      left: -18,
      right: 18,
      top: 18,
      bottom: -18,
      near: 0.1,
      far: 60,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.00025
    sun.shadow.normalBias = 0.024
    scene.add(sun, hemi)
    const terrain = new T.Group()
    scene.add(terrain)
    const geometry = {
      cube: new T.BoxGeometry(),
      cone: new T.ConeGeometry(0.5, 1, 8, 1),
      rock: new T.DodecahedronGeometry(0.5, 0),
      disc: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    }
    const flat = new T.MeshLambertMaterial({ flatShading: true })
    const layers = {}
    const dummy = new T.Object3D()
    let seed
    function random() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    function part(
      type,
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      turn = 0,
      roll = 0,
      pitch = 0,
    ) {
      dummy.position.set(x, y, z)
      dummy.rotation.set(pitch, turn, roll, 'YXZ')
      dummy.scale.set(w, h, d)
      dummy.updateMatrix()
      ;(layers[type] ??= []).push([dummy.matrix.clone(), new T.Color(color)])
    }
    function bake() {
      for (const [kind, items] of Object.entries(layers)) {
        const mesh = new T.InstancedMesh(geometry[kind], flat, items.length)
        items.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, color)
        })
        mesh.receiveShadow = true
        mesh.castShadow = kind !== 'disc'
        terrain.add(mesh)
        items.length = 0
      }
    }
    const cube = (...args) => part('cube', ...args)
    const drift = (x, z, w, d, h = 0.07, color = '#e4e5e2') =>
      part('rock', color, x, 0, z, w, h * 2, d, random())
    function pine(x, z, h) {
      cube('#5b453a', x, h * 0.22, z, h * 0.085, h * 0.44, h * 0.086)
      const base = random()
      const needles =
        base < 0.4 ? '#385653' : base < 0.7 ? '#254946' : '#4c6660'
      for (let j = 0; j < 4; j++) {
        const w = h * (0.54 - 0.09 * j),
          b = h * (0.17 + j * 0.17),
          t = (0.45 - j * 0.035) * h
        const r = random() * 2
        part('cone', needles, x, b + t * 0.5, z, w, t, w, r)
        part(
          'cone',
          j === 3 ? paper : '#e2e5e1',
          x,
          b + t * 0.68,
          z,
          w * 0.86,
          t * 0.78,
          w * 0.86,
          r,
        )
      }
      drift(x, z, h * 0.47, h * 0.45, h * 0.05)
    }
    function stone(x, z, r) {
      part('rock', '#738180', x, r * 0.25, z, r * 1.25, r, r * 0.95, 1)
      part('rock', '#f0eee6', x, r * 0.5, z, r * 1.24, r * 0.66, r, 1)
    }
    function fence(x, z, n, s = 0.85) {
      for (let i = 0; i < n; i++) {
        cube('#735444', x + i * s, 0.31, z, 0.116, 0.64, 0.13)
        cube(paper, x + i * s, 0.66, z, 0.14, 0.075, 0.16)
        if (i) {
          cube('#825f46', x + (i - 0.5) * s, 0.41, z, s, 0.12, 0.09)
          cube(paper, x + (i - 0.5) * s, 0.49, z, s, 0.05, 0.1)
        }
      }
    }
    function cabin(cx, cz, size, angle) {
      function bit(color, x, y, z, w, h, d, roll = 0) {
        const u = x * Math.cos(angle) + z * Math.sin(angle),
          v = z * Math.cos(angle) - x * Math.sin(angle)
        cube(
          color,
          cx + u * size,
          y * size,
          cz + v * size,
          w * size,
          h * size,
          d * size,
          angle,
          roll,
        )
      }
      bit('#9d6241', 0, 0.5, 0, 1.55, 1, 1.55)
      bit('#68493d', 0, 0.98, 0, 1.15, 0.98, 1.55, Math.PI / 4)
      for (const sign of [-1, 1]) {
        bit('#904435', sign * 0.475, 1.26, 0, 1.4, 0.18, 1.98, -sign * 0.76)
        bit(paper, sign * 0.475, 1.375, 0, 1.4, 0.14, 1.98, -sign * 0.76)
        bit('#ffe199', sign * 0.5, 0.6, 0.78, 0.28, 0.28, 0.045)
        bit('#523d31', sign * 0.5, 0.6, 0.81, 0.035, 0.3, 0.04)
        bit('#fac47a', sign * 0.78, 0.54, 0, 0.03, 0.32, 0.42)
      }
      bit('#503e32', 0, 0.33, 0.8, 0.37, 0.66, 0.1)
      bit('#6b4840', 0.49, 1.66, -0.4, 0.22, 0.78, 0.25)
      bit(paper, 0.49, 2.08, -0.4, 0.24, 0.09, 0.28)
    }
    function gate(x, z) {
      for (const d of [-1, 1]) {
        for (let j = 0; j < 4; j++)
          cube(
            j % 2 ? '#798485' : '#8c9996',
            x + d * 0.61,
            j * 0.36 + 0.18,
            z,
            0.31,
            0.35,
            0.42,
          )
        cube('#a4aca2', x + d * 0.61, 1.36, z, 0.44, 0.24, 0.52)
        cube('#646c6d', x + d * 0.61, 0.12, z, 0.49, 0.24, 0.56)
      }
      cube('#626e70', x, 1.62, z, 1.93, 0.36, 0.54)
      cube(paper, x, 1.88, z, 2.05, 0.18, 0.59)
      cube('#edb257', x, 1.61, z + 0.285, 0.22, 0.22, 0.05, 0, 0.785)
    }
    function signal(x, z, h) {
      cube('#6e4730', x, h * 0.5, z, 0.068, h, 0.068)
      cube(
        '#bd5335',
        x + 0.29 * h,
        h * 0.83,
        z,
        h * 0.57,
        h * 0.25,
        0.04,
        0,
        0.05,
      )
      cube(
        '#fcdfaa',
        x + 0.25 * h,
        h * 0.83,
        z + 0.024,
        0.12 * h,
        0.12 * h,
        0.02,
        0,
        0.79,
      )
    }
    const w = 24
    let H = 12,
      tilt = 0.43,
      depth = 0,
      W = 0,
      Y = 0
    const X = (u) => (u - 0.5) * w,
      Z = (v) => (v - 0.5) * depth
    function decorate() {
      seed = 193
      const edge = combat ? 0.55 : 0.484
      const floor = Z(edge)
      cube('#f2f4f6', 0, -0.34, floor + depth / 2, 60, 0.68, depth)
      for (let i = 0; i < 40; i++) {
        const x = random() * 38 - 19
        drift(
          x,
          floor + 0.28,
          random() * 4 + 1,
          random() * 2 + 1,
          0.14 + random() * 0.26,
        )
      }
      for (let i = 0; i < 115; i++) {
        const x = random() * 25 - 12.5,
          z = Z(0.56 + random() * 0.54)
        const r = 0.035 + random() * 0.09
        part(
          'disc',
          random() > 0.46 ? '#d9dcd9' : '#fff6e9',
          x,
          0.008,
          z,
          r * 3,
          0.012,
          r,
        )
      }
      if (combat) {
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 15; i++) {
            const x = (6.4 + random() * 8.6) * sign
            pine(x, floor + random() * 1.6, 0.95 + random() * 2.9)
          }
          for (let i = 0; i < 10; i++) {
            const x = (9.8 + random() * 3.6) * sign
            stone(x, Z(0.61 + random() * 0.38), 0.4 + random())
          }
          for (let i = 0; i < 5; i++)
            pine(
              (10.8 + random() * 3.8) * sign,
              Z(0.65 + i * 0.09),
              2 + random() * 3,
            )
          for (let i = 0; i < 5; i++)
            drift(
              sign * (7 + random() * 5),
              Z(0.93 + random() * 0.13),
              2.4,
              1.2,
              0.2,
            )
        }
        fence(-8.5, Z(0.605), 5, 0.96)
        signal(-4.6, Z(0.601), 1.95)
        stone(-3.8, Z(0.598), 0.72)
        stone(-3.26, Z(0.61), 0.38)
        fence(4.9, Z(0.59), 4)
        for (let i = 0; i < 14; i++) {
          const x = (4.8 + random() * 8) * (random() < 0.5 ? -1 : 1)
          const z = Z(0.93 + random() * 0.09)
          for (let j = 0; j < 4; j++)
            cube(
              '#b0996d',
              x + random() * 0.22,
              0.13,
              z,
              0.035,
              0.18 + random() * 0.27,
              0.04,
              0,
              random() - 0.5,
            )
        }
      } else {
        for (const [cx, cz, r, n] of [
          [0.04, 0.58, 0.05, 11],
          [0.14, 0.5, 0.04, 6],
          [0.28, 0.52, 0.04, 7],
          [0.59, 0.522, 0.04, 8],
          [0.81, 0.56, 0.027, 6],
          [0.97, 0.54, 0.04, 8],
          [0.03, 0.89, 0.12, 18],
          [0.945, 0.856, 0.13, 19],
          [0.68, 0.91, 0.06, 6],
          [0.311, 0.92, 0.045, 4],
        ]) {
          for (let j = 0; j < n; j++) {
            const a = random() * 6.28,
              b = random() * r
            const u = cx + Math.cos(a) * b,
              v = cz + Math.sin(a) * b
            if (v > 0.78 && u > 0.19 && u < 0.365) continue
            pine(X(u), Z(v), (0.8 + random() * 1.65) * (v > 0.8 ? 1.17 : 0.83))
          }
        }
        cabin(X(0.153), Z(0.735), 0.91, -0.28)
        cabin(X(0.079), Z(0.724), 0.66, 0.23)
        cabin(X(0.203), Z(0.714), 0.5, -0.28)
        fence(X(0.102), Z(0.796), 5, 0.49)
        signal(X(0.173), Z(0.79), 0.99)
        const lakeZ = Z(0.79)
        for (const [radius, color, h] of [
          [1.12, '#d5ded9', 0.015],
          [1, '#75a6a2', 0.028],
          [0.87, '#93c1bd', 0.039],
        ]) {
          part(
            'disc',
            color,
            0,
            h,
            lakeZ,
            4.24 * radius,
            0.014,
            depth * 0.106 * radius,
          )
        }
        for (let i = 0; i < 6; i++)
          cube(
            '#d2e5dc',
            random() * 2.6 - 1.3,
            0.055,
            lakeZ + random() * 0.74 - 0.37,
            0.12 + random() * 0.73,
            0.02,
            0.06,
          )
        for (const [u, v, r] of [
          [0.415, 0.79, 0.39],
          [0.42, 0.8, 0.23],
          [0.571, 0.755, 0.4],
          [0.585, 0.77, 0.24],
          [0.399, 0.64, 0.5],
          [0.86, 0.715, 0.65],
          [0.83, 0.705, 0.31],
          [0.54, 0.921, 0.27],
        ])
          stone(X(u), Z(v), r)
        const bx = X(0.38),
          bz = Z(0.584)
        part('disc', '#83a7a8', bx, 0.018, bz, 2.75, 0.02, depth * 0.108)
        for (let i = -6; i <= 6; i++) {
          cube(
            '#906044',
            bx + i * 0.229,
            0.155 + i * i * 0.007,
            bz,
            0.209,
            0.13,
            0.8,
          )
        }
        for (const f of [-1, 1]) {
          for (const i of [-1, 1])
            cube(
              '#73513d',
              bx + i * 1.45,
              0.602,
              bz + f * 0.44,
              0.13,
              1.24,
              0.13,
            )
          for (let i = -6; i <= 6; i++)
            cube(
              '#60412c',
              bx + i * 0.225,
              0.738 + 0.008 * i * i,
              bz + f * 0.44,
              0.25,
              0.052,
              0.055,
              0,
              i * 0.069,
            )
        }
        const camp = X(0.739),
          cz = Z(0.65)
        for (const side of [-1, 1]) {
          cube(
            '#ca6a41',
            camp + side * 0.39,
            0.52,
            cz,
            1.36,
            0.075,
            1.55,
            0,
            -side * 0.925,
          )
          cube(
            '#7a4638',
            camp + side * 0.38,
            0.49,
            cz + 0.785,
            1.36,
            0.074,
            0.08,
            0,
            -side * 0.925,
          )
        }
        cube('#edaa67', camp, 0.32, cz + 0.55, 0.78, 0.61, 0.11)
        cube('#584237', camp, 0.26, cz + 0.62, 0.38, 0.51, 0.045)
        signal(camp + 0.89, cz - 0.22, 1.28)
        for (let i = 0; i < 6; i++)
          stone(
            camp - 1.14 + Math.cos(i) * 0.255,
            cz + 0.33 + Math.sin(i) * 0.255,
            0.15,
          )
        part('cone', '#ed903a', camp - 1.12, 0.24, cz + 0.3, 0.38, 0.56, 0.4)
        gate(X(0.88), Z(0.517))
      }
      bake()
    }
    const members = []
    const stageActors = combat ? [1, 2, 3] : [2, 1, 0]
    const ring = new T.Mesh(
      new T.RingGeometry(0.93, 1, 48),
      new T.MeshBasicMaterial({
        color: 0xfff6b3,
        transparent: true,
        opacity: 0.98,
        side: T.DoubleSide,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.visible = false
    scene.add(ring)
    const circle = new T.CircleGeometry(0.5, 32)
    const foot = new T.MeshBasicMaterial({
      color: '#332d29',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
    for (const id of stageActors) {
      const mat = new T.MeshBasicMaterial({
        alphaTest: 0.48,
        side: T.DoubleSide,
        transparent: true,
      })
      const actor = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
      const shade = new T.Mesh(circle, foot)
      shade.rotation.x = -Math.PI / 2
      actor.castShadow = true
      scene.add(actor, shade)
      members.push({ actor, shade, id, lunge: 0, flash: 0 })
    }
    const battleRects = combat
      ? [0, 1, 2].map((i) => host.querySelector('#actor' + i))
      : []
    let dest = null,
      focus = 0,
      anchor = 0,
      x = 400,
      y = 705,
      walk = false,
      time = 0
    let state,
      dirty = true
    function resize() {
      W = host.clientWidth
      Y = host.clientHeight
      if (!W || !Y) return
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35))
      renderer.setSize(W, Y, false)
      H = (Y * w) / W
      tilt = combat ? 0.42 : 0.52
      depth = H / Math.sin(tilt)
      for (const obj of [...terrain.children]) {
        terrain.remove(obj)
        obj.dispose()
      }
      decorate()
      dirty = true
    }
    function hero(i) {
      const v = members[i]
      const { actor, shade, id } = v
      const Xpos = combat ? [0.343, 0.183, 0.747][i] : x / 1600
      const Zpos = combat ? [0.793, 0.701, 0.749][i] : y / 900
      const front = id === 3
      const size = combat
        ? Math.min(front ? 5.1 : 3.52, H * (front ? 0.335 : 0.241))
        : Math.min(1.16, 0.077 * H)
      const scale = size / Math.cos(tilt)
      const width = size * (front ? 1.36 : frames[id][2] / frames[id][3])
      const row = combat ? 0 : (i - 1) * size * 0.72
      const hop = walk ? Math.abs(Math.sin(i * 2 + time * 10)) * 0.13 : 0
      // Settle the portrait on its feet even if the clock froze mid-swing.
      const stumble = v.lunge
      const dead = combat && i !== 2 && !state.heroes[i].hp
      const bX = X(Xpos) + row,
        bZ = Z(Zpos)
      const plank = (bX - X(0.38)) / 0.229
      const onBridge =
        !combat && Math.abs(plank) < 6.5 && Math.abs(Zpos - 0.584) < 0.018
      const lift = combat ? 0 : onBridge ? 0.23 + 0.007 * plank * plank : 0.04
      const strike = Math.sin(stumble * Math.PI) * (1 - focus)
      const px = bX + strike * (front ? -1.25 : i ? 0.23 : 0.91)
      const sway = reduced ? 0 : Math.sin(time * 2.25 + i) * 0.012
      const height = scale * (1 + sway)
      actor.rotation.z = dead
        ? 1.43
        : combat && i === 0 && state.heroes[0].wind
          ? 0.15 * (1 - focus)
          : -strike * 0.09
      actor.position.set(
        px,
        (dead ? width * 0.45 : height * 0.5) + lift + hop + strike * 0.19,
        bZ,
      )
      actor.scale.set(width, height, 1)
      actor.material.color.setScalar(
        dead ? 0.4 : 1 + v.flash * 1.15 * (1 - focus),
      )
      // Ease the other cutouts out of the portrait instead of cropping them
      // at the edge of the camera or underneath the command menu.
      const distance = i === 2 ? 1 : Math.abs(i - anchor)
      const alpha = 1 - focus * distance
      actor.material.opacity = alpha
      actor.material.alphaTest = Math.max(0.001, 0.48 * alpha)
      actor.visible = shade.visible = alpha > 0.03
      shade.position.set(px, lift + 0.022, bZ + 0.04)
      shade.scale.set(width * 0.97, width * 0.31, 1)
      if (combat) {
        const box = battleRects[i]
        const point = new T.Vector3(bX, 0, bZ).project(camera)
        box.style.cssText =
          'left:' +
          (W * (point.x + 1)) / 2 +
          'px;top:' +
          (Y * (1 - point.y)) / 2 +
          'px;width:' +
          (width * camera.zoom * W) / w +
          'px;height:' +
          (size * camera.zoom * Y) / H +
          'px'
        if (dest === i) {
          ring.position.set(bX, 0.055, bZ)
          ring.scale.setScalar(width * 0.64)
        }
      }
    }
    function draw() {
      if (!initialized || !W || !Y || released) return
      const dz = Z(lerp(0.793, 0.701, anchor))
      const dx = X(lerp(0.343, 0.183, anchor))
      const z = 1 + focus * 1.1
      const narrow = W < 761
      const lookX = (dx + ((0.5 - (narrow ? 0.204 : 0.306)) * w) / z) * focus
      const lookZ =
        (dz - ((narrow ? 0.79 : 0.8) * depth) / z + (0.5 * depth) / z) * focus
      const look = new T.Vector3(lookX, 0, lookZ)
      camera.position.set(
        lookX,
        Math.sin(tilt) * 43,
        lookZ + Math.cos(tilt) * 43,
      )
      camera.lookAt(look)
      Object.assign(camera, {
        left: -w / 2,
        right: w / 2,
        top: H / 2,
        bottom: -H / 2,
        zoom: z,
      })
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      ring.visible = dest !== null
      members.forEach((_, i) => hero(i))
      renderer.render(scene, camera)
      dirty = false
    }
    const observer = new ResizeObserver(() => {
      resize()
      draw()
    })
    observer.observe(host)
    function dispose() {
      if (released) return
      released = true
      observer.disconnect()
      canvas.remove()
      for (const box of battleRects) box.removeAttribute('style')
      const resources = new Set()
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        if (o.geometry) resources.add(o.geometry)
        if (o.material) {
          resources.add(o.material)
          if (o.material.map) resources.add(o.material.map)
        }
      })
      resources.forEach((item) => item.dispose())
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      host.classList.remove('dimensional')
    }
    ready
      .then(() => {
        if (released) return
        members.forEach(({ actor, id }) => {
          actor.material.map = tile(id)
          actor.material.needsUpdate = true
        })
        resize()
        initialized = true
        if (!combat || state) draw()
        host.classList.add('dimensional')
      })
      .catch((e) => {
        console.warn('Using flat landscape', e)
        dispose()
      })
    return {
      dispose,
      travel(tx, ty, progress) {
        x = tx
        y = ty
        walk = progress > 0 && progress < 1
        time = progress * 2
        draw()
      },
      effect(i, targets) {
        if (reduced) return
        if (members[i]) members[i].lunge = 1
        for (const [j, n] of targets) if (n < 0) members[j].flash = 1
        dirty = true
      },
      step(ms, target, game, rate) {
        state = game
        if (dest !== target) {
          dest = target
          dirty = true
        }
        const goal = dest === null ? 0 : 1
        const blend = reduced ? 1 : 1 - Math.exp(-ms / 96)
        if (dest !== null && dest !== anchor) {
          anchor = focus < 0.03 ? dest : lerp(anchor, dest, blend)
          if (Math.abs(anchor - dest) < 0.003) anchor = dest
          dirty = true
        }
        if (goal !== focus) {
          focus = lerp(focus, goal, blend)
          if (Math.abs(goal - focus) < 0.003) focus = goal
          dirty = true
        }
        if (rate) {
          time += ms * 0.001 * rate
          for (const v of members) {
            v.lunge = Math.max(0, v.lunge - (ms * rate) / 375)
            v.flash = Math.max(0, v.flash - (ms * rate) / 254)
          }
          dirty = true
        }
        if (dirty) draw()
      },
    }
  }
  return {
    mount(host, combat = false) {
      try {
        return make(host, combat)
      } catch (error) {
        console.warn('Using flat landscape', error)
        return null
      }
    },
  }
})()
