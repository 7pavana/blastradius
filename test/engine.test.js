import {describe,it,expect} from 'vitest'
import {simulate,criticality,recoveryPlan} from '../server/engine.js'
import {topologySchema} from '../shared/model.js'
import {samples} from '../shared/samples.js'
const cart=samples.commerce
const state=(r,id)=>r.states.find(s=>s.id===id)
describe('model-only outage analysis',()=>{
 it('explains a three-hop cascade and a disconnected service',()=>{
  const r=simulate(cart,['db'])
  expect(state(r,'store')).toMatchObject({state:'impacted',depth:3,path:['db','orders','gateway','store']})
  expect(state(r,'catalog').state).toBe('healthy')
  expect(r.blastRadius).toBe(50)
 })
 it('handles multiple roots without double counting',()=>{
  const r=simulate(cart,['payments','db'])
  expect(r.failed).toEqual(['db','payments'])
  expect(r.affected).toBe(5)
 })
 it('degrades optional consumers and does not propagate degradation',()=>{
  const r=simulate(cart,['cache'])
  expect(state(r,'catalog').state).toBe('degraded')
  expect(state(r,'gateway').state).toBe('healthy')
 })
 it('resolves mandatory impact before any shorter optional path',()=>{
  const t={...cart,edges:[...cart.edges,{source:'store',target:'db',kind:'optional'}]}
  expect(state(simulate(t,['db']),'store').state).toBe('impacted')
 })
 it('accepts empty inputs at the engine level and rejects unknown services',()=>{
  expect(simulate({services:[],edges:[]},[]).blastRadius).toBe(0)
  expect(()=>simulate(cart,['missing'])).toThrow('unknown service')
 })
 it('restores providers before consumers',()=>{
  const stages=simulate(cart,['db']).recovery
  expect(stages.map(s=>s.groups[0].ids[0])).toEqual(['db','orders','gateway','store'])
 })
 it('detects a cycle, terminates propagation, and blocks later recovery until manual action',()=>{
  const result=simulate(samples.cloud,['data'])
  expect(result.affected).toBe(4)
  expect(result.recovery[0].groups).toEqual([{ids:['data','identity'],manual:true}])
  expect(result.recovery[1].conditionalOnPriorManual).toBe(true)
  expect(recoveryPlan(samples.cloud,[])).toEqual([])
 })
 it('groups a three-service mandatory cycle before recovering an outside consumer',()=>{
  const services=['A','B','C','D'].map(id=>({id}))
  const edges=[['A','B'],['B','C'],['C','A'],['D','C']].map(([source,target])=>({source,target,kind:'mandatory'}))
  const r=simulate({services,edges},['A'])
  expect(state(r,'A')).toMatchObject({state:'failed',depth:0})
  expect(state(r,'C')).toMatchObject({state:'impacted',depth:1,path:['A','C']})
  expect(state(r,'B')).toMatchObject({state:'impacted',depth:2,path:['A','C','B']})
  expect(state(r,'D')).toMatchObject({state:'impacted',depth:2,path:['A','C','D']})
  expect(r.recovery).toEqual([
   {groups:[{ids:['A','B','C'],manual:true}],conditionalOnPriorManual:false},
   {groups:[{ids:['D'],manual:false}],conditionalOnPriorManual:true},
  ])
 })
 it('sorts impact and marks modeled single points, not probabilities',()=>{
  const radar=criticality(cart)
  expect(radar[0].affected).toBe(4)
  expect(radar.find(x=>x.id==='cache').modeledSinglePoint).toBe(false)
 })
 it.each([
  ['duplicate edge', [...cart.edges, cart.edges[0]]],
  ['unknown provider',[{source:'orders',target:'unknown',kind:'mandatory'}]],
  ['self-loop',[{source:'orders',target:'orders',kind:'mandatory'}]],
 ])('rejects %s',(_,edges)=>expect(topologySchema.safeParse({...cart,edges}).success).toBe(false))
 it('accepts a circular demo topology',()=>expect(topologySchema.safeParse(samples.cloud).success).toBe(true))
})
