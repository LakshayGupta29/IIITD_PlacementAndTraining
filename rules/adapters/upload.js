import {ApiError} from '../placement/http.js';
function upload({storage,limits}){
 const bind=(name,count,many)=>async(req,res,next)=>{
  const input=req.uploads;
  if(input.length>count||input.some(f=>f.fieldname!==name)) throw new ApiError(400,'Unexpected upload');
  if(input.some(f=>f.size>limits.fileSize)) throw new ApiError(413,'File is too large');
  for(const f of input){
   if(storage.destination){
    storage.filename(req,f,(err,n)=>{if(err)throw err;f.filename=n});
    f.path=storage.destination+'/'+f.filename;
    host.store(f.index,f.path);
   } else f.buffer=Buffer.from(host.bytes(f.index),'base64');
  }
  if(many)req.files=input;else req.file=input[0];
  return next();
 };
 return {single:n=>bind(n,1,false),array:(n,c)=>bind(n,c,true)};
}
upload.memoryStorage=()=>({});
upload.diskStorage=cfg=>cfg;
export default upload;
