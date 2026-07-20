import { Router } from "express";
import { addTeamMember, assignLabourToProject, assignProject, createTeam, getAllTeams, getProjectLabours, getTeamMembers, updateProjectLabours } from "@/controllers/team";
const teamRouter:any = Router();


teamRouter.post("/", createTeam);

teamRouter.get("/all", getAllTeams);

teamRouter.post("/add-member", addTeamMember);

teamRouter.put("/assign-project", assignProject);

teamRouter.get("/members/:teamId", getTeamMembers);

teamRouter.post("/assign-labour", assignLabourToProject);

teamRouter.put("/project-labours", updateProjectLabours);

teamRouter.get("/project-labours/:projectId", getProjectLabours);

export { teamRouter };