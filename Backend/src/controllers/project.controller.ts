import { Request, Response } from "express";
import { MembershipModel, ProjectModel, UserModel } from "../db";
import { addMemberSchema, removeMemberSchema } from "../schemas/project.schema";
import { z } from "zod";

export const createProject = async (req:Request, res:Response) => {
    const { name, description } = req.body;

    try{
        const existing = await ProjectModel.findOne({
            name
        });

        if(existing){
            return res.status(409).json({
                message : "Project with same name exists"
            });
        }

        const project = await ProjectModel.create({
            name, 
            description, 
            createdBy: (req as any).user.userId // comes from middleware
        });

        // When project is created, make creator as ADMIN

        await MembershipModel.create({
            userId: (req as any).user.userId, 
            projectId: project._id,
            role: "ADMIN"
        });

        return res.status(200).json({
            message : "Project created",
            project
        })

    } catch(err){ 
        res.status(500).json({
            message : "Something went wrong"
        });
    }
};

export const getProjects = async(req:Request, res:Response) => {
    try{
        // Get logged-in user's ID from auth middleware
        const userId = (req as any).user.userId;

        // Step 1: Find all ProjectMember entries for this user
        // This tells us: "Which projects is this user part of?"
        const membership = await MembershipModel.find({
            userId
        });

        // Step 2: Extract project IDs from those memberships
        // Each membership has a projectId → collect them into an array
        const projectIds = membership.map(m => m.projectId);

        // Step 3: Fetch actual project documents using those IDs
        // "$in" means: find all projects whose _id is in this list
        const projects = await ProjectModel.find({
            _id: { $in: projectIds }
        });

        return res.status(200).json({
            projects
        });

    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};

export const addMember = async(req:Request, res:Response) => {
    const { projectId } = req.params;
    const parsed = addMemberSchema.safeParse(req.body);

    if(!parsed.success){
        return res.status(400).json({
            error: z.flattenError(parsed.error)
        })
    }

    const { userId, role } = parsed.data;

    try{
        // 1. Does project exists? 
        const project = await ProjectModel.findById(
            projectId 
        )
        
        if(!project){
            return res.status(404).json({
                message : "Project not found"
            });
        }

        // 2. Is logged-in user an ADMIN? 
        const membership = await MembershipModel.findOne({
            userId : (req as any).user.userId,
            projectId
        })

        if(!membership || (membership as any).role != "ADMIN"){
            return res.status(403).json({
                message : "Not allowed"
            });
        }

        // 3. Member to add even exists?
        const member = await UserModel.findById(
            userId
        );

        if(!member){
            return res.status(404).json({
                message : "User does not exists"
            })
        }

        // 4. Is member already a part of project? 
        const existing = await MembershipModel.findOne({
            userId, 
            projectId
        })

        if(existing){
            return res.status(409).json({
                message : "User is already a member of project"
            });
        }

        // 5. Create a membership 
        await MembershipModel.create({
            userId, 
            projectId,
            role
        });

        return res.status(201).json({
            message: "Member added"
        });

    } catch(err){
        return res.status(500).json({
            message: "Something went wrong"
        });
    }
};

export const removeMember = async(req:Request, res:Response) => {
    const parsed = removeMemberSchema.safeParse(req.params);

    if(!parsed.success){
        return res.status(400).json({
            error : z.flattenError(parsed.error)
        });
    }

    const { projectId, userId } = parsed.data;

    try{
        // 1. Does project to be deleted exists? 
        const project = await ProjectModel.findById(
            projectId
        );

        if(!project){
            return res.status(404).json({
                message : "Project not found"
            });
        }

        // 2. Does the user deleting a member of project? AND is the user an Admin? 
        const membership = await MembershipModel.findOne({
            userId : (req as any).user.userId,
            projectId
        });

        // if(!membership && (membership as any).role !== "ADMIN"){
            if (!membership || membership.role !== "ADMIN"){
            return res.status(403).json({
                message : "Not Authorized"
            });
        }

        // 3. Prevent self removal  
        if(userId == (req as any).user.userId){
            return res.status(400).json({
                message : "Admin cannot remove themselves"
            });
        }

        // 4. Check if member to be removed exists
        const existing = await MembershipModel.findOne({
            userId, 
            projectId
        })

        if(!existing){
            return res.status(404).json({
                message : "Member not found"
            });
        }

        // 5. Remove the member
        await MembershipModel.deleteOne({
            userId, 
            projectId
        });

        return res.json({
            message : "Member removed"
        });
    } catch (err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};