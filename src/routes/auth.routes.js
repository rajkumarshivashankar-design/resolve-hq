import express from "express"
import {register} from "../controllers/auth.controller.js";
const router=express.Router();

//call the register endpoint
router.post("/register",register);
export default router;