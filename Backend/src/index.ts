import express from "express";

import authRoutes from "./routes/auth.routes";
import projectRoutes from "./routes/project.routes";
import taskRoutes from "./routes/task.routes";
import dashboardRoutes from "./routes/dashboard.routes";

const app = express();
app.use(express.json());

// signup and login
app.use("/api/auth", authRoutes);

// create, fetch projects, add and delete members from project
app.use("/api/projects", projectRoutes);

// create, fetch, update and delete tasks 
app.use("/api/tasks", taskRoutes);

// dashboard 
app.use("/api/dashboard", dashboardRoutes);

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}`);
})