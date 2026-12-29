import {z} from 'zod';

export const createTicketSchema=z.object({
    subject:z.string().trim().min(5).max(200),
    description:z.string().trim().min(10).max(5000),
    priority:z.enum(["LOW","MEDIUM","HIGH"]).default("MEDIUM")
})
