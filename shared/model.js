import { z } from 'zod'
import { serviceTypes } from './constants.js'
const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/)
const label = z.string().trim().min(1).max(64)
const coord = z.number().finite().min(-100000).max(100000)
export const serviceSchema = z.object({ id, name: label, type: z.enum(serviceTypes), position: z.object({x:coord,y:coord}).strict() }).strict()
export const edgeSchema = z.object({ source: id, target: id, kind: z.enum(['mandatory','optional']) }).strict()
export const topologySchema = z.object({ name: label, services: z.array(serviceSchema).max(80), edges: z.array(edgeSchema).max(300) }).strict().superRefine((topology, ctx) => {
  const ids = new Set()
  for (const [i, service] of topology.services.entries()) {
    if (ids.has(service.id)) ctx.addIssue({code:'custom',path:['services',i,'id'],message:'Duplicate service identifier'})
    ids.add(service.id)
  }
  const seen = new Set()
  for (const [i, edge] of topology.edges.entries()) {
    const key = edge.source + ':' + edge.target
    if (!ids.has(edge.source) || !ids.has(edge.target)) ctx.addIssue({code:'custom',path:['edges',i],message:'Dependency references an unknown service'})
    if (edge.source === edge.target) ctx.addIssue({code:'custom',path:['edges',i],message:'A service cannot depend on itself'})
    if (seen.has(key)) ctx.addIssue({code:'custom',path:['edges',i],message:'Duplicate dependency'})
    seen.add(key)
  }
})
export const failuresSchema = z.array(id).min(1).max(80).refine(v => new Set(v).size === v.length,'Duplicate initial failure')
