import test from 'node:test';
import assert from 'node:assert/strict';
import {startApp} from './helpers.js';
import {randomUUID} from 'node:crypto';

async function request(h,token,method,path,body){
 const res=await fetch(h.base+'/api/'+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 return {status:res.status,body:await res.json().catch(()=>null)};
}
test('core: login, invitation, password rotation and activation session isolation',async()=>{
 const h=await startApp(),admin=await h.addAuthUser('admin@iiitd.test','admin');
 const record={email:'new@example.test',roll_number:'T101',name:'Test Student',program:'BTech',branch:'CSE',batch:'2027',cgpa:'8',backlogs:'0',eligible_for_placement:'yes'};
 const registration=await request(h,admin,'POST','admin/students/register',record);
 assert.equal(registration.status,201,registration.body?.message);
 assert.equal(registration.body.data.students[0].temporary_password,undefined);
 assert.equal(registration.body.data.students[0].invitation_sent,true);
 const password=h.sent.find(m=>m.to.includes(record.email)).text.match(/Temporary password: (\S+)/)[1];
 const login=async p=>request(h,null,'POST','auth/login',{email:record.email,password:p});
 const first=(await login(password)).body.data.token,second=(await login(password)).body.data.token;
 assert.equal((await request(h,first,'GET','students/me')).status,403);
 const pw='Aa1!'+randomUUID();
 assert.equal((await request(h,first,'POST','auth/change-password',{newPassword:pw,confirmPassword:pw})).status,200);
 assert.equal((await request(h,first,'GET','students/me')).status,200);
 assert.equal((await request(h,second,'GET','students/me')).status,401);
 assert.equal((await login(password)).status,401);
 assert.equal((await login(pw)).status,200);
});
test('core: grouped duties, personal progress, role revocation and read audit',async()=>{
 const h=await startApp();
 const scp=await h.addStudent({roll:'SC1',name:'Coordinator',role:'scp'});
 const member=await h.addStudent({roll:'PC1',name:'Committee',role:'placecom'});
 const result=await request(h,scp.token,'POST','duties',{companyName:'Example',dutyType:'PPT',dutyDate:'2027-01-01',assignments:[{studentId:member.id,shift:'shift1'},{studentId:scp.id,shift:'shift2'}]});
 assert.equal(result.status,201,result.body?.message);
 const [one,two]=result.body.data;
 assert.equal(one.duty_group_id,two.duty_group_id);
 assert.equal((await request(h,member.token,'GET','duties/my')).status,200);
 const edited=await request(h,member.token,'PATCH','duties/'+one.id,{totalDutyHours:2,attendanceSubmitted:true});
 assert.equal(edited.status,200,edited.body?.message);
 assert.equal((await request(h,member.token,'PATCH','duties/'+one.id+'/complete',{})).status,200);
 await h.db.run("update users set role='student' where email=?",[scp.email]);
 assert.equal((await request(h,scp.token,'GET','duties/all')).status,403);
 assert.equal((await request(h,scp.token,'GET','placement/rounds')).status,403);
 const events=await h.db.all("select event,status from access_events where resource='/api/duties/my' order by id");
 assert.deepEqual(events.map(e=>e.event),['request','release','completed']);
});
test('core: directory, cache isolation and privileged audit access', async()=>{
 const h=await startApp(),root=await h.addAuthUser('root@example.test','super_admin');
 const u=await h.addStudent({roll:'A1',name:'Ada'});
 for(const path of ['admin/admins','admin/students/search?q=Ada','placement/admin/access-events','placement/jobs/meta','placement/jobs/meta']){
   assert.equal((await request(h,root,'GET',path)).status,200,path);
   assert.equal((await request(h,u.token,'GET',path)).status,403,path);
 }
 assert.equal((await h.db.all("select id from access_events where resource='/api/placement/jobs/meta' and event='release'")).length,2);
});

test('all private endpoint mappings reject anonymous requests',async()=>{
 const h=await startApp();
 const {readFileSync}=await import('node:fs');
 const routes=readFileSync('src/main/resources/routes.txt','utf8').trim().split('\n');
 assert.equal(new Set(routes).size,107);
 for(const route of routes){
   const [method,path]=route.split(' ');
   if(path==='/api/health'||path==='/api/auth/login')continue;
   const result=await fetch(h.base+path.replace(/:\w+/g,'1'),{method});
   assert.equal(result.status,401,route);
   await result.text();
 }
});

test('simultaneous uploads stop at five, duplicate submissions commit once, owner views are logged',async()=>{
 const {PDF}=await import('./helpers.js');
 const h=await startApp(),admin=await h.addAuthUser('admin@iiitd.test','admin');
 const student=await h.addStudent({roll:'A2',name:'Synthetic User'});
 const token=student.token;
 const uploads=await Promise.all(Array.from({length:7},()=>h.call('POST','/resumes',{token,form:PDF()})));
 assert.deepEqual(uploads.map(x=>x.status).sort(),[201,201,201,201,201,409,409]);
 const resumeId=uploads.find(x=>x.status===201).body.id;
 const job=await h.call('POST','/jobs',{token:admin,body:{title:'Intern',companyName:'A',rounds:[{name:'PPT'}]}});
 assert.equal(job.status,201);
 const prefix='/jobs/'+job.body.id;
 await h.call('PATCH',prefix,{token:admin,body:{status:'open'}});
 const apply=()=>h.call('POST',prefix+'/apply',{token,body:{resumeId}});
 const attempts=await Promise.all([apply(),apply(),apply()]);
 assert.deepEqual(attempts.map(x=>x.status).sort(),[201,409,409]);
 assert.equal((await h.db.one('select count(*) as n from application_rounds')).n,1);
 const path='/resumes/'+resumeId+'/file';
 assert.equal((await h.call('GET',path,{token})).status,200);
 assert.equal((await h.db.one("select count(*) as n from access_events where event='release' and resource=?",['/api/placement'+path])).n,1);
});

test('background delivery claims one notification and the configured retention job anonymizes only stale profiles', async()=>{
 const h=await startApp();
 const student=await h.addStudent({roll:'S017',name:'Student'});
 const old=await h.addStudent({roll:'S018',name:'Inactive'});
 await h.db.run("insert into placement_notifications(id,student_id,subject,body,created_at) values(?,?, 'Mail fixture','Sample',now())",[randomUUID(),student.id]);
 await h.db.run("update students set status='inactive',inactive_since=now()-interval '13 months' where id=?",[old.id]);
 for(let i=0;i<50;i++){
  const mail=await h.db.one('select status from placement_notifications where student_id=?',[student.id]);
  const purged=await h.db.one('select purged_at from students where id=?',[old.id]);
  if(mail.status==='sent'&&purged.purged_at)break;
  await new Promise(r=>setTimeout(r,300));
 }
 assert.equal(h.sent.filter(m=>m.subject==='Mail fixture').length,1);
 assert.equal((await h.db.one('select status from placement_notifications where student_id=?',[student.id])).status,'sent');
 assert.equal((await h.db.one('select name from students where id=?',[old.id])).name,'Removed student');
 assert.equal((await h.db.one('select name from students where id=?',[student.id])).name,'Student');
 assert.equal((await request(h,old.token,'GET','students/me')).status,401);
});
