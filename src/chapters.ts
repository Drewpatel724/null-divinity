import type { Game } from './game'
import type { Realm } from './voyage/types'
import type { Manifest } from './voyage/route'
import { arrival,region } from './voyage/crossing'

// Keep the archive tiny and independent of value types used by the renderer.
// Only canonical chapter entrances are recoverable. Never serialize arbitrary
// transforms, an old GPU resource, or a partly wound transfer.
export type Chapter={id:string,title:string,stage:number,away?:Realm}
const named:Record<Realm,string>={
  pelagos:'The Tidal Refuge',pellicle:'The Hollow Saint',shoal:'The Exodus',
  vespers:'A World in a Drop',parallax:'The Palimpsest',umbra:'The Photon Sea'
}
const home=['The Molt','Vesper','The Armada','The Iris','The Wardens','The Orrery','The Recursion','The Last Surface','The Interval']
export function chaptersFor(manifest:Manifest){
  const chapters:Chapter[]=[]
  home.forEach((title,stage)=>{
    const mission=arrival[stage]
    if(mission&&manifest[mission])chapters.push({id:mission,title:named[mission],stage,away:mission})
    chapters.push({id:'home-'+stage,title,stage})
  })
  return chapters
}
const count=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=1434&&n<=2048?n:0
type Save={at:string,families:number,bird?:boolean}
type StorageInterface=Pick<Storage,'getItem'|'setItem'>
function persistence(){
  try{return window.localStorage}catch{return undefined}
}

export class FlightLog{
  readonly route:Chapter[]
  private entries=new Map<string,number>()
  private birds=new Set<string>()
  private latest='home-0'
  private recent=''
  private key:string
  private current?:Game
  get resume(){return this.entries.size>1?this.route.find(c=>c.id===this.latest):undefined}
  get unlocked(){return this.route.filter(c=>this.entries.has(c.id))}
  get cursor(){return this.recent||this.latest}
  constructor(manifest:Manifest,private storage:StorageInterface|undefined=persistence()){
    this.route=chaptersFor(manifest)
    this.key='null-divinity.chapters.v1.'+this.route.map(r=>r.away?.slice(0,3)).join('')
    this.entries.set('home-0',0)
    try{
      const text=storage?.getItem(this.key)
      if(!text||text.length>4096)return
      const raw:unknown=JSON.parse(text)
      if(!raw||typeof raw!=='object'||!('entries' in raw)||!Array.isArray(raw.entries))return
      const rows=raw.entries as Save[]
      for(const chap of this.route){
        const found=rows.find(s=>s&&s.at===chap.id)
        if(!found)break
        const families=count(found.families)
        if(manifest.shoal&&chap.stage>=4&&chap.away!=='shoal'&&!families)break
        this.entries.set(chap.id,families)
        if(families&&found.bird===true&&(chap.stage>4||chap.id==='home-4'))this.birds.add(chap.id)
        this.latest=chap.id
      }
      if('last' in raw&&typeof raw.last==='string'&&this.entries.has(raw.last))this.latest=raw.last
    }catch{/* Bookmarks remain available for this tab if storage is disabled. */}
  }
  private save(){
    const entries=Array.from(this.entries,([at,families])=>({at,families,bird:this.birds.has(at)||undefined}))
    try{this.storage?.setItem(this.key,JSON.stringify({last:this.latest,entries}))}
    catch{this.storage=undefined}
  }
  visit(g:Game){
    if(this.current!==g){this.current=g;this.recent=''}
    if(!g.active||g.journey.crossing||g.stage===9)return
    // A frame may end between claiming an object and starting the fold.
    // Never unlock the far side until this entire voyage has been completed.
    const id=arrival[g.stage]
    if(!g.mission&&id&&g.journey.itinerary[id]&&!g.journey.done.has(id))return
    const key=g.mission?.id??'home-'+g.stage
    if(key===this.recent)return
    this.recent=key
    if(g.stage===0)return
    const families=count(g.journey.rescued)
    const bird=families>0&&g.journey.paperBird
    if(this.entries.get(key)===families&&this.latest===key&&this.birds.has(key)===bird)return
    if(bird)this.birds.add(key)
    else this.birds.delete(key)
    this.entries.set(key,families)
    this.latest=key
    this.save()
  }
  restore(g:Game,key:string){
    const at=this.route.find(c=>c.id===key)
    if(!at||!this.entries.has(at.id))return false
    if(at.stage===0)return true
    g.recall(at.stage)
    const {journey}=g
    journey.rescued=this.entries.get(key)!
    journey.paperBird=this.birds.has(key)
    for(const c of this.route){
      if(c===at)break
      if(c.away)journey.done.add(c.away)
    }
    if(at.away){
      const mission=journey.itinerary[at.away]
      if(!mission)return false
      journey.enter(g,mission(),true)
    }
    return true
  }
}
export function scoreEntry(g:Game){
  return {area:g.mission?region[g.mission.id]:0,movement:g.stage,opening:g.stage===0}
}
