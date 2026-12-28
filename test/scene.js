import assert from 'node:assert/strict'
import * as T from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { createWorld } from '../src/world.js'
import { createMiner } from '../src/models.js'

const scene = new T.Scene()
const world = createWorld(scene)
const { mats } = world
for (const key of 'head shirt skin pants boots stone wood iron ironDark sleeve woodDark'.split(' ')) {
  const materials = [mats[key]].flat()
  assert(materials.every(m => m?.isMaterial), key)
  if (['head','shirt'].includes(key)) assert.equal(materials.length, 6)
}
const miner = createMiner(scene,mats)
const { steve, rock, tip, period, impact } = miner
const head = steve.getObjectByName('Head')
const axe = steve.getObjectByName('Pickaxe')
const feet = ['LeftBoot', 'RightBoot'].map(name => steve.getObjectByName(name))
assert(head && axe && feet.every(Boolean), 'Missing named meshes')
const all = [], blades = [], maps = new Set()
let shadowLight = 0, casters = 0, receivers = 0, meshCount = 0
scene.traverse(obj => {
  all.push(obj)
  if (obj.isLight && obj.castShadow) shadowLight++
  if (!obj.isMesh) return
  meshCount++
  if (obj.castShadow) casters++
  if (obj.receiveShadow) receivers++
  for (const mat of [obj.material].flat()) {
    assert(mat.isMaterial && (!mat.color || Number.isFinite(mat.color.r + mat.color.g + mat.color.b)), obj.name)
    if (mat.map) maps.add(mat.map)
  }
})
console.log({meshCount, casters, receivers, shadowLight, textures:maps.size})
for (const map of maps) {
  assert(map.image.width && map.image.height, map.name)
  assert.equal(map.magFilter,T.NearestFilter)
}
axe.traverse(o => { if (o.isMesh) blades.push(o) })
function obb(o) {
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
  return new OBB().fromBox3(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
}
const box = new T.Box3()
const pos = new T.Vector3()
function update(t) {
  world.update(t)
  miner.update(t)
  scene.updateMatrixWorld(true)
  return tip.getWorldPosition(pos)
}
update(0)
const target = new T.Box3().setFromObject(rock.clone(false))
const stats = {minFoot: Infinity, maxFoot:-Infinity, minTip:Infinity, maxTip:-Infinity, contact:[], hidden:0, headOverlap:0, rockOverlap:0, maxTipDepth:0}
for(let i=0;i<=Math.ceil(period*6*120);i++) {
  const t = i/120
  update(t)
  if (i%10 === 0) for(const obj of all) assert(obj.matrixWorld.elements.every(Number.isFinite), obj.name)
  if (!rock.visible || rock.scale.y < .1) stats.hidden++
  for (const boot of feet) {
    const y = box.setFromObject(boot,true).min.y
    stats.minFoot = Math.min(y, stats.minFoot)
    stats.maxFoot = Math.max(y, stats.maxFoot)
  }
  stats.minTip = Math.min(stats.minTip, pos.y)
  stats.maxTip = Math.max(stats.maxTip, pos.y)
  if (target.containsPoint(pos)) stats.maxTipDepth = Math.max(stats.maxTipDepth, target.max.y - pos.y)
  const hb = obb(head)
  hb.halfSize.addScalar(-.001)
  const rb = obb(rock)
  rb.halfSize.addScalar(-.002)
  const parts = blades.map(obb)
  if (parts.some(part => hb.intersectsOBB(part))) stats.headOverlap++
  if (rock.visible && rock.scale.y >= .1 && parts.some(part => rb.intersectsOBB(part))) stats.rockOverlap++
}
for (let i=0;i<6;i++) {
  const t = i*period+impact
  const v = update(t)
  const miss = Math.max(target.distanceToPoint(v), Math.abs(v.y-target.max.y))
  stats.contact.push({t, miss, position:v.toArray(), visible:rock.visible})
  if (i%3===2) {
    update(t+.3)
    assert(!rock.visible)
    update(t+.9)
    assert(rock.visible && rock.scale.y===1)
  }
}
console.log(JSON.stringify(stats,null,2))
assert(stats.hidden > 0)
assert(stats.contact.every(hit=>hit.visible && hit.miss<.001))
assert(stats.maxTip - stats.minTip > .5)
assert(Math.max(Math.abs(stats.minFoot),Math.abs(stats.maxFoot))<.01)
assert(stats.headOverlap===0)
assert(stats.rockOverlap===0 && stats.maxTipDepth<.001)
assert(shadowLight && casters && receivers && maps.size)
const ray = new T.Raycaster()
const camera = new T.Vector3(2.35,1.93,5.1)
const arms = ['LeftArm','RightArm'].map(name => steve.getObjectByName(name))
assert(arms.every(Boolean) && axe.parent === arms[0])
const counts = [0,0,0]
for (let i=0;i<120;i++) {
  update(i * period / 120)
  let visible = 0
  for (const z of [-.1875,.1875]) {
    const eye = head.localToWorld(new T.Vector3(.5,-.0625,z))
    ray.set(camera, eye.clone().sub(camera).normalize())
    ray.far = camera.distanceTo(eye)
    visible += Number(ray.intersectObjects(arms,true).length===0)
  }
  counts[visible]++
}
console.log('frames with 0, 1, 2 pupils visible',counts)
assert.deepEqual(counts,[0,0,120])

