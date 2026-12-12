import bcrypt from "bcryptjs"
import prisma from "../config/db.js"
import jwt from "jsonwebtoken";
//creation of asynchronous controller

export const register=async (req,res)=>{
    const {name,email,password}=req.body;

    //registration logic
    if(!name || !email || !password){
        return res.status(400).json({
            message:"All fields are required"
        });
            
        }

    const existingUser=await prisma.user.findUnique({
        where:{email}
    });
    if(existingUser){
        return res.status(409).json({
            message:"Email already registered"
        });
    }
    const passwordHash=await bcrypt.hash(password,12);
    await prisma.user.create({
        data:{
            name,
            email,
            passwordHash
        }
    });

          return res.status(201).json({
            message:"User registered Successfully"
        })
}

//Login User

export const login=async(req,res)=>{
    const {email,password}=req.body;

    if( !email || !password){
        return res.status(400).json({
            message:"All fields are required"
        });
            
        }
    const checkUser=await prisma.user.findUnique({
        where:{email}
    });
   if (!checkUser) {
    return res.status(401).json({
        message: "Invalid Credentials"
    });
}
    const isMatch=await bcrypt.compare(
        password,checkUser.passwordHash
    );
     if(!isMatch){
        return res.status(401).json({
            message:"Invalid Credentials"
        }) 
    }
    if (!checkUser.isActive) {
    return res.status(403).json({
        message: "Account is deactivated"
    });
    }
    //assign json token to user 
    const token=jwt.sign(
        {userId:checkUser.id},
        process.env.JWT_SECRET,
        {expiresIn:"1d"}
    );
    res.cookie("token",token,{
        httpOnly:true,
        secure:process.env.NODE_ENV==="production",
        sameSite:"lax",
        maxAge:24*60*60*1000
    });
    return res.status(200).json({
        message:"Login Successful",
        user:{
            id:checkUser.id,
            name:checkUser.name,
            role:checkUser.role
        }
    })
    
};

//authenticate user details
export const me=(req,res)=>{
        
    return res.status(200).json({
        user:req.user
    })
};