export class SimulationError extends Error {}
const order = (a,b) => a < b ? -1 : a > b ? 1 : 0

function reverseDependencies(topology) {
  const reverse = new Map(topology.services.map(s => [s.id, []]))
  for (const edge of topology.edges) reverse.get(edge.target).push(edge)
  for (const list of reverse.values()) list.sort((a,b) => order(a.source,b.source))
  return reverse
}

// Edges point from consumer to provider. Impact travels in the opposite direction.
function run(topology, failed, reverse) {
  const direct = [...new Set(failed)].sort(order)
  if (direct.some(id => !reverse.has(id))) throw new SimulationError('An initial failure refers to an unknown service.')
  const unavailable = new Map(direct.map(id => [id, {id, state:'failed', depth:0, cause:null, path:[id]}]))
  const queue = [...direct]
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const upstream = queue[cursor]
    const parent = unavailable.get(upstream)
    for (const edge of reverse.get(upstream)) {
      if (edge.kind !== 'mandatory' || unavailable.has(edge.source)) continue
      unavailable.set(edge.source,{id:edge.source,state:'impacted',depth:parent.depth+1,cause:upstream,path:[...parent.path,edge.source]})
      queue.push(edge.source)
    }
  }
  const degraded = new Map()
  for (const [upstream, parent] of unavailable) {
    for (const edge of reverse.get(upstream)) {
      if (edge.kind !== 'optional' || unavailable.has(edge.source)) continue
      const prior = degraded.get(edge.source)
      if (prior && prior.depth <= parent.depth+1) continue
      degraded.set(edge.source,{id:edge.source,state:'degraded',depth:parent.depth+1,cause:upstream,path:[...parent.path,edge.source]})
    }
  }
  const states = topology.services.map(s => unavailable.get(s.id) ?? degraded.get(s.id) ?? {id:s.id,state:'healthy',depth:null,cause:null,path:[]})
  const affected = unavailable.size + degraded.size
  const depth = Math.max(0,...states.flatMap(s => s.depth === null ? [] : [s.depth]))
  const stages = [...new Set(states.filter(s=>s.depth!==null).map(s=>s.depth))].sort((a,b)=>a-b).map(level=>({
    depth:level, ids:states.filter(s=>s.depth===level).map(s=>s.id),
  }))
  return {failed:direct, impacted:unavailable.size-direct.length, degraded:degraded.size, healthy:topology.services.length-affected, affected,
    blastRadius:topology.services.length ? Math.round(1000*affected/topology.services.length)/10 : 0,
    depth, states, stages, recovery:recoveryPlan(topology,[...unavailable.keys()])}
}
export const simulate = (topology, failed) => run(topology, failed, reverseDependencies(topology))

export function criticality(topology) {
  const reverse = reverseDependencies(topology)
  return topology.services.map(s => {
    const r = run(topology,[s.id],reverse)
    return {id:s.id, name:s.name, affected:r.affected, unavailable:r.impacted+1, degraded:r.degraded,
      blastRadius:r.blastRadius, modeledSinglePoint:r.impacted>0}
  }).sort((a,b)=>b.affected-a.affected||b.unavailable-a.unavailable||order(a.id,b.id))
}

// Tarjan groups cycles; the collapsed graph is a DAG. Restore providers first.
export function recoveryPlan(topology, offline) {
  const deps = new Map(offline.map(id => [id,[]]))
  for (const e of topology.edges) if (e.kind==='mandatory' && deps.has(e.source) && deps.has(e.target)) deps.get(e.source).push(e.target)
  const stack=[], groups=[], active=new Set(), index=new Map(), low=new Map()
  function visit(id) {
    index.set(id,index.size); low.set(id,index.get(id)); stack.push(id); active.add(id)
    for (const provider of deps.get(id)) {
      if (!index.has(provider)) { visit(provider); low.set(id,Math.min(low.get(id),low.get(provider))) }
      else if (active.has(provider)) low.set(id,Math.min(low.get(id),index.get(provider)))
    }
    if (low.get(id) === index.get(id)) {
      const group=[]
      let popped
      do { popped=stack.pop(); active.delete(popped); group.push(popped) } while (popped!==id)
      groups.push(group.sort(order))
    }
  }
  for (const id of deps.keys()) if (!index.has(id)) visit(id)
  const membership=new Map(groups.flatMap((ids,i)=>ids.map(id=>[id,i])))
  const needed=groups.map(()=>new Set())
  for (const [consumer, providers] of deps) for (const provider of providers) {
    const a=membership.get(consumer), b=membership.get(provider)
    if (a!==b) needed[a].add(b)
  }
  const pending=new Set(groups.map((_,i)=>i)), stages=[]
  let awaitsManual=false
  while (pending.size) {
    const ready=[...pending].filter(i=>[...needed[i]].every(x=>!pending.has(x))).sort((a,b)=>order(groups[a][0],groups[b][0]))
    const stage={groups:ready.map(i=>({ids:groups[i],manual:groups[i].length>1})), conditionalOnPriorManual:awaitsManual}
    stages.push(stage)
    awaitsManual ||= stage.groups.some(g=>g.manual)
    for (const i of ready) pending.delete(i)
  }
  return stages
}
