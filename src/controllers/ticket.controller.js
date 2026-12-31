import prisma from "../config/db.js"
import { createTicketSchema } from "../validators/ticket.validator.js";
import {calculateSLA} from "../utils/sla.js";
import { findLeastLoadedAgent } from "../services/assignment.service.js";
import { logActivity } from "../services/activity.service.js";
import { writeTranscation } from "../utils/transcation.js";
import {z} from "zod";
function scope(user){
    if(user.role==="ADMIN"){
        return {};
    }
    if(user.role==="AGENT"){
        return {assignedAgentId:user.id};
    }
    if(user.role==="CUSTOMER"){
        return {customerId:user.id};
    }
    return {id:{in:[]}};
}

export const createTicket= async (req,res)=>{
     
    const result=createTicketSchema.safeParse(req.body);
    if(!result.success){
        return res.status(400).json({
            message:"Validation Failed",
            errors:result.error.issues
        })
    }

    const {subject,description,priority}=result.data;

    const createdAt=new Date();
    const deadlines= calculateSLA(priority ,createdAt);
    const ticket= await writeTranscation(async (tx)=>{
        const assignedAgentId=await findLeastLoadedAgent(tx);
        const newTicket=await tx.ticket.create({
            data:{
                subject,
                description,
                priority,
                customerId: req.user.id,
                assignedAgentId,
                createdAt,
                ...deadlines
            }
        });
       await logActivity(tx,newTicket.id,req.user.id,"TICKET_CREATED");
       if(assignedAgentId){
            await logActivity(
                tx,newTicket.id,null,"ASSIGNED",
                {
                    newValue:assignedAgentId
                }
            );
       }
       return newTicket;
    });
    return res.status(201).json({
        message:"Ticket Created Successfully",
        ticket
    })

};
function sla(due,done){
    if(done){
        return done<=due?"MET":"LATE";
    }
    const left=due-Date.now();
    if(left<0)return "OVERDUE";
    if(left<=3600000)return "DUE SOON";
}

export const getTickets=async(req,res)=>{
    const tickets=await prisma.ticket.findMany({
        where:scope(req.user),
        orderBy:{
            createdAt:"desc"
        },
        include:{
            customer:{
                select:{name:true}
            },
            assignedAgent:{
                select:{name:true}
                },
            comments:{
                orderBy:{createdAt:"asc"},
                include:{
                    author:{
                        select:{name:true}
                    }
                
            }
        },
        activities:{
            orderBy:{createdAt:"desc"},
            take:5
        }
    }
    });
    const result=tickets.map(ticket=>({
        ...ticket,
        responseSLA:sla(ticket.firstResponseDueAt,ticket.firstRespondedAt),
        responseSLA:sla(ticket.resolutionDueAt,ticket.resolvedAt)
    }));
    return res.json({tickets:result});
}

const actionSchema=z.union([
    z.object({
        action:z.literal("REPLY"),
        content:z.string().trim().min(1).max(3000)
    }),
    z.object({
        action:z.enum(["RESOLVE","CLOSE"])
    })
]);

async function applyAction(tx,user,id,{action,content}){
    const t=await tx.ticket.findFirst({
        where:{
            id,
            ...scope(user)
        }
    });
    if(!t)return [404,"Ticket not found"];
    const staff=["AGENT","ADMIN"].includes(user.role);
    const now =new Date();
    let status;
    const changes={};  

    if(action==="REPLY"){
        if(!["OPEN","IN_PROGRESS"].includes(t.status)){
            return [409,"Conversation closed"];
        }
    
        const comment =await tx.comment.create({
        data:{
            ticketId:id,
            authorId:user.id,
            content,
            createdAt:now
        }
        });
        await logActivity(
           tx,id,user.id,"COMMENT_ADDED",
           {targetCommentId:comment.id}
        );
        if(!staff || t.firstRespondedAt){
            return [201,"Reply added"];
        }
        status="IN_PROGRESS";
        changes.firstRespondedAt=now;
    }

    else if(action==="RESOLVE"){
        if(!staff){
            return [403,"Staff only"];
        }
        if(t.status!=="IN_PROGRESS" || !t.firstRespondedAt){
            return [409,"A staff reply is required before resolution"];
        }
        status="RESOLVED";
        changes.resolvedAt=now;
    }

    else if(action=="CLOSE"){
        if(user.role==="AGENT"){
            return [403,"Customer or admin only"];
        }
        if(t.status!=="RESOLVED"){
            return [409,"Resolve the ticket first"];
        }
        status="CLOSED";
    }
    else{
        return [400,"Invalid action"];
    }

    await tx.ticket.update({
        where:{id},
        data:{
            status,
            ...changes
        }
    });
    await logActivity(
        tx,id,user.id,"STATUS_CHANGED",
        {
            oldValue:t.status,
            newValue:status
        }
    );
    return [
        action==="REPLY"?201:200,"Ticket updated"
    ];
}

export const ticketAction=async(req,res)=>{
    const result=actionSchema.safeParse(req.body);
    const id=req.params.id;
    if(!result.success || !z.string().uuid().safeParse(id).success){
        return res.status(400).json({
            message:"Invalid request"
        });
    }
    const [code,message]=await writeTranscation(
        tx=>applyAction(tx,req.user,id,result.data)
    );
}