import jwt from "jsonwebtoken"
import type { NextFunction, Request, Response } from "express";
import { JWT_SECERET } from "./config";

export const middleware = (req:Request,res: Response,next: NextFunction) => {
    const token = req.headers.authorization?.split(" ")[1]

    if(!token){
        return res.status(411).json({
            message:"Token required"
        })
    }

    try {
        const user = jwt.verify(token,JWT_SECERET);

        (req as any).user = user;

        next()
    } catch (error:any) {
        console.log(error.message)
        return res.status(411).json({
            message:"Unauthorized"
        })       
    }
}