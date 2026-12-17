import mongoose from 'mongoose'
import { createApp } from './app.js'
import { createStore } from './store.js'

const host=process.env.HOST??'127.0.0.1'
const port=Number(process.env.PORT??4030)
const publicDemo=process.env.PUBLIC_DEMO==='true'
if(!Number.isInteger(port)||port<1024||port>65535) throw new Error('Invalid PORT.')
if(!publicDemo&&!['127.0.0.1','::1','localhost'].includes(host)) throw new Error('Writable workspace mode must bind to loopback.')
const db=publicDemo?null:await mongoose.createConnection(process.env.MONGODB_URI??'mongodb://127.0.0.1:27029/blastradius',{serverSelectionTimeoutMS:5000}).asPromise().catch(()=>{
 console.error('MongoDB unavailable. Start the local Compose mongo service or set MONGODB_URI.'); process.exit(1)
})
const app=createApp(db?createStore(db):null,{publicDemo,serveWeb:true,ready:()=>!db||db.readyState===1})
const server=app.listen(port,host,()=>console.log('BlastRadius listening on http://'+host+':'+port+(publicDemo?' (stateless sample mode)':'')))
server.on('error',err=>{console.error('HTTP server could not start:',err.code??err.name); process.exitCode=1; void db?.close()})
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{
 server.close(async()=>{await db?.close();process.exit(0)})
 setTimeout(()=>process.exit(1),8000).unref()
})
