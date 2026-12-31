import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import ticketRoutes from "./routes/ticket.routes.js";
const app=express();
app.use(cookieParser());
app.use(express.json());

app.get("/api/health",(req,res)=>{
    res.json({
        
        "status":"running"
})
})


app.use("/api/tickets",ticketRoutes);

app.use("/api/auth",authRoutes);

app.use(express.static("client/dist"));

//Error handling middleware
app.use((req,res)=>{
    return res.status(404).json({
        message:"Route not found"
    })
});
//Error handling
app.use((err,req,res,next)=>{
    console.error(err);
    res.status(500).json({"message":"Internal Server Error"})
});

//ticket route

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
    });
}

export default app;