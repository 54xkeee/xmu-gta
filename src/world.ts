export * from './scene/engine'
export * from './scene/props'
export * from './scene/site'
import {gate,world} from './scene/engine'
import {streets} from './scene/streets'
export {updateCampus} from './scene/campus'
import {campus} from './scene/campus'
import {gateSolids,plan} from './scene/site'
export async function architecture(){
 gateSolids()
 streets()
 const [entrance]=await Promise.all([gate,campus(plan.spawn.x,plan.spawn.z)])
 world.add(entrance)
}
