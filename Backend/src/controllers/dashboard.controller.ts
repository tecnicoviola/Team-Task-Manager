import { Request, Response } from "express";
import { TaskModel } from "../db";

export const getDashboard = async(req:Request, res:Response) => {
    try{
        const userId = (req as any).user.userId;
        
        // 1. Get all tasks assigned to user
        const tasks = await TaskModel.find({
            assignedTo : userId
        });

        // 2. Compute stats
        const totalTasks = tasks.length;

        const completed = tasks.filter( t => t.status == "DONE" ).length;
        const inProgress = tasks.filter( t => t.status == "IN_PROGRESS" ).length;
        const todo = tasks.filter( t => t.status == "TODO" ).length;

        const overdue = tasks.filter( t => {
            return(
                t.dueDate && new Date(t.dueDate) < new Date() && t.status != "DONE"
            );
        }).length;

        const recentTasks = tasks.slice(0, 5);

        return res.json({
            totalTasks, 
            recentTasks,
            completed, 
            inProgress, 
            todo,
            overdue
        });
    } catch(err){
        return res.status(500).json({
            message : "Something went wrong"
        });
    }
};