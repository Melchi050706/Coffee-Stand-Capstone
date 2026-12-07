import jwt from 'jsonwebtoken';
export const auth=(roles)=>(req,res,next)=>{
  try{const u=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),process.env.JWT_SECRET);
    if(roles&&!roles.includes(u.role))return res.status(403).json({message:'Akses ditolak untuk peran ini.'});req.user=u;next();}
  catch{res.status(401).json({message:'Silakan login terlebih dahulu.'});}};
export const validate=(schema)=>(req,res,next)=>{const{error,value}=schema.validate(req.body,{abortEarly:false,stripUnknown:true});
  if(error)return res.status(400).json({message:error.details.map(d=>d.message).join('; ')});req.body=value;next();};
