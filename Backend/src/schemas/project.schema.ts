import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const addMemberSchema = z.object({
    userId : z.string().min(1, "User ID is required"),
    projectId : z.string().regex(objectIdRegex, "Invalid ProjectId"),
    role : z.enum(["ADMIN", "MEMBER"]).optional()
});

export const removeMemberSchema = z.object({
    projectId : z.string().regex(objectIdRegex, "Invalid projectId"),
    userId : z.string().regex(objectIdRegex, "Invalid userId")
});