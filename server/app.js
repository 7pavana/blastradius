import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { z } from 'zod'
import { topologySchema, failuresSchema } from '../shared/model.js'
import { samples } from '../shared/samples.js'
import { simulate, criticality, SimulationError } from './engine.js'

class HttpError extends Error {
 constructor(status,message){super(message);this.status=status}
}
const objectId=z.string().regex(/^[a-fA-F0-9]{24}$/,'Invalid record identifier')
const savedInput=z.object({topology:topologySchema,revision:z.number().int().min(0)}).strict()
const runInput=z.object({failed:failuresSchema,revision:z.number().int().min(0)}).strict()
const analyzeInput=z.object({topology:topologySchema,failed:failuresSchema}).strict()
const compareInput=z.object({baseline:topologySchema,candidate:topologySchema,failed:failuresSchema}).strict()
const fail=(status,message)=>{throw new HttpError(status,message)}
const snapshot=p=>({name:p.name,services:p.services,edges:p.edges})

export function createApp(store,{publicDemo=false,serveWeb=false,ready=()=>true,logging=true,limit=240}={}) {
 const app=express()
 app.disable('x-powered-by')
 if(!publicDemo) app.use((req,_res,next)=>{
  const host=req.get('host')??''
  if(!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host)) return next(new HttpError(403,'Writable workspace mode only accepts loopback hosts.'))
  next()
 })
 app.use(helmet({contentSecurityPolicy:{directives:{
  'style-src':["'self'","'unsafe-inline'"],'img-src':["'self'","data:"],
 }}}))
 app.use('/api',rateLimit({windowMs:60_000,limit,standardHeaders:'draft-8',legacyHeaders:false,
  handler:(_,res)=>res.status(429).json({error:{message:'Too many requests. Try again shortly.'}})}))
 app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(['POST','PUT','DELETE'].includes(req.method)){
   if(req.get('sec-fetch-site')==='cross-site') return next(new HttpError(403,'Cross-site requests are not accepted.'))
   if(req.method!=='DELETE'&&!req.is('application/json')) return next(new HttpError(415,'Send JSON.'))
  }
  next()
 })
 app.use(express.json({limit:'160kb'}))
 const routes=express.Router()
 const localOnly=(_req,_res,next)=>publicDemo?next(new HttpError(403,'This public demo does not read or change private workspaces.')):next()
 const ok=(res,data,status=200)=>res.status(status).json({data})
 const needProject=async id=>{const key=objectId.parse(id);const p=await store.get(key);return p??fail(404,'Workspace not found.')}
 routes.get('/health',(_,res)=>ok(res,{status:ready()?'ok':'not ready',publicDemo},ready()?200:503))
 routes.get('/samples',(_,res)=>ok(res,Object.entries(samples).map(([id,topology])=>({id,topology}))))
 routes.post('/analyze',(req,res)=>{const {topology,failed}=analyzeInput.parse(req.body);ok(res,simulate(topology,failed))})
 routes.post('/criticality',(req,res)=>ok(res,criticality(topologySchema.parse(req.body))))
 routes.post('/compare',(req,res)=>{
  const {baseline,candidate,failed}=compareInput.parse(req.body)
  const before=simulate(baseline,failed), after=simulate(candidate,failed)
  ok(res,{before,after,delta:Number((after.blastRadius-before.blastRadius).toFixed(1))})
 })
 routes.get('/projects',localOnly,async (_,res)=>ok(res,await store.list()))
 routes.post('/projects',localOnly,async (req,res)=>ok(res,await store.create(topologySchema.parse(req.body)),201))
 routes.get('/projects/:id',localOnly,async (req,res)=>ok(res,await needProject(req.params.id)))
 routes.put('/projects/:id',localOnly,async (req,res)=>{
  const id=objectId.parse(req.params.id), {topology,revision}=savedInput.parse(req.body)
  const p=await store.replace(id,revision,topology)
  if(!p){await needProject(id);fail(409,'Someone changed this workspace. Reload before saving.')}
  ok(res,p)
 })
 routes.post('/projects/:id/runs',localOnly,async (req,res)=>{
  const p=await needProject(req.params.id), {failed,revision}=runInput.parse(req.body)
  if(revision!==p.revision) fail(409,'Reload the workspace before running a simulation.')
  const top=snapshot(p), result=simulate(top,failed)
  ok(res,await store.record(p.id,top,result),201)
 })
 routes.get('/projects/:id/runs',localOnly,async (req,res)=>{const p=await needProject(req.params.id);ok(res,await store.history(p.id))})
 routes.delete('/projects/:id/runs/:runId',localOnly,async (req,res)=>{
  const id=objectId.parse(req.params.id)
  if(!await store.removeRun(id,objectId.parse(req.params.runId))) fail(404,'Simulation not found.')
  res.status(204).end()
 })
 app.use('/api',routes)
 app.use('/api',(_req,_res,next)=>next(new HttpError(404,'API route not found.')))
 if(serveWeb && existsSync(resolve('dist/index.html'))){
  app.use('/assets',express.static(resolve('dist/assets'),{immutable:true,maxAge:'1y'}))
  app.use(express.static(resolve('dist'),{index:false}))
  app.get('/',(_req,res)=>res.sendFile(resolve('dist/index.html')))
 }
 app.use((err,_req,res,_next)=>{
  if(err instanceof z.ZodError) return res.status(400).json({error:{message:err.issues[0]?.message??'Invalid input.',issues:err.issues.map(({path,message})=>({path,message}))}})
  if(err instanceof SimulationError) return res.status(400).json({error:{message:err.message}})
  if(err instanceof HttpError) return res.status(err.status).json({error:{message:err.message}})
  if(err.type==='entity.too.large') return res.status(413).json({error:{message:'Request exceeds the size limit.'}})
  if(err.type==='entity.parse.failed') return res.status(400).json({error:{message:'Malformed JSON.'}})
  if(logging) console.error('API operation failed:',err.name)
  return res.status(500).json({error:{message:'The request could not be completed.'}})
 })
 return app
}
