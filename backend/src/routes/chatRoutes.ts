import { Router } from "express";
import { prompt } from "../controllers/chatController";
import { middleware } from "../middleware";

export const chatRoute = Router()

chatRoute.post('/prompt', middleware, prompt)