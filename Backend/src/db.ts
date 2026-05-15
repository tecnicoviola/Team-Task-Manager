import mongoose, { Schema, model } from "mongoose";
import { MONGO_URL } from "./config";

mongoose.connect(MONGO_URL)
.then(() => console.log("MongoDB Connected"))
.catch((err) => console.log("Mongo Error: ", err));

// Schemas
const UserSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
}, { timestamps: true });

const ProjectSchema = new Schema({
    name : { type: String, required: true },
    description : { type: String }, 
    createdBy : { type: Schema.Types.ObjectId, ref:"User", required: true },
}, { timestamps: true });

const ProjectMemberSchema = new Schema({
    userId : { type: Schema.Types.ObjectId, ref:"User", required: true },
    projectId : { type: Schema.Types.ObjectId, ref:"Project", required: true },
    role : { type: String, enum: ["ADMIN", "MEMBER"], required: true },
}, { timestamps: true });

ProjectMemberSchema.index({ userId: 1, projectId: 1 }, { unique: true });   // Preventing duplicate membership

const TaskSchema = new Schema({
    title : { type: String, required: true }, 
    description : { type: String },
    projectId : { type: Schema.Types.ObjectId, ref:"Project", required: true },
    assignedTo : { type: Schema.Types.ObjectId, ref:"User" },
    createdBy : { type: Schema.Types.ObjectId, ref:"User", required: true },
    
    status : { type: String, enum: ["TODO", "IN_PROGRESS", "DONE"], default: "TODO" },
    priority : { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM" },
    
    dueDate : Date,
}, { timestamps: true });

TaskSchema.index({ projectId: 1 }); // Indexing for fast querying

// Models 
export const UserModel = model("User", UserSchema);
export const ProjectModel = model("Project", ProjectSchema);
export const MembershipModel = model("Membership", ProjectMemberSchema);
export const TaskModel = model("Task", TaskSchema)
