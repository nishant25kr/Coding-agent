import { Router, type Request, type Response } from "express";
import { DeleteProject, GetDetails, GetMessages, GoogleSignIn, SignIn, SignUp } from "../controllers/userControllers";
import { middleware } from "../middleware";

export const userroute = Router()

userroute.post('/signup',SignUp)

userroute.post('/signin',SignIn)

userroute.get('/details', middleware, GetDetails)
userroute.get('/projects/:projectId/messages', middleware, GetMessages)

userroute.post('/google', GoogleSignIn)

userroute.delete('/project/:projectId',middleware, DeleteProject)






