import {describe,it,expect} from 'vitest'
import request from 'supertest'
import {createApp} from '../server/app.js'
import {samples} from '../shared/samples.js'
const demo=createApp(null,{publicDemo:true,logging:false})
describe('simulation HTTP API',()=>{
 it('provides samples and readiness',async()=>{
  expect((await request(demo).get('/api/samples')).body.data).toHaveLength(3)
  expect((await request(demo).get('/api/health')).body.data).toEqual({status:'ok',publicDemo:true})
 })
 it('accepts fictional analysis but blocks database access in public mode',async()=>{
  await request(demo).get('/api/projects').expect(403)
  await request(demo).post('/api/projects').send(samples.commerce).expect(403)
  const r=await request(demo).post('/api/analyze').send({topology:samples.commerce,failed:['db']}).expect(200)
  expect(r.body.data.depth).toBe(3)
 })
 it('validates malformed requests, ids, duplicates, and media type',async()=>{
  await request(demo).post('/api/analyze').send({topology:samples.commerce,failed:[]}).expect(400)
  await request(demo).post('/api/analyze').send({topology:samples.commerce,failed:['wrong']}).expect(400)
  await request(demo).post('/api/analyze').send({topology:samples.commerce,failed:['db','db']}).expect(400)
  await request(demo).post('/api/analyze').set('Content-Type','application/json').send('{bad').expect(400)
  await request(demo).post('/api/analyze').type('text').send('bad').expect(415)
  await request(demo).post('/api/analyze').set('Sec-Fetch-Site','cross-site').send({}).expect(403)
  await request(createApp(null)).get('/api/projects/abc').expect(400)
  await request(createApp(null)).get('/api/health').set('Host','untrusted.example').expect(403)
 })
 it('compares topology effects without claiming real probabilities',async()=>{
  const p=samples.commerce
  const q={...p,edges:p.edges.filter(e=>e.source!=='gateway'||e.target!=='orders')}
  const r=await request(demo).post('/api/compare').send({baseline:p,candidate:q,failed:['db']}).expect(200)
  expect(r.body.data.delta).toBe(-25)
 })
})
