// JDBC is synchronous. Callers retain their original Promise and transaction boundaries.
export async function querySql(client,sql,params=[]){
 const result=JSON.parse(host.sql(sql,JSON.stringify(params.map(v=>typeof v==='boolean'?Number(v):v))));
 if(result.error) throw Object.assign(new Error("Database operation failed"),{code:result.error});
 return result;
}
const execute=async(sql,args)=>{
 const r=await querySql(null,sql,args);
 return /^\s*select/i.test(sql)?[r.rows]:[{insertId:r.rows[0]?.id,affectedRows:r.rowCount}];
};
const connect=async()=>({query:async cmd=>host.transaction(cmd),release(){}});
export const pool={connect,end(){}};
export default {query:execute,execute,getConnection:async()=>({
 query:execute,execute,beginTransaction:()=>host.transaction('BEGIN'),
 commit:()=>host.transaction('COMMIT'),rollback:()=>host.transaction('ROLLBACK'),release(){}
})};
