export const logActivity=async(
    tx,
    ticketId,
    actorId,
    action,
    details={}
)=>{
    return tx.ticketActivity.create({
        data:{
            ticketId,
            actorId,
            action,
            ...details
        }
    })
}