import { UserModel } from "../db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config";
import { z } from "zod";
import { signupSchema, loginSchema } from "../schemas/auth.schema";
import { Request, Response } from "express";

export const signup = async(req:Request, res:Response) => {

    const parsed = signupSchema.safeParse(req.body);
    
    if(!parsed.success){
        return res.status(400).json({
            error: z.flattenError(parsed.error)
        })
    }

    const { name, email, password } = parsed.data; 

    try{
        const existing = await UserModel.findOne({ email });
    
        if (existing) {
            return res.status(409).json({ 
                message: "User already exists" 
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await UserModel.create({
            name, 
            email, 
            password : hashedPassword
        })
        res.status(201).json({
            message: "Signed Up!"
        });
    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};

export const login = async(req:Request, res:Response) => {

    const parsed = loginSchema.safeParse(req.body);

    if(!parsed.success){
        return res.status(400).json({
            error: z.flattenError(parsed.error)
        })
    }

    const { email, password } = parsed.data;
    
    try{        
        const user = await UserModel.findOne({
            email
        });

        if(!user){
            return res.status(401).json({
                message : "Invalid credentials"
            })
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if(!isMatch){
            return res.status(401).json({
                message : "Invalid credentials"
            });
        }

        const token = jwt.sign(
            { userId : user._id }, 
            JWT_SECRET,
            { expiresIn : "7d" } 
        );

        return res.json({
            message : "Logged In!",
            token,
            user: {
                id: user._id,
                email: user.email,
                name: user.name
            }
        });
    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};