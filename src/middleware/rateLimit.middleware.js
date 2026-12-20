import {rateLimit} from 'express-rate-limit'

export const authLimiter=rateLimit({
    windowMs:15*60*1000,
    limit:20,
    message:{
        message:"Too many attempts.Try again later"
    }
})