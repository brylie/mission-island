// Babylon fetches each shader's source in its own small request, the first time
// something needs it. If one request fails, Babylon does not ask again: the
// material stays "not ready" and its meshes are skipped without a warning.
// Loading the ground, sky and shadow sources with the game removes those
// requests. It adds no new downloads, because every island uses all of them.
import '@babylonjs/core/Shaders/default.vertex'
import '@babylonjs/core/Shaders/default.fragment'
import '@babylonjs/core/Shaders/pbr.vertex'
import '@babylonjs/core/Shaders/pbr.fragment'
import '@babylonjs/core/Shaders/shadowMap.vertex'
import '@babylonjs/core/Shaders/shadowMap.fragment'
import '@babylonjs/core/Shaders/depthBoxBlur.fragment'
import '@babylonjs/core/Shaders/ShadersInclude/shadowMapFragmentSoftTransparentShadow'
// The ground also waits for a lighting texture, which these two decode.
import '@babylonjs/core/Shaders/postprocess.vertex'
import '@babylonjs/core/Shaders/rgbdDecode.fragment'
import '@babylonjs/addons/atmosphere/Shaders/fullscreenTriangle.vertex'
import '@babylonjs/addons/atmosphere/Shaders/transmittance.fragment'
import '@babylonjs/addons/atmosphere/Shaders/multiScattering.fragment'
import '@babylonjs/addons/atmosphere/Shaders/diffuseSkyIrradiance.fragment'
import '@babylonjs/addons/atmosphere/Shaders/skyView.fragment'
import '@babylonjs/addons/atmosphere/Shaders/compositeSky.fragment'
import '@babylonjs/addons/atmosphere/Shaders/ShadersInclude/atmosphereFragmentDeclaration'
import '@babylonjs/addons/atmosphere/Shaders/ShadersInclude/atmosphereFunctions'
import '@babylonjs/addons/atmosphere/Shaders/ShadersInclude/atmosphereUboDeclaration'
