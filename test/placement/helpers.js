// Integration tests exclusively target a disposable, loopback PostgreSQL instance.
import pg from 'pg';
import bcrypt from 'bcryptjs';
import {SMTPServer} from 'smtp-server';
import {simpleParser} from 'mailparser';
import {after} from 'node:test';
import {randomUUID} from 'node:crypto';
import {nowSql} from '../../rules/placement/util.js';
const base='http://127.0.0.1:18080';
pg.types.setTypeParser(20,Number);
pg.types.setTypeParser(1114,v=>v);
const pool=new pg.Pool({host:'127.0.0.1',database:'anthropod_test',options:'-c search_path=anthropod_students,anthropod_auth,pg_catalog'});
let sent=[],smtp;
after(async()=>{await pool.end();smtp?.close()});
export async function startApp(){
 if(process.env.DISPOSABLE_TEST_DB!=='yes')throw Error('Refusing to clear fixtures without DISPOSABLE_TEST_DB=yes');
 if(!smtp){
  smtp=new SMTPServer({disabledCommands:['STARTTLS'],allowInsecureAuth:true,onAuth(a,s,cb){cb(null,{user:'testing'})},onData(stream,session,cb){
    simpleParser(stream).then(m=>{sent.push({...m,to:m.to.value.map(t=>t.address)});cb()}).catch(cb)
  }});
  await new Promise(resolve=>smtp.listen(25252,'127.0.0.1',resolve));
 }
 sent=[];
 const tables=(await pool.query("select tablename from pg_tables where schemaname='anthropod_students'")).rows;
 await pool.query("truncate users,access_events,"+tables.map(t=>pg.escapeIdentifier(t.tablename)).join(',')+" restart identity");
 const query=(sql,args=[])=>{let i=0;return pool.query(sql.replace(/\?/g,()=>'$'+(++i)),args)};
 const db={all:async(...a)=>(await query(...a)).rows,one:async(...a)=>(await query(...a)).rows[0],run:query};
 const addAuthUser=async(email,role)=>{
   const password=randomUUID();
   await query("insert into users(email,role,password_hash,activated_at) values(?,?,?,now())",[email,role,bcrypt.hashSync(password,5)]);
   const res=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
   if(!res.ok)throw Error('Login failed '+res.status);
   return (await res.json()).data.token;
 };
  async function call(method, url, { token, body, form } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let payload;
    if (form) payload = form;
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(`${base}/api/placement${url}`, { method, headers, body: payload });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, body: json, text };
  }
  // Creates a student row plus the matching login (same email), as Anthropod does.
  async function addStudent({ roll, name, branch = 'CSE', cgpa = 8, batch = 2027, program = 'BTech', backlogs = 0, role = 'student', extra = {} }) {
    const email = `${roll.toLowerCase()}@iiitd.test`;
    await db.run(
      `INSERT INTO students (roll_number, name, email, batch, program, branch, cgpa, backlogs) VALUES (?,?,?,?,?,?,?,?)`,
      [roll, name, email, batch, program, branch, cgpa, backlogs]
    );
    const row = await db.one('SELECT id FROM students WHERE roll_number = ?', [roll]);
    if (extra.sql) await db.run(extra.sql, [row.id]);
    return { id: row.id, token: await addAuthUser(email, role), email };
  }

  return {
    db, call, addAuthUser, addStudent, nowSql, base, sent,
    stop:async()=>{} }; }
export const PDF = () => {
  const f = new FormData();
  f.append('file', new Blob([Buffer.from('%PDF-1.4\n%fake test pdf\n')], { type: 'application/pdf' }), 'cv.pdf');
  return f;
};
export const csv = (text) => {
  const f = new FormData();
  f.append('file', new Blob([text], { type: 'text/csv' }), 'x.csv');
  return f;
};
