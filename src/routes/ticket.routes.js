import express from "express";
import {createTicket,getTickets,ticketAction} from "../controllers/ticket.controller.js";
import {authenticate,authorise} from "../middleware/auth.middleware.js";

const router=express.Router();

//authenticate
router.post("/",authenticate,authorise("CUSTOMER"),createTicket);

router.get("/",authenticate,getTickets);
router.post("/:id/actions",authenticate,ticketAction);
export default router;