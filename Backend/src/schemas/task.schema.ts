import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createTaskSchema = z.object({
    title : z.string().min(1, "Title is required").max(200),
    description : z.string().max(1000).optional(),
    projectId : z.string().regex(objectIdRegex, "Invalid ProjectId"),
    assignedTo : z.string().regex(objectIdRegex, "Invalid userId"),
    dueDate : z.iso.datetime({error : "Invalid date format"}).optional()
});

export const taskQuerySchema = z.object({
    projectId : z.string().regex(objectIdRegex, "Invalid ProjectId")
});

export const updateTaskSchema = z.object({
    status : z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
    priority : z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    title : z.string().min(1).max(200).optional(),
    description : z.string().max(1000).optional(),
    dueDate : z.iso.datetime({error: "Invalid date format"}).optional()
});

export const deleteTaskSchema = z.object({
    taskId : z.string().regex(objectIdRegex, "Invalid taskId")
});

