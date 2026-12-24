import { Router } from "express";
import { userroute } from "./userRoutes";
import { chatRoute } from "./chatRoutes";

export const route = Router()

route.use('/user',userroute)
route.use('/chat',chatRoute)

route.use('/health',(req,res)=>{
    res.status(200).json({message:"ok"})
})

route.get('/',(req,res)=>{
    res.status(200).json({
        message:"Hello from the server"
    })
})