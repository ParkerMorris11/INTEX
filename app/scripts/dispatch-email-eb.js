'use strict';
// Invoked by the checked-in EB cron hook, never from a public route.
const {execFileSync,spawnSync}=require('child_process');
const path=require('path');
function environment(run=execFileSync) {
  const vars=JSON.parse(run('/opt/elasticbeanstalk/bin/get-config',['environment'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
  if(!vars||typeof vars!=='object'||Array.isArray(vars))throw new Error('Invalid runtime environment');
  const env={...process.env};
  for(const [key,value] of Object.entries(vars))if(/^[A-Za-z_][A-Za-z0-9_]*$/.test(key))env[key]=String(value);
  delete env.DB_SECRET_ARN;
  return env;
}
if(require.main===module) {
  try {
    const result=spawnSync(process.execPath,[path.join(__dirname,'dispatch-email.js'),'--limit','20'],{
      cwd:path.join(__dirname,'..'),env:environment(),stdio:'inherit',timeout:600000,
    });
    process.exitCode=result.status===0?0:1;
  }catch{console.error('[email-outbox] could not load runtime configuration');process.exitCode=1;}
}
module.exports={environment};
