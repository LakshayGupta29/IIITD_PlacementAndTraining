export const crypto={
 randomUUID:()=>host.uuid(),randomInt:n=>host.randomInt(n),
 randomBytes:n=>Buffer.from(host.random(n),'base64'),
 createHmac:(algo,key)=>({update:msg=>({digest:()=>host.hmac(key,msg)})}),
 timingSafeEqual:(a,b)=>host.equal(a.toString('hex'),b.toString('hex'))
};
const join=(...parts)=>parts.filter(Boolean).join('/');
export const path={resolve:join,join,basename:s=>s.split(/[\\/]/).pop(),extname:s=>s.match(/\.[^.]*$/)?.[0]||''};
export const fs={mkdirSync(){},existsSync:p=>host.exists(p),unlinkSync:p=>host.remove(p),
 promises:{unlink:async p=>host.remove(p),open:async p=>({read:async buf=>Buffer.from(host.prefix(p),'base64').copy(buf),close(){}})}};
export const zlib={inflateRawSync:(bytes,o)=>Buffer.from(host.inflate(bytes.toString('base64'),o.maxOutputLength),'base64')};
export const bcrypt={hash:async password=>host.hash(password)};
export const nodemailer={createTransport:()=>({sendMail:async m=>{
 const parts=(m.attachments||[]).map(a=>({name:a.filename,data:a.content.toString('base64')}));
 host.mail(m.to,m.subject,m.text,JSON.stringify(parts));
}})};
