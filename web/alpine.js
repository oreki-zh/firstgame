// The camera, sprite planes and shadow receiver share a 3D stage above a
// painted backdrop. HUD hit areas track the projected positions of the actors.
const Alpine = (() => {
  const T = Alpine3D
  const lerp = T.MathUtils.lerp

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
      antialias: false,
    })
    if (!context) return null
    const renderer = new T.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: false,
    })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.setClearColor(0, 0)
    canvas.className = 'landscape'
    host.append(canvas)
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
    // A transparent ground catches the actors' shadows on the painted snow.
    const ground = new T.Mesh(
      new T.PlaneGeometry(100, 140),
      new T.ShadowMaterial({
        color: 0x302a55,
        opacity: 0.42,
        depthWrite: false,
      }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    ground.renderOrder = -2
    scene.add(ground)
    const w = 24
    let H = 12,
      tilt = 0.43,
      depth = 0,
      W = 0,
      Y = 0,
      place = 0
    const X = (u) => (u - 0.5) * w,
      Z = (v) => (v - 0.5) * depth
    const backdrop = host.querySelector('.battle-art')
    function spot(i) {
      if (!combat) {
        const shift = place === 3 ? -0.23 : place === 2 ? -0.11 : 0
        const step = Math.min(0.125, Math.max(0.07, H * 0.008))
        return [0.5 + shift + (i - 1) * step, i === 1 ? 0.78 : 0.82]
      }
      if (W < 761 && Y > W)
        return [
          [0.61, 0.54],
          [0.82, 0.47],
          [0.253, 0.52],
        ][i]
      if (W < 1060)
        return [
          [0.505, 0.67],
          [0.627, 0.557],
          [0.215, 0.649],
        ][i]
      return [
        [0.566, 0.67],
        [0.682, 0.557],
        [0.24, 0.649],
      ][i]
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
      shade.renderOrder = -1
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
      time = 0
    let state,
      dirty = true
    function resize() {
      W = host.clientWidth
      Y = host.clientHeight
      if (!W || !Y) return
      // All sprites, shadows and the selection ring share a low-resolution grid.
      const pixelScale = Math.min(1, Math.max(640 / W, 360 / Y))
      renderer.setSize(
        Math.round(W * pixelScale),
        Math.round(Y * pixelScale),
        false,
      )
      H = (Y * w) / W
      tilt = 0.42
      depth = H / Math.sin(tilt)
      dirty = true
    }
    function hero(i) {
      const v = members[i]
      const { actor, shade, id } = v
      const [Xpos, Zpos] = spot(i)
      const front = id === 3
      const size = combat
        ? Math.min(front ? 6.7 : 3.93, H * (front ? 0.3 : 0.18))
        : Math.min(2.1, 0.16 * H)
      const scale = size / Math.cos(tilt)
      const width = size * (front ? 1.36 : frames[id][2] / frames[id][3])
      // Settle the portrait on its feet even if the clock froze mid-swing.
      const stumble = v.lunge
      const dead = combat && i !== 2 && !state.heroes[i].hp
      const bX = X(Xpos),
        bZ = Z(Zpos)
      const strike = Math.sin(stumble * Math.PI) * (1 - focus)
      const px = bX - strike * (front ? -1.25 : i ? 0.23 : 0.91)
      const sway = reduced ? 0 : Math.sin(time * 2.25 + i) * 0.012
      const height = scale * (1 + sway)
      actor.rotation.z = dead
        ? 1.43
        : combat && i === 0 && state.heroes[0].wind
          ? 0.15 * (1 - focus)
          : -strike * 0.09
      actor.position.set(
        px,
        (dead ? width * 0.45 : height * 0.5) + strike * 0.19,
        bZ,
      )
      actor.scale.set(combat ? -width : width, height, 1)
      actor.material.color
        .set(!combat && place >= 3 ? 0xc0c3e7 : 0xfff8ea)
        .multiplyScalar(dead ? 0.4 : 1 + v.flash * 1.15 * (1 - focus))
      // Ease the other cutouts out of the portrait instead of cropping them
      // at the edge of the camera or underneath the command menu.
      const distance = i === 2 ? 1 : Math.abs(i - anchor)
      const alpha = 1 - focus * distance
      actor.material.opacity = alpha
      actor.material.alphaTest = Math.max(0.001, 0.48 * alpha)
      actor.visible = shade.visible = alpha > 0.03
      shade.position.set(px, 0.022, bZ + 0.04)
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
      if (!initialized || !W || !Y || released || (combat && !state)) return
      const dx = X(lerp(spot(0)[0], spot(1)[0], anchor))
      const dz = Z(lerp(spot(0)[1], spot(1)[1], anchor))
      const slim = W < 761 && Y > W
      const z = 1 + focus * (slim ? 1.04 : 1.28)
      const lookX =
        (dx + ((0.5 - (slim ? 0.725 : W < 960 ? 0.526 : 0.56)) * w) / z) * focus
      const lookZ = (dz + ((0.5 - (slim ? 0.555 : 0.748)) * depth) / z) * focus
      if (backdrop) {
        backdrop.style.transform =
          'translate(' +
          (-lookX / w) * z * 0.34 * 100 +
          '%,' +
          (-lookZ / depth) * z * 0.36 * 100 +
          '%) scale(' +
          (1 + focus * 0.49) +
          ')'
        backdrop.style.filter = 'blur(' + focus * 1.6 + 'px)'
      }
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
      visit(i) {
        place = i
        draw()
      },
      effect(i, targets) {
        dirty = true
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
        if (rate && !reduced) {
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
