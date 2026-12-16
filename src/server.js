import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";

const app=express();
app.use(cookieParser());
app.use(express.json());
import authRoutes from "./routes/auth.routes.js";
app.get("/",(req,res)=>{
    res.json({
        "message":"Welcome to ResolveHQ APi",
        "status":"running"
})
})
app.post("/test",(req,res)=>{
    const {name,role}=req.body;
    res.status(201).json({"message": "recieved"});
})
app.use("/api/auth",authRoutes);
//Error handling
app.use((err,req,res,next)=>{
    console.error(err);
    res.status(500).json({"message":"Internal Server Error"})
});
const PORT=process.env.PORT || 5000;
app.listen(PORT,()=>{
    console.log("ResolveHq server running on the port");
});