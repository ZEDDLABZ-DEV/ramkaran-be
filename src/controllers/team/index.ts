import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { Response } from 'express';

export const createTeam = async (req: AuthRequest, res: Response) => {
  try {
    const { name, leadId, description, labourIds } = req.body;

    const team = await prisma.teams.create({
      data: {
        name,
        description,
        leadId,
        createdById: req.userId as any,
      },
    });

    if (!team) return error(res, 'Failed to create team', 400);

    const temaMembers = await prisma.teamPeoples.createMany({
      data: labourIds.map((lbr: any) => ({ labourId: lbr, teamId: team.id })),
    });

    if (!temaMembers || labourIds.length === 0)
      return created(res, 'Team Created with no members', team);

    return created(
      res,
      `Team ${name} created with ${labourIds.length} members`,
      team
    );
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to create a team', 400);
  }
};

export const addTeamMember = async (req: AuthRequest, res: Response) => {
  try {
    const { labourIds, teamId } = req.body;

    const members = await prisma.teamPeoples.createMany({
      data: labourIds.map((lbr: any) => ({ labourId: lbr, teamId })),
    });

    return success(res, 'Team members added', members);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to add team member', 400);
  }
};

export const getAllTeams = async (req: AuthRequest, res: Response) => {
  try {
    const teams = await prisma.teams.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        lead: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            TeamPeoples: true,
          },
        },
      },
    });

    return success(res, 'Team Fetched', teams);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to fetch teams', 400);
  }
};

export const assignProject = async(req:AuthRequest, res:Response) => {
    try {

        const {projectId, teamId} = req.body;

        await prisma.projects.update({
            data: {
                teamId
            },
            where: {
                id: projectId
            }
        });

        return success(res, "Project Assigned to team")
        
    } catch (err) {
        console.log(err);
        return error(res, 'Failed to assign project to team', 400);
    }
}

export const getTeamMembers = async (req: AuthRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    if (!teamId) return error(res, 'Team ID is required', 400);
    const members = await prisma.teamPeoples.findMany({
      where: { teamId: teamId as string },
      include: {
        labour: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
    const teamMembers = members.map((member: any) => member.labour);
    return success(res, 'Team members fetched', teamMembers);
  }
  catch (err) {
    console.log(err);
    return error(res, 'Failed to fetch team members', 400);
  }
}

export const deleteTeam = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    
    // Check if team is assigned to any project
    const teamWithProject = await prisma.projects.findFirst({
      where: { teamId: id as string },
    });
    
    if (teamWithProject) {
      return error(res, 'Cannot delete team. Team is assigned to a project', 400);
    }
    
    const team = await prisma.teams.delete({
      where: { id: id as string },
    });
    return success(res, 'Team deleted successfully', team);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to delete team', 400);
  }
}

export const removeTeamMember = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { labourId } = req.body;
    const teamMember = await prisma.teamPeoples.deleteMany({
      where: { labourId: labourId as string, teamId: id as string },
    });
    return success(res, 'Team member removed successfully', teamMember);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to remove team member', 400);
  }
}

export const assignLabourToProject = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, labourIds } = req.body;

    if (!projectId) return error(res, 'Project ID is required', 400);
    if (!Array.isArray(labourIds) || labourIds.length === 0)
      return error(res, 'labourIds must be a non-empty array', 400);

    const project = await prisma.projects.findUnique({
      where: { id: projectId },
    });
    if (!project) return error(res, 'Project not found', 404);

    const assigned = await prisma.projectLabours.createMany({
      data: labourIds.map((labourId: string) => ({ projectId, labourId })),
      skipDuplicates: true,
    });

    return success(
      res,
      `${assigned.count} labour(s) assigned to project`,
      assigned
    );
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to assign labour to project', 400);
  }
};

export const updateProjectLabours = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, labourIds } = req.body;

    if (!projectId) return error(res, 'Project ID is required', 400);
    if (!Array.isArray(labourIds))
      return error(res, 'labourIds must be an array', 400);

    const project = await prisma.projects.findUnique({
      where: { id: projectId },
    });
    if (!project) return error(res, 'Project not found', 404);

    const [removed, added] = await prisma.$transaction([
      prisma.projectLabours.deleteMany({
        where: { projectId, labourId: { notIn: labourIds } },
      }),
      prisma.projectLabours.createMany({
        data: labourIds.map((labourId: string) => ({ projectId, labourId })),
        skipDuplicates: true,
      }),
    ]);

    return success(res, 'Project labours updated', {
      added: added.count,
      removed: removed.count,
      total: labourIds.length,
    });
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to update project labours', 400);
  }
};

export const getProjectLabours = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    if (!projectId) return error(res, 'Project ID is required', 400);

    const assignments = await prisma.projectLabours.findMany({
      where: { projectId: projectId as string },
      orderBy: { createdAt: 'desc' },
      include: {
        labour: true,
      },
    });

    const labours = assignments.map((assignment: any) => assignment.labour);
    return success(res, 'Project labours fetched', labours);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to fetch project labours', 400);
  }
};

export const unassignProject = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.body;
    const project = await prisma.projects.update({
      where: { id: projectId },
      data: { teamId: null },
    });
    return success(res, 'Project unassigned from team', project);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to unassign project from team', 400);
  }
}