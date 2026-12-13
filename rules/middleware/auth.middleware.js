export const authenticate = (req,res,next)=>req.user ? next() : res.status(401).json({error:"Sign in required"});
