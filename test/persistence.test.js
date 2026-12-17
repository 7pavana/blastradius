import {afterAll,beforeAll,expect,it} from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import {randomUUID} from 'node:crypto'
import {createApp} from '../server/app.js'
import {createStore} from '../server/store.js'
import {samples} from '../shared/samples.js'
const uri=process.env.TEST_MONGODB_URI
let db,api
beforeAll(async()=>{
 if(!uri)return
 db=await mongoose.createConnection(uri,{dbName:'blastradius_test_'+randomUUID().replaceAll('-',''),serverSelectionTimeoutMS:5000}).asPromise()
 api=request(createApp(createStore(db)))
})
afterAll(async()=>{if(db){await db.dropDatabase();await db.close()}})
it.skipIf(!uri)('persists a versioned workspace and a stable history snapshot through topology edits',async()=>{
 const top=samples.commerce
 const created=(await api.post('/api/projects').send(top).expect(201)).body.data
 const path='/api/projects/'+created.id
 const run=(await api.post(path+'/runs').send({failed:['db'],revision:0}).expect(201)).body.data
 const changed={...top,services:top.services.filter(x=>x.id!=='db')}
 await api.put(path).send({revision:0,topology:changed}).expect(400)
 changed.edges=top.edges.filter(e=>e.source!=='db'&&e.target!=='db')
 await api.put(path).send({revision:0,topology:changed}).expect(200)
 await api.put(path).send({revision:0,topology:changed}).expect(409)
 await api.post(path+'/runs').send({failed:['orders'],revision:0}).expect(409)
 const loaded=(await api.get(path).expect(200)).body.data
 expect(loaded.revision).toBe(1)
 expect(loaded.edges.some(e=>e.target==='db')).toBe(false)
 const history=(await api.get(path+'/runs').expect(200)).body.data
 expect(history[0].topology.services.find(s=>s.id==='db').name).toBe('Orders database')
 expect(history[0].result.blastRadius).toBe(50)
 expect((await api.get('/api/projects').expect(200)).body.data[0].id).toBe(created.id)
 const other=(await api.post('/api/projects').send(samples.saas).expect(201)).body.data
 await api.delete('/api/projects/'+other.id+'/runs/'+run.id).expect(404)
 await api.delete(path+'/runs/'+run.id).expect(204)
 expect((await api.get(path+'/runs').expect(200)).body.data).toEqual([])
})

it.skipIf(!uri)('atomically accepts only one of two concurrent saves at the same revision',async()=>{
 const created=(await api.post('/api/projects').send(samples.saas).expect(201)).body.data
 const path='/api/projects/'+created.id
 const candidates=['Concurrent edit A','Concurrent edit B']
 const outcomes=await Promise.all(candidates.map(name=>api.put(path).send({revision:0,topology:{...samples.saas,name}})))
 expect(outcomes.map(r=>r.status).sort()).toEqual([200,409])
 const winner=outcomes.find(r=>r.status===200).body.data
 const stored=(await api.get(path).expect(200)).body.data
 expect(stored).toMatchObject({revision:1,name:winner.name})
 expect(candidates).toContain(stored.name)
})
