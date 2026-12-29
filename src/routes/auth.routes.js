import express from "express"
import {register,login,me,logout} from "../controllers/auth.controller.js";
import {authenticate,authorise} from "../middleware/auth.middleware.js"
import { authLimiter } from "../middleware/rateLimit.middleware.js";
const router=express.Router();


//call the register endpoint
router.post("/register",authLimiter,register);

//call the login endpoint
router.post("/login",authLimiter,login);

//check urself
router.get("/me",authenticate,me);

//logout
router.post("/logout",logout);


export default router;
