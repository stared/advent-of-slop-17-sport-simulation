import {
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  NoBlending,
  PlaneGeometry,
  ShaderMaterial,
  UnsignedByteType,
  WebGLRenderTarget,
  type OrthographicCamera,
  type WebGLRenderer,
} from 'three'

// Accumulate emitted energy before applying exposure. Keep each display
// channel monotonic: adding a red source cannot dim a blue one.
export function makeLightBuffer(renderer: WebGLRenderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const target = new WebGLRenderTarget(1, 1, {
    type: hdr ? HalfFloatType : UnsignedByteType,
    samples: Math.min(4, renderer.capabilities.maxSamples),
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  })
  const spread = { value: 1 }
  const display = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      uniforms: { light: { value: target.texture }, spread },
      vertexShader: `
        varying vec2 coord;
        void main(){
          coord=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform sampler2D light;
        uniform float spread;
        void main(){
          // Bloom comes from the sum of all the lights, including the
          // faint ones, before exposure and the sRGB transfer function.
          vec3 energy=textureLod(light,coord,0.).rgb;
          energy+=.035*textureLod(light,coord,spread).rgb;
          energy+=.022*textureLod(light,coord,spread+2.).rgb;
          gl_FragColor=vec4(1.-exp(-energy),1.);
          #include <colorspace_fragment>
          vec3 rgb=gl_FragColor.rgb;
          gl_FragColor.a=max(rgb.r,max(rgb.g,rgb.b));
        }`,
    }),
  )
  display.frustumCulled = false
  function begin(w: number, h: number, pixelsPerMetre: number) {
    spread.value = Math.max(1, Math.log2(.015 * pixelsPerMetre))
    target.setSize(w, h)
    renderer.setRenderTarget(target)
    renderer.clear()
  }
  function finish(eye: OrthographicCamera) {
    renderer.setRenderTarget(null)
    renderer.render(display, eye)
  }
  return { begin, finish }
}
