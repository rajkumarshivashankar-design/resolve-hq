

export const findLeastLoadedAgent=async (tx)=>{
    const agents=await tx.user.findMany({
    where:{
          role:"AGENT",
          isActive:true,
    },
    select:{
             id:true,name:true,
             _count:{
                select:{
                    ticketsAssigned:{
                        where:{
                            status:{
                                in:["OPEN","IN_PROGRESS"]
                            }
                        }
                    }
                }
             }
    },
    orderBy:{
        id:"asc"
    }
});

    if(agents.length===0)return null;
    let leastLoadedAgent=agents[0];
    for(let i=1;i<agents.length;i++){
        if(agents[i]._count.ticketsAssigned<leastLoadedAgent._count.ticketsAssigned){
            leastLoadedAgent=agents[i];
        }
        else if (
    agents[i]._count.ticketsAssigned ===
    leastLoadedAgent._count.ticketsAssigned &&
    agents[i].id < leastLoadedAgent.id
) {
    leastLoadedAgent = agents[i];
}
    }
return leastLoadedAgent.id;
}