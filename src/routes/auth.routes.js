import express from "express"
import {register,login} from "../controllers/auth.controller.js";
const router=express.Router();

//call the register endpoint
router.post("/register",register);

//call the login endpoint
router.post("/login",login);
export default router;