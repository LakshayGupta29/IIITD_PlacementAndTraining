import './env.js';
import {Buffer} from 'buffer';
import admin from './routes/admin.route.js';
import duties from './routes/duty.route.js';
import students from './routes/student.route.js';
import {createPlacementDb} from './placement/db.js';
import {createMailer} from './placement/notify.js';
import {ADMIN_ROLES,requireRoles,loadActor} from './placement/auth.js';
import {closeDueAttendance} from './placement/services/attendanceClose.js';
import {ApiError} from './placement/http.js';
import { studentRoutes } from './placement/routes/students.js';
import { resumeRoutes } from './placement/routes/resumes.js';
import { jobRoutes } from './placement/routes/jobs.js';
import { tabularRoutes } from './placement/routes/tabular.js';
import { applicationRoutes } from './placement/routes/applications.js';
import { roundRoutes } from './placement/routes/rounds.js';
import { notificationRoutes } from './placement/routes/notifications.js';
import { offerRoutes } from './placement/routes/offers.js';
import { adminRoutes } from './placement/routes/admin.js';
import { penaltyRoutes } from './placement/routes/penalties.js';
import { cgpaRoutes } from './placement/routes/cgpa.js';
import { cycleRoutes } from './placement/routes/cycles.js';
import { statisticsRoutes } from './placement/routes/statistics.js';
globalThis.Buffer=Buffer;
const db=createPlacementDb();
const config={storageDir:'storage',resumeMaxBytes:2097152,resumeMaxPerStudent:5,jobAttachmentMaxBytes:10485760};
const mailer=createMailer(db,process.env.SMTP_HOST?{}:null);
const findAdminEmails=async()=> (await db.all("SELECT email FROM users WHERE role='admin' AND email IS NOT NULL")).map(x=>x.email);
const actor=loadActor(db,id=>db.one('SELECT id,email,role FROM users WHERE id=?',[id]));
const endpoints=[];
function mount(prefix,router,...guards){
 for(const r of router.routes){
  const path=(prefix+r.path).replaceAll('//','/').replace(/\/$/,'');
  endpoints.push({...r,path,parts:path.split('/'),steps:[...guards,...r.steps]});
 }
}
mount('/api/admin',admin);mount('/api/duties',duties);mount('/api/students',students);
const me={routes:[{method:'GET',path:'/me',steps:[(req,res)=>res.json({user:req.user})]}]};
mount('/api/placement',me,actor);
mount('/api/placement/students',studentRoutes(db),actor,requireRoles(...ADMIN_ROLES));
mount('/api/placement/resumes',resumeRoutes(db, config),actor);
mount('/api/placement/jobs',jobRoutes(db, config, mailer, findAdminEmails),actor);
mount('/api/placement/offers',offerRoutes(db, mailer),actor);
mount('/api/placement/notifications',notificationRoutes(db),actor);
mount('/api/placement/penalties',penaltyRoutes(db, mailer, findAdminEmails),actor);
mount('/api/placement/cgpa',cgpaRoutes(db),actor);
mount('/api/placement/tabular',tabularRoutes(),actor);
mount('/api/placement/cycles',cycleRoutes(db),actor);
mount('/api/placement/statistics',statisticsRoutes(db),actor,requireRoles(...ADMIN_ROLES));
mount('/api/placement/admin',adminRoutes(db),actor,requireRoles(...ADMIN_ROLES));
mount('/api/placement/',applicationRoutes(db),actor);
mount('/api/placement/',roundRoutes(db, config, mailer),actor);
// Literal routes must take precedence over dynamic IDs (bulk-update versus :id).
endpoints.sort((a,b)=>a.path.split(':').length-b.path.split(':').length);
export function inventory(){return JSON.stringify(endpoints.map(e=>e.method+' '+e.path))}
async function dispatch(req){
 if(req.task==='close')return closeDueAttendance(db);

 const parts=req.path.replace(/\/$/,'').split('/');
 const match=endpoints.find(r=>r.method===req.method&&r.parts.length===parts.length&&r.parts.every((v,i)=>v.startsWith(':')||v===parts[i]));
 if(!match)return {status:404,body:{error:'Not found'}};
 req.params={};
 match.parts.forEach((v,i)=>{if(v.startsWith(':'))req.params[v.slice(1)]=parts[i]});
 const out={status:200,headers:{}};
 const res={status(n){out.status=n;return this},setHeader(k,v){out.headers[k]=v},json(obj){out.body=obj},
 send(buf){out.binary=buf.toString('base64')},sendFile(path){out.file=path}};
 for(const step of match.steps){
   let advance=false;
   await step(req,res,err=>{if(err)throw err;advance=true});
   if(!advance)break;
 }
 if(!('body' in out||out.file||out.binary))throw Error('Missing response');
 return out;
}
export function invoke(json){
 globalThis.result=null;
 dispatch(JSON.parse(json)).then(r=>{globalThis.result=JSON.stringify(r??{})}).catch(e=>{
   if(e instanceof ApiError)globalThis.result=JSON.stringify({status:e.status,body:{error:e.message,...e.extra}});
   else {host.failure(String(e.stack||e).split('\n').slice(1,4).join(' ').slice(0,240));globalThis.result=JSON.stringify({status:500,body:{error:'Internal server error'}})}
 });
}
