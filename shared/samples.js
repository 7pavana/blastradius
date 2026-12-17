const mk=(name, services, edges)=>({name,services:services.map(([id,name,type,x,y])=>({id,name,type,position:{x,y}})),
  edges:edges.map(([source,target,kind='mandatory'])=>({source,target,kind}))})
export const samples = {
  commerce:mk('E-commerce microservices',[
    ['store','Storefront','frontend',0,125],['gateway','API Gateway','gateway',240,125],['orders','Orders','backend',490,125],
    ['catalog','Catalog','backend',490,0],['payments','Payment provider','external',735,90],['db','Orders database','database',735,230],
    ['cache','Catalog cache','cache',735,-45],['notify','Notifications','queue',490,260],
  ],[['store','gateway'],['gateway','catalog','optional'],['gateway','orders'],['orders','payments'],['orders','db'],['catalog','cache','optional'],['orders','notify','optional']]),
  saas:mk('B2B SaaS workspace',[
    ['ui','Web workspace','frontend',0,130],['auth','Identity provider','external',485,0],['api','Workspace API','backend',240,130],
    ['store','Tenant database','database',485,120],['events','Activity queue','queue',485,245],['audit','Audit processor','backend',245,270],
  ],[['ui','api'],['api','auth'],['api','store'],['api','events','optional'],['audit','events']]),
  cloud:mk('Cloud-native workloads',[
    ['ingress','Ingress','gateway',0,130],['router','Service router','backend',220,130],['data','Data plane','backend',470,130],
    ['identity','Workload identity','backend',470,0],['registry','Artifact registry','external',710,70],
    ['telemetry','Telemetry queue','queue',470,260],['pipeline','Batch dispatcher','backend',710,220],
  ],[['ingress','router'],['router','data'],['data','identity'],['identity','data'],['identity','registry','optional'],['data','telemetry','optional'],['pipeline','telemetry']]),
}
