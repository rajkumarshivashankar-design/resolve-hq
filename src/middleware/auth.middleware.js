import jwt from "jsonwebtoken"
import prisma from "../config/db.js"

export const authenticate= async (req,res,next)=>{
    const token=req.cookies.token;
    if(!token){
       return res.status(401).json({
               "message":"Authentication required"
        })
    }
    let decoded;
    try{
     decoded=jwt.verify(
        token,
        process.env.JWT_SECRET,
        {algorithms:["HS256"]}
    )
   }catch{
     return res.status(401).json({
               "message":"Authentication required"
        })
   }
   if(typeof decoded?.userId !=="string"){
    return res.status(401).json({
        message:"Invalid token"
    });
   }
   const checkUser=await prisma.user.findUnique({
    where:{id:decoded.userId},
    select:{
        id:true,
        name:true,
        email:true,
        role:true,
        isActive:true
    }
   })
   if(!checkUser){
    return res.status(401).json({
        message:"User not found"
    })
   }
   if(!checkUser.isActive){
    return res.status(403).json({
        message:"Account is deactivated"
    })
   }
   req.user=checkUser;
   next();
}

//authorisation
export const authorise=(...allowedRoles)=>{
    return (req,res,next)=>{
        if(!req.user){//check if user is registered
            return res.status(401).json({
                message:"Authentication required"
            })
        }
        if(!allowedRoles.includes(req.user.role)){//check if user entered role mentined is in allowedRoles
            return res.status(403).json({
                message:"Access Denied"
            });
        }
    next();
    }
}