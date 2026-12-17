import mongoose from 'mongoose'
const {Schema}=mongoose
const topology = new Schema({
 name:{type:String,required:true}, services:{type:[Schema.Types.Mixed],required:true},
 edges:{type:[Schema.Types.Mixed],required:true}, revision:{type:Number,default:0},
},{timestamps:true,versionKey:false})
const simulation = new Schema({
 projectId:{type:Schema.Types.ObjectId,required:true,index:true},
 topology:{type:Schema.Types.Mixed,required:true}, result:{type:Schema.Types.Mixed,required:true},
},{timestamps:true,versionKey:false})
simulation.index({projectId:1,createdAt:-1})
export function createStore(conn) {
 const Project=conn.model('Project',topology), Simulation=conn.model('Simulation',simulation)
 const display=({_id,...rest})=>({id:String(_id),...rest})
 return {
  async list(){return (await Project.find({}).sort({updatedAt:-1,_id:1}).limit(100).lean()).map(display)},
  async get(id){const p=await Project.findById(id).lean();return p?display(p):null},
  async create(data){return display((await Project.create(data)).toObject())},
  async replace(id,revision,data){const p=await Project.findOneAndUpdate({_id:id,revision},{$set:data,$inc:{revision:1}},{returnDocument:'after'}).lean();return p?display(p):null},
  async record(projectId, topology, result){return display((await Simulation.create({projectId,topology,result})).toObject())},
  async history(projectId){return (await Simulation.find({projectId}).sort({createdAt:-1,_id:-1}).limit(50).lean()).map(display)},
  async removeRun(projectId,id){return Boolean(await Simulation.findOneAndDelete({_id:id,projectId}).lean())},
 }
}
