const SLA_POLICY={
    HIGH:{response:1,resolution:8},
    MEDIUM:{response:4,resolution:24},
    LOW:{response:8,resolution:48}
};


export const calculateSLA=(priority,createdAt=new Date())=>{
    const policy=SLA_POLICY[priority];

    //calc firstResponseDueAt
    const firstResponseDueAt=new Date(
        createdAt.getTime()+policy.response*60*60*1000
    );

    //calc resolutionDueAt
    const resolutionDueAt=new Date(
        createdAt.getTime()+policy.resolution*60*60*1000
    );

    return {
        firstResponseDueAt,
        resolutionDueAt
    }
}