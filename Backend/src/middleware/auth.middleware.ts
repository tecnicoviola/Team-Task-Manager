import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config";

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const authHeader  = req.headers.authorization;

    if(!authHeader){
        return res.status(401).json({
            message : "Authorization header is missing"
        })
    }

    const parts = authHeader.split(" ");

    if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.status(401).json({ message: "Invalid token format" });
    }

    const token = parts[1];
    if (!token) {
        return res.status(401).json({
            message: "Token is missing"
        });
    }
    
    try{
        const decoded = jwt.verify(token, JWT_SECRET) as { userId : string };
        
        (req as any).user = {
            userId : decoded.userId
        };

        next();

    } catch(err){
        return res.status(401).json({
            message : "Invalid or expired token"
        });
    }
}