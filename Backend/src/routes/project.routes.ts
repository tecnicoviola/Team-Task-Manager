import { Router } from "express";
import { addMember, createProject, getProjects, removeMember } from "../controllers/project.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.post("/", authMiddleware, createProject);
router.get("/", authMiddleware, getProjects);
router.post("/:projectId/members", authMiddleware, addMember);
router.delete("/:projectId/members/:userId", authMiddleware, removeMember);

export default router;