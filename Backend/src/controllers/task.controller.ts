import { z } from "zod";
import { createTaskSchema, deleteTaskSchema, taskQuerySchema, updateTaskSchema } from "../schemas/task.schema";
import { MembershipModel, ProjectModel, TaskModel, UserModel } from "../db";
import { Request, Response } from "express";

export const createTask = async(req:Request, res:Response) => {
    const parsed = createTaskSchema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).json({
            error: z.flattenError(parsed.error)
        });
    }

    const { title, description, projectId, assignedTo, dueDate } = parsed.data;

    try{
        // 1. Does project exists? 
        const project = await ProjectModel.findById(
            projectId
        );

        if(!project){
            return res.status(404).json({
                message: "Project not found"
            })
        }

        // 2. Is the user a member of project? 
        const membership = await MembershipModel.findOne({
            userId : (req as any).user.userId,
            projectId
        })

        if(!membership){
            return res.status(403).json({
                message: "Not a project member"
            })
        }

        // 3. Does assigned user exists? 
        const user = await UserModel.findById(
            assignedTo
        );

        if(!user){
            return res.status(404).json({
                message : "Assigned user not found"
            });
        }

        // 4. Is assigned user also a member? 
        const assignedMembership = await MembershipModel.findOne({
            userId: assignedTo,
            projectId
        });

        if(!assignedMembership){
            return res.status(400).json({
                message: "Assigned user is not a part of this project"
            }); 
        }

        // 5. Create task 
        const task = await TaskModel.create({
            title, 
            description, 
            projectId, 
            assignedTo, 
            createdBy : (req as any).user.userId,
            dueDate
        });

        return res.status(201).json({
            message : "Task created",
            task 
        });

    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};

export const getTasks = async(req:Request, res:Response) => {
    const parsed = taskQuerySchema.safeParse(req.query);
    
    if(!parsed.success){
        return res.status(400).json({
            error : z.flattenError(parsed.error)
        });
    }

    const { projectId } = parsed.data;

    try{
        // 1. Does project exists? 
        const project = await ProjectModel.findById(
            projectId
        );

        if(!project){
            return res.status(404).json({
                message : "Project not found"
            })
        }

        // 2. Does the person requesting exists?
        const user = await UserModel.findOne({
            _id : (req as any).user.userId
        });

        if(!user){
            return res.status(403).json({
                message : "User does not exists"
            });
        }

        // 3. Is the person requesting tasks for a project a member of the project? 
        const membership = await MembershipModel.findOne({
            userId : (req as any).user.userId,
            projectId
        });

        if(!membership){
            return res.status(403).json({
                message : "Not a project member"
            });
        }

        // 4. Fetch all the tasks 
        const tasks = await TaskModel.find({
            projectId
        }).sort({
            createdAt : -1      // Newest first
        })

        return res.status(201).json({
            message : "Task fetched successfully",
            tasks
        });

    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};

export const updateTask = async(req:Request, res:Response) => {
    const { taskId } = req.params;

    const parsed = updateTaskSchema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).json({
            error : z.flattenError(parsed.error)
        });
    }

    try{
        // 1. Does task exists?
        const task = await TaskModel.findById(
            taskId
        );
        
        if(!task){
            return res.status(404).json({
                message : "Task not found"
            });
        }

        // 2. Does the user updating tasks is a member of this project? 
        const membership = await MembershipModel.findOne({
            userId : (req as any).user.userId,
            projectId : task.projectId
        });

        if(!membership){
            return res.status(403).json({
                message : "Not a project member"
            });
        }

        // 3. Authorization (Only ADMIN and Assigned members can update the task)
        const isAdmin = membership.role == "ADMIN";
        const isAssigned = task.assignedTo?.toString() == (req as any).user.userId;

        if(!isAdmin && !isAssigned){
            return res.status(403).json({
                message : "Not Authorized"
            });
        }

        // 4. Update
        const updatedTask = await TaskModel.findByIdAndUpdate(
            taskId,
            parsed.data,
            { new : true }    // Returns the updated document value
        );
        
        return res.status(201).json({
            message : "Task updated successfully",
            task : updatedTask
        });

    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};

export const deleteTask = async(req:Request, res:Response) => {
    const parsed = deleteTaskSchema.safeParse(req.params);

    if(!parsed.success){
        return res.status(400).json({
            error : z.flattenError(parsed.error)
        });
    }

    const { taskId } = parsed.data;

    try{
        // 1. Does tasks to be deleted exists? 
        const task = await TaskModel.findById(
            taskId
        );

        if(!task){
            return res.status(404).json({
                message : "Task not found"
            });
        }

        // 2. Is the member deleting the task is part of the project? 
        const membership = await MembershipModel.findOne({
            userId : (req as any).user.userId,
            projectId : task.projectId
        });

        if(!membership){
            return res.status(403).json({
                message : "Not a project member"
            });
        }

        // 3. Authorization (Only Admin or Task Creator can delete the task) 
        const isAdmin = membership.role === "ADMIN";
        const isCreator = task.createdBy.toString() === (req as any).user.userId;

        if(!isAdmin && !isCreator){
            return res.status(403).json({
                message : "Not Authorized"
            });
        }

        // 4. Delete the task
        await TaskModel.findByIdAndDelete(
            taskId
        );

        return res.status(201).json({
            message : "Task deleted"
        });
    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};