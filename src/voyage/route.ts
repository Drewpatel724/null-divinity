import type {Mission,Realm} from './types'
export type Manifest=Partial<Record<Realm,()=>Mission>>
import {createMission as pelagos} from './pelagos/sim'
import {createMission as shoal} from './shoal/sim'
import {createMission as parallax} from './parallax/sim'
import {createMission as pellicle} from './pellicle/sim'
import {createMission as vespers} from './vespers/sim'
import {createMission as umbra} from './umbra/sim'
export const itinerary:Manifest={pelagos,pellicle,shoal,vespers,parallax,umbra}
