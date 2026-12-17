import {useEffect,useMemo,useRef,useState} from 'react'
import {Background,Controls,MiniMap,ReactFlow,applyNodeChanges,MarkerType,useNodesState} from '@xyflow/react'
import {Activity,ArrowRight,Box,ChevronsLeft,ChevronsRight,Clock3,GitCompareArrows,Network,Pause,Play,Plus,RotateCcw,Save,Shield,SkipForward,Target,Trash2,TriangleAlert,Zap} from 'lucide-react'
import {serviceTypes} from '../shared/constants.js'
import {samples} from '../shared/samples.js'
import {Badge,Empty,Results,Stat,names,nodeTypes} from './ui.jsx'

const blank={name:'Untitled workspace',services:[],edges:[]}
const toTopology=({name,services,edges})=>({name,services,edges})
const views=[['studio','Studio',Network],['radar','Criticality',Target],['recovery','Recovery',Shield],['history','History',Clock3],['lab','Resilience lab',GitCompareArrows]]
const getJson=async(path,opts)=>{
 const r=await fetch('/api'+path,opts?{...opts,headers:opts.body?{'Content-Type':'application/json'}:undefined}:undefined)
 if(r.status===204)return null
 const b=await r.json()
 if(!r.ok)throw new Error(b.error?.message??'Request failed.')
 return b.data
}
const send=(path,body,method='POST')=>getJson(path,{method,body:JSON.stringify(body)})
const graphNode=(s,selected,state='unknown')=>({id:s.id,type:'service',position:s.position,data:{...s,selected:s.id===selected,state}})
export function App(){
 const canvas=useRef(null),[flow,setFlow]=useState(null)
 const [demo,setDemo]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [projects,setProjects]=useState([]),[project,setProject]=useState(null),[top,setTop]=useState(blank),[dirty,setDirty]=useState(false)
 const [page,setPage]=useState('studio'),[collapsed,setCollapsed]=useState(false),[selected,setSelected]=useState(null),[seed,setSeed]=useState('commerce')
 const [result,setResult]=useState(null),[roots,setRoots]=useState([]),[stage,setStage]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1)
 const [busy,setBusy]=useState(false),[nodes,setNodes]=useNodesState([]),[graphKey,setGraphKey]=useState(0),[inspector,setInspector]=useState('service')
 const [newName,setNewName]=useState(''),[newType,setNewType]=useState('backend'),[provider,setProvider]=useState(''),[kind,setKind]=useState('mandatory')
 const [radar,setRadar]=useState(null),[history,setHistory]=useState([]),[runs,setRuns]=useState([]),[baseline,setBaseline]=useState(null),[compare,setCompare]=useState(null)
 const [rename,setRename]=useState(''),[renameType,setRenameType]=useState('backend'),[deleteArmed,setDeleteArmed]=useState(false)
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const visibleService=top.services.find(s=>s.id===selected), maxDepth=result?.depth??0
 const label=id=>top.services.find(s=>s.id===id)?.name??id
 const statusById=useMemo(()=>new Map((result?.states??[]).map(s=>[s.id,s])),[result])

 function select(id){setSelected(id);setInspector('service')}
 function resetRun(){setResult(null);setPlaying(false);setStage(0);setRadar(null);setCompare(null)}
 function apply(topology,record=null){
  const next=toTopology(topology)
  setTop(next);setProject(record);setDirty(false);setRoots([]);setBaseline(null);setRuns([]);setHistory([])
  setSelected(next.services[0]?.id??null);setGraphKey(k=>k+1);setPage('studio');resetRun()
 }
 async function boot(){
  setLoading(true);setError('')
  try {
   const h=await getJson('/health');setDemo(h.publicDemo)
   if(h.publicDemo)apply(samples.commerce)
   else{
    const list=await getJson('/projects');setProjects(list)
    if(list.length)apply(list[0],list[0]);else apply(samples.commerce)
   }
  }catch(e){setError(e.message)}
  finally{setLoading(false)}
 }
 useEffect(()=>{void boot(); const q=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(q.matches);q.addEventListener('change',update);return()=>q.removeEventListener('change',update)},[])
 useEffect(()=>{
  setNodes(top.services.map(s=>graphNode(s,selected,result ? (statusById.get(s.id)?.depth??Infinity)<=stage ? statusById.get(s.id).state:'healthy':'unknown')))
 },[top.services,selected,result,stage,statusById,setNodes])
 useEffect(()=>{
  if(!flow||!canvas.current||page!=='studio')return
  let width=canvas.current.clientWidth
  let frame=0
  const observer=new ResizeObserver(entries=>{
   const next=entries[0].contentRect.width
   if(Math.abs(next-width)<2)return
   width=next;cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>void flow.fitView({padding:0.18,maxZoom:1}))
  })
  observer.observe(canvas.current)
  return()=>{observer.disconnect();cancelAnimationFrame(frame)}
 },[flow,page,graphKey])

 useEffect(()=>{setRename(visibleService?.name??'');setRenameType(visibleService?.type??'backend');setDeleteArmed(false);setProvider('')},[visibleService?.id,visibleService?.name,visibleService?.type])
 useEffect(()=>{
  if(!playing)return
  if(stage>=maxDepth){setPlaying(false);return}
  const t=setTimeout(()=>setStage(v=>v+1),650/speed)
  return()=>clearTimeout(t)
 },[playing,stage,maxDepth,speed])

 async function job(fn){
  if(busy)return
  setBusy(true);setError('');setNotice('')
  try{await fn()}catch(e){setError(e.message)}finally{setBusy(false)}
 }
 function change(next,positionOnly=false){
  setTop(next);setDirty(true)
  if(!positionOnly)resetRun()
 }
 const canSwitch=()=>!dirty||window.confirm('Discard unsaved changes to this workspace?')
 function addService(e){
  e.preventDefault()
  const name=newName.trim()
  if(!name)return
  if(top.services.length>=80){setError('Limit: 80 services per workspace.');return}
  const i=top.services.length,id=crypto.randomUUID()
  change({...top,services:[...top.services,{id,name,type:newType,position:{x:i%4*235,y:Math.floor(i/4)*120}}]})
  setNewName('');select(id)
 }
 function addEdge(source,target,dependencyKind=kind){
  if(!source||!target||source===target){setError('Choose two different services.');return}
  if(top.edges.some(e=>e.source===source&&e.target===target)){setError('That dependency already exists.');return}
  if(top.edges.length>=300){setError('Limit: 300 dependencies per workspace.');return}
  change({...top,edges:[...top.edges,{source,target,kind:dependencyKind}]});setError('')
 }
 function removeService(id){
  change({...top,services:top.services.filter(s=>s.id!==id),edges:top.edges.filter(e=>e.source!==id&&e.target!==id)})
  setRoots(r=>r.filter(x=>x!==id));select(null)
 }
 async function save(){
  if(demo)return null
  const saved=project
   ?await send('/projects/'+project.id,{topology:top,revision:project.revision},'PUT')
   :await send('/projects',top)
  setProject(saved);setProjects(p=>[saved,...p.filter(x=>x.id!==saved.id)]);setDirty(false);return saved
 }
 async function run(){
  if(!roots.length)return
  let r
  if(demo){r=await send('/analyze',{topology:top,failed:roots});setHistory(h=>[{id:crypto.randomUUID(),createdAt:new Date().toISOString(),topology:top,result:r},...h].slice(0,50))}
  else{
   const p=!project||dirty?await save():project
   const saved=await send('/projects/'+p.id+'/runs',{failed:roots,revision:p.revision});r=saved.result
  }
  setResult(r);setStage(reduced?r.depth:0);setPlaying(!reduced&&r.depth>0);setInspector('impact');setPage('studio')
 }
 async function navigate(view){
  setPage(view)
  if(view==='radar')await job(async()=>setRadar(await send('/criticality',top)))
  if(view==='history'&&project&&!demo)await job(async()=>setHistory(await getJson('/projects/'+project.id+'/runs')))
 }
 const edges=top.edges.map(e=>{
  const s=statusById.get(e.source)
  const active=s?.cause===e.target&&s.depth<=stage
  return {id:e.source+':'+e.target,source:e.source,target:e.target,animated:!!active&&playing&&!reduced,
   label:e.kind==='optional'?'Optional':undefined,style:{stroke:active?'var(--impacted)':'var(--edge)',strokeWidth:active?2:1.4,strokeDasharray:e.kind==='optional'?'6 4':undefined},
   markerEnd:{type:MarkerType.ArrowClosed,color:active?'var(--impacted)':'var(--edge)'},
   labelStyle:{fill:'var(--muted)'},labelBgStyle:{fill:'var(--canvas)'}}
 })
 const shown=result?.states.filter(s=>s.depth!==null&&s.depth<=stage).length??0
 const resultForService=visibleService&&statusById.get(visibleService.id)
 const runSelected=history.filter(h=>runs.includes(h.id))
 const headline=views.find(([id])=>id===page)?.[1]
 return <div className={'app-shell'+(collapsed?' rail-collapsed':'')}>
 <aside className="rail">
  <div className="brand"><span className="brand-mark"><Activity size={20}/></span><div><b>BlastRadius</b><small>Resilience workbench</small></div></div>
  <button className="icon rail-toggle" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand navigation':'Collapse navigation'}>{collapsed?<ChevronsRight size={17}/>:<ChevronsLeft size={17}/>}</button>
  <nav aria-label="Workbench">{views.map(([id,title,Icon])=><button key={id} disabled={loading||busy} className={'nav-btn '+(id===page?'active':'')} aria-current={id===page?'page':undefined} onClick={()=>navigate(id)} title={title}><Icon size={17}/><span>{title}</span></button>)}</nav>
  <div className="rail-note"><Shield size={16}/><span>Model only<br/><small>No real infrastructure</small></span></div>
 </aside>
 <main className="main">
  <header className="topbar"><div><span className="eyebrow">WORKBENCH / {headline.toUpperCase()}</span><h1>{top.name}</h1></div>
   <div className="top-actions"><span className="mode"><i/>{demo?'Public sample mode':'Local workspace'}</span>
    <button disabled={busy||loading||demo||(!dirty&&!!project)} onClick={()=>job(async()=>{await save();setNotice('Workspace saved.')})} className="button"><Save size={16}/> Save</button>
   </div>
  </header>
  {error&&<div className="alert" role="alert"><TriangleAlert size={17}/>{error}<button className="button quiet" onClick={()=>setError('')}>Dismiss</button></div>}
  {notice&&<div className="notice" role="status">{notice}</div>}
  {loading?<Empty>Connecting to the local workbench…</Empty>:<>
   <section className="workspace-bar" aria-label="Workspaces">
    {projects.length>0&&<label>Saved workspace<select value={project?.id??''} disabled={busy} onChange={e=>{const id=e.target.value;if(id&&canSwitch())job(async()=>{const p=await getJson('/projects/'+id);apply(p,p)})}}><option value="">Unsaved workspace</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
    <label>Workspace name<input aria-label="Workspace name" value={top.name} onChange={e=>{setTop({...top,name:e.target.value});setDirty(true)}} maxLength={64} disabled={busy}/></label>
    <label>Sample<select aria-label="Sample" value={seed} disabled={busy} onChange={e=>setSeed(e.target.value)}>{Object.entries(samples).map(([id,s])=><option key={id} value={id}>{s.name}</option>)}</select></label>
    <button className="button" disabled={busy} onClick={()=>canSwitch()&&apply(samples[seed])}>Load sample</button>
    <button className="button quiet" disabled={busy} onClick={()=>canSwitch()&&apply(blank)}><Plus size={16}/> Blank</button>
    {dirty&&<span className="muted">{demo?'Edited locally':'Unsaved edits'}</span>}
    {busy&&<span className="muted" role="status">Working…</span>}
   </section>
   {page==='studio'&&<>
    <div className="metrics"><Stat label="Services" value={top.services.length}/><Stat label="Dependencies" value={top.edges.length}/><Stat label="Blast radius" value={result?(top.services.length?Math.round(1000*shown/top.services.length)/10:0)+'%':'—'} hint={result?'Includes degraded services':'Run to calculate'}/><Stat label="Propagation depth" value={result?stage+' / '+maxDepth:'—'}/></div>
    <div className="workbench">
     <section className="panel graph-panel" id="service-map" aria-label="Topology editor">
      <div className="panel-head"><div><span className="eyebrow">TOPOLOGY</span><h2>Service map</h2></div><span className="graph-caption">Arrows: consumer → provider</span></div>
      <div className="graph" ref={canvas}>
       {top.services.length?<ReactFlow key={graphKey} aria-label="Service dependency graph" nodes={nodes} edges={edges} nodeTypes={nodeTypes} onInit={setFlow}
        fitView fitViewOptions={{padding:0.16,maxZoom:1}} minZoom={0.25} maxZoom={1.8} nodesDraggable={!busy} nodesConnectable={!busy}
        elementsSelectable deleteKeyCode={null} edgesFocusable={false}
        onNodesChange={changes=>setNodes(n=>applyNodeChanges(changes,n))} onNodeClick={(_,n)=>select(n.id)}
        onSelectionChange={({nodes:n})=>{if(n.length===1&&n[0].id!==selected)select(n[0].id)}}
        onNodeDragStop={(_,n)=>change({...top,services:top.services.map(s=>s.id===n.id?{...s,position:n.position}:s)},true)}
        onConnect={e=>addEdge(e.source,e.target)}><Background color="var(--divider)" gap={22} size={1}/><Controls showInteractive={false}/><MiniMap pannable zoomable maskColor="#101217b8" nodeColor="var(--edge)" ariaLabel="Topology minimap" style={{width:136,height:94}}/></ReactFlow>
        :<Empty icon={Box}>No services yet. Add one using the form or load a sample.</Empty>}
      </div>
      <div className="graph-foot"><Badge state={result?'healthy':'unknown'}/><Badge state="degraded"/><Badge state="impacted"/><Badge state="failed"/><span className="muted">Dashed = optional</span></div>
      <form className="inline-form" onSubmit={addService}><label>New service<input maxLength={64} value={newName} onChange={e=>setNewName(e.target.value)} placeholder="e.g. Billing API" required/></label>
       <label>Type<select value={newType} onChange={e=>setNewType(e.target.value)}>{serviceTypes.map(x=><option key={x} value={x}>{names[x]}</option>)}</select></label><button className="button" disabled={busy}><Plus size={16}/> Add service</button></form>
     </section>
     <aside className="panel inspector" aria-label="Service inspector and controls">
      <div className="panel-head"><div><span className="eyebrow">INSPECTOR</span><h2>Outage scenario</h2></div><a className="map-jump" href="#service-map">Jump to map</a><Zap size={18} className="accent inspector-icon"/></div>
      <div className="inspector-body">
       <label>Selected service<select value={selected??''} onChange={e=>select(e.target.value||null)}><option value="">Choose a service</option>{top.services.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
       <fieldset className="roots"><legend>Initial failures</legend><div className="root-options">{top.services.map(s=><label className="check" key={s.id}><input type="checkbox" checked={roots.includes(s.id)} disabled={busy} onChange={()=>setRoots(r=>r.includes(s.id)?r.filter(id=>id!==s.id):[...r,s.id])}/>{s.name}</label>)}{!top.services.length&&<p className="muted">Add a service first.</p>}</div></fieldset>
       <button className="button primary" disabled={busy||!roots.length} onClick={()=>job(run)}><Zap size={16}/> Run simulation</button>
       {result&&<div className="playback"><button className="icon" title={playing?'Pause':'Play or replay'} aria-label={playing?'Pause propagation':'Play or replay propagation'} onClick={()=>{if(!playing&&stage===maxDepth)setStage(0);setPlaying(!playing)}}>{playing?<Pause size={16}/>:<Play size={16}/>}</button><button className="icon" title="Step forward" aria-label="Step forward" disabled={stage>=maxDepth} onClick={()=>{setPlaying(false);setStage(x=>Math.min(x+1,maxDepth))}}><SkipForward size={16}/></button><button className="icon" title="Reset playback" aria-label="Reset playback" onClick={()=>{setPlaying(false);setStage(0)}}><RotateCcw size={16}/></button><label>Speed<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option></select></label></div>}
       <div className="segmented"><button className="button quiet" aria-pressed={inspector==='service'} onClick={()=>setInspector('service')}>Service</button><button className="button quiet" aria-pressed={inspector==='impact'} onClick={()=>setInspector('impact')}>Impact</button></div>
       {inspector==='service'&&visibleService&&<div className="stack">
        <form className="stack" onSubmit={e=>{e.preventDefault();if(rename.trim())change({...top,services:top.services.map(s=>s.id===selected?{...s,name:rename.trim(),type:renameType}:s)})}}>
         <label>Service name<input value={rename} maxLength={64} required onChange={e=>setRename(e.target.value)}/></label>
         <label>Service type<select value={renameType} onChange={e=>setRenameType(e.target.value)}>{serviceTypes.map(x=><option key={x} value={x}>{names[x]}</option>)}</select></label>
         <button className="button" disabled={busy||!rename.trim()||(rename===visibleService.name&&renameType===visibleService.type)}>Apply edits</button>
        </form>
        <div className="dependency"><h3>Depends on</h3>
         {top.edges.filter(e=>e.source===selected).map(e=><div className="dependency-row" key={e.target}><span>{label(e.target)} <small>{e.kind}</small></span><button className="icon" aria-label={'Remove dependency on '+label(e.target)} onClick={()=>change({...top,edges:top.edges.filter(x=>x!==e)})}><Trash2 size={14}/></button></div>)}
         <label>Provider<select aria-label="Provider" value={provider} onChange={e=>setProvider(e.target.value)}><option value="">Choose provider</option>{top.services.filter(s=>s.id!==selected).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
         <label>Dependency type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="mandatory">Mandatory</option><option value="optional">Optional</option></select></label>
         <button className="button" disabled={!provider||busy} onClick={()=>addEdge(selected,provider)}>Add dependency</button>
        </div>
        <button className="button danger" disabled={busy} onClick={()=>deleteArmed?removeService(selected):setDeleteArmed(true)}><Trash2 size={15}/>{deleteArmed?'Confirm service removal':'Remove service'}</button>
        {deleteArmed&&<button className="button quiet" onClick={()=>setDeleteArmed(false)}>Keep service</button>}
       </div>}
       {inspector==='impact'&&(result?<div className="stack">
        <div className="impact-count"><b>{result.affected} affected</b><span>{result.failed.length} failed · {result.impacted} impacted · {result.degraded} degraded</span></div>
        {resultForService&&<div><Badge state={resultForService.state}/><p className="muted">{resultForService.cause?'Failure path: '+resultForService.path.map(label).join(' → '):resultForService.state==='failed'?'Selected as an initial failure.':'No modeled dependency failure reached this service.'}</p></div>}
        <Results result={result} top={top}/>
       </div>:<Empty>Run a failure scenario to see its impact.</Empty>)}
      </div>
     </aside>
    </div>
   </>}
   {page==='radar'&&<section className="panel report"><div className="panel-head"><div><span className="eyebrow">MODEL OUTPUT</span><h2>Criticality radar</h2></div><Target size={20}/></div><p>Ranked by the share of this workspace affected if each service fails on its own. This is impact under your rules, not probability.</p>
    {radar?.length?<div className="table-scroll"><table><thead><tr><th>Service</th><th>Affected</th><th>Unavailable</th><th>Degraded</th><th>Blast radius</th><th>Mandatory cascade?</th></tr></thead><tbody>{radar.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.affected}</td><td>{r.unavailable}</td><td>{r.degraded}</td><td>{r.blastRadius}%</td><td>{r.modeledSinglePoint?'Yes':'No'}</td></tr>)}</tbody></table></div>:<Empty>No criticality results yet.</Empty>}
   </section>}
   {page==='recovery'&&<section className="panel report"><div className="panel-head"><h2>Recovery planner</h2><Shield size={20}/></div><Results result={result} top={top}/></section>}
   {page==='history'&&<section className="panel report"><div className="panel-head"><h2>Simulation history</h2><Clock3 size={20}/></div><p>{demo?'In public sample mode, runs are held only on this page.':'Runs retain a snapshot of the topology, even after you edit the workspace.'}</p>
    {history.length?history.map(h=><article className="history-row" key={h.id}><div><strong>{h.topology.name}</strong><small>{new Date(h.createdAt).toLocaleString()} · {h.result.blastRadius}% affected</small></div><label className="check"><input type="checkbox" checked={runs.includes(h.id)} disabled={runs.length>=2&&!runs.includes(h.id)} onChange={()=>setRuns(r=>r.includes(h.id)?r.filter(i=>i!==h.id):[...r,h.id])}/> Inspect / compare</label><button className="icon" aria-label="Delete simulation" onClick={()=>{if(!window.confirm('Delete this simulation from history?'))return;job(async()=>{if(!demo)await getJson('/projects/'+project.id+'/runs/'+h.id,{method:'DELETE'});setHistory(prev=>prev.filter(x=>x.id!==h.id));setRuns(prev=>prev.filter(x=>x!==h.id))})}}><Trash2 size={16}/></button></article>):<Empty>No saved simulations for this workspace.</Empty>}
    {runSelected.length===2&&<p><b>Difference:</b> {(runSelected[0].result.blastRadius-runSelected[1].result.blastRadius).toFixed(1)} percentage points (newer minus older).</p>}
    {runSelected.map(h=><div className="history-details" key={h.id}><h3>{h.topology.name} · {new Date(h.createdAt).toLocaleString()}</h3><Results top={h.topology} result={h.result}/></div>)}
   </section>}
   {page==='lab'&&<section className="panel report"><div className="panel-head"><h2>Resilience lab</h2><GitCompareArrows size={20}/></div>
    <p>Capture a baseline, edit dependencies in Studio, then compare the same initial failures. Keep the selected failed service IDs in both versions.</p>
    <div className="inline-form"><button className="button" onClick={()=>{setBaseline(structuredClone(top));setCompare(null);setNotice('Baseline captured.')}}>Capture current topology</button><button className="button primary" disabled={!baseline||!roots.length||busy} onClick={()=>job(async()=>setCompare(await send('/compare',{baseline,candidate:top,failed:roots})))}>Compare <ArrowRight size={16}/></button></div>
    <p className="muted">Baseline: {baseline?baseline.name+' ('+baseline.services.length+' services)':'not captured'}. Initial failures: {roots.length?roots.map(label).join(', '):'select in Studio'}.</p>
    {compare&&<><div className="metrics lab-metrics"><Stat label="Baseline" value={compare.before.blastRadius+'%'}/><Stat label="Modified" value={compare.after.blastRadius+'%'}/><Stat label="Change" value={compare.delta+' pp'}/></div><p>{compare.before.affected} → {compare.after.affected} affected services. {compare.delta<0?'The modified topology contains this simulated failure better.':compare.delta>0?'The modified topology exposes a larger share of services.':'The modeled share affected is unchanged.'}</p></>}
   </section>}
  </>}
 </main></div>
}
