import { Vector2, type MeshStandardMaterial } from 'three'

// Single arm in xmu_kit.py. This installation points along +X.
export const lampPosts = [-30, -42, -59, -66].map((z) => ({
  name: 'Kit_Lamp_Single', x: -8.15, z, heading: 0,
}))
const heads = lampPosts.map(({ x, z }) => new Vector2(x + 1.55, z))
export const streetUsers = { value: 0 }

// Evaluate the light on the same triangles as the slabs and kerbs. No
// floating alpha planes above the crossing or lights projected onto actors.
export function receiveLampLight(m: MeshStandardMaterial, night: { value: number }) {
  const compile = m.onBeforeCompile
  const key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => key + '-lamp-' + heads.length
  m.onBeforeCompile = (s, renderer) => {
    compile.call(m, s, renderer)
    s.uniforms.lampHeads = { value: heads }
    s.uniforms.lampNight = night
    s.uniforms.streetUsers = streetUsers
    s.vertexShader = 'varying vec2 pavingXZ;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npavingXZ = position.xz;',
    )
    s.fragmentShader = `
      varying vec2 pavingXZ;
      uniform vec2 lampHeads[${heads.length}];
      uniform float lampNight, streetUsers;
    ` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      if (lampNight > 0.0 && streetUsers > 0.0) {
        float illumination = 0.0;
        for (int i = 0; i < ${heads.length}; ++i) {
          vec2 delta = (pavingXZ - lampHeads[i]) / vec2(4.3, 5.3);
          float falloff = max(0.0, 1.0 - dot(delta, delta));
          illumination += falloff * falloff;
        }
        totalEmissiveRadiance += diffuseColor.rgb * vec3(0.38, 0.26, 0.145) * illumination;
      }
    `)
  }
  return m
}
