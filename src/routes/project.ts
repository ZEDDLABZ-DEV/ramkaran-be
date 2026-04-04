import { createProject, getAllProjects, getMyProjects, updateProject } from "@/controllers/projects";
import { assignProject, unassignProject } from "@/controllers/team";
import { authorize } from "@/middleware/Permissions";
import { Router } from "express";

const projectRouter:any = Router();

projectRouter.get("/", getMyProjects);

projectRouter.post("/", authorize(['create_projects']), createProject);

projectRouter.get("/all", authorize(['view_projects']), getAllProjects);

/** Body: `{ projectId, teamId }` — same as `PUT /teams/assign-project` */
projectRouter.post("/assign-team", authorize(['update_projects']), assignProject);

/** Body: `{ projectId }` */
projectRouter.post("/unassign-team", authorize(['update_projects']), unassignProject);

projectRouter.put("/:id", authorize(['update_projects']), updateProject);

export { projectRouter };
