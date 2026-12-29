import prisma from "../config/db.js"
import { setTimeout as sleep } from "node:timers/promises"

export const writeTranscation=async(operation)=>{
    for(let attempt=0;attempt<4;attempt++){
        try{
            return await prisma.$transaction(operation,{
                isolationLevel:"Serializable"
            });
        }
        catch(error){
            if(error.code!=="P2034"){
                throw error;
            }
            if(attempt===3){
                const err=new Error("Please retry");
                err.status=503;
                throw err;
            }
            await sleep(25*2**attempt+Math.random()*25);
        }
    }
}
