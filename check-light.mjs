// Runs in the browser so the tests use the same WebGL implementation,
// shaders and Three.js instance as the interactive page.
import { WebGLRenderer, BoxGeometry, OrthographicCamera, Vector3 } from 'three'
import { layers, draw } from './src/render.ts'
import { pose } from './src/model.ts'
import { makeTrails } from './src/trails.ts'

// At a fixed pose, compare every channel with and without each layer.
export function lightAddition() {
  const canvas = document.querySelector('#overlay')
  const gl = document.querySelector('#body').getContext('webgl2')
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
  function frame(Spine, Trails) {
    Object.assign(layers, { Spine, Trails })
    draw(canvas, pose(0), 0, false)
    const rgba = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
    return rgba
  }
  const base = frame(false, false)
  const spine = frame(true, false)
  const both = frame(true, true)
  function delta(a, b) {
    let lit = 0, dimmed = 0
    for (let i = 0; i < a.length; i++) {
      if (i % 4 === 3) continue
      if (b[i] > a[i] + 8) lit++
      if (b[i] < a[i] - 1) dimmed++
    }
    return { lit, dimmed }
  }
  return { spine: delta(base, spine), trails: delta(spine, both) }
}

// Hold a light still on screen and move it through a 20 cm slab.
// Sample its unsaturated halo in linear light, before display mapping.
export function lightAtDepth() {
  const renderer = new WebGLRenderer()
  renderer.setSize(65, 65)
  const camera = new OrthographicCamera(-0.325, 0.325, 0.325, -0.325, 0.1, 4)
  camera.position.z = 1
  const marker = makeTrails(new BoxGeometry(0.5, 0.5, 0.2))
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  function red(z, body = true) {
    marker.move(renderer, camera, body, 0, { tracked: [new Vector3(0, 0, z)], tipRadius: 0.032 })
    renderer.render(marker.group, camera)
    gl.readPixels(37, 32, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    return pixel[0]
  }
  const result = [red(0.3), red(0), red(-0.3), red(-0.3, false)]
  renderer.dispose()
  return result
}
