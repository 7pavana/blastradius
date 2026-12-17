import {Activity,Boxes,Cloud,Database,Globe,Layers3,Network,PanelTop,Radio,Zap} from 'lucide-react'
import {Handle,Position} from '@xyflow/react'

export const icons={frontend:PanelTop,backend:Boxes,database:Database,cache:Layers3,gateway:Network,queue:Radio,external:Cloud}
export const names={frontend:'Frontend',backend:'Backend',database:'Database',cache:'Cache',gateway:'Gateway',queue:'Queue',external:'External'}
export const stateNames={healthy:'Healthy',failed:'Failed',impacted:'Impacted',degraded:'Degraded',unknown:'Unknown'}
export function Badge({state}){return <span className={'badge '+state}><i aria-hidden="true"/>{stateNames[state]}</span>}
export function ServiceNode({data}) {
 const Icon=icons[data.type]??Globe
 return <div className={'service-node '+data.state+(data.selected?' selected':'')} aria-label={data.name+', '+stateNames[data.state]}>
   <Handle type="target" position={Position.Left}/>
   <div className="node-heading"><Icon size={16} aria-hidden="true"/><strong>{data.name}</strong></div>
   <div className="node-meta"><span>{names[data.type]}</span><Badge state={data.state}/></div>
   <Handle type="source" position={Position.Right}/>
 </div>
}
export const nodeTypes={service:ServiceNode}
export function Empty({children,icon:Icon=Activity}){return <div className="empty"><Icon size={20} aria-hidden="true"/><p>{children}</p></div>}
export function Stat({label,value,hint}){return <div className="stat"><span>{label}</span><strong>{value}</strong>{hint&&<small>{hint}</small>}</div>}
export function Results({result,top,showTimeline=true}) {
 if(!result)return <Empty icon={Zap}>Run a simulation to see the affected paths and recovery order.</Empty>
 const label=id=>top.services.find(s=>s.id===id)?.name??id
 return <div className="result-content">
  {showTimeline&&<><h3>Propagation stages</h3><ol className="stages">{result.stages.map(s=><li key={s.depth}><b>{s.depth===0?'Initial failure':'Stage '+s.depth}</b><span>{s.ids.map(label).join(', ')}</span></li>)}</ol></>}
  <h3>Recovery order</h3>
  <p className="muted">Restore mandatory providers first. A degraded service can keep serving.</p>
  {result.recovery.length?<ol className="stages">
   {result.recovery.map((s,i)=><li key={i}><b>Stage {i+1}</b><span>{s.groups.map(g=>g.ids.map(label).join(' + ')+(g.manual?' (manual cycle)':'')).join(' · ')}</span>{s.conditionalOnPriorManual&&<small>Start only after earlier manual recovery succeeds.</small>}</li>)}
  </ol>:<p>No services require restoration.</p>}
 </div>
}
