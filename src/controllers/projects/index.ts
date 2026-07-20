import { AuthRequest } from '@/middleware/Auth';
import { created, error, generateProjectId, prisma, success } from '@/Utils';
import { TaskStatus } from '@prisma/client';
import { Response } from 'express';

export const createProject = async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      description,
      startDate,
      endDate,
      managerId,
      clientName,
      budget,
      contractValue,
      location,
    } = req.body;

    const raw =
      typeof managerId === 'string' ? managerId.trim() : '';
    const looksLikePlaceholder =
      !raw ||
      /^REPLACE_/i.test(raw) ||
      raw.toLowerCase().includes('manager_user_id');

    const resolvedManagerId = looksLikePlaceholder
      ? (req.userId as string)
      : raw;

    const managerUser = await prisma.user.findUnique({
      where: { id: resolvedManagerId },
    });
    if (!managerUser) {
      return error(
        res,
        'Invalid managerId: no user exists with this id. Omit managerId to use yourself as manager.',
        400
      );
    }

    const projectId = await generateProjectId(name);

    const proj = await prisma.projects.create({
      data: {
        createdById: req.userId as any,
        name,
        description,
        startDate,
        projectId,
        budget,
        contractValue:
          contractValue !== undefined && contractValue !== null
            ? Number(contractValue)
            : null,
        location,
        endDate,
        managerId: managerUser.id,
        clientName: clientName ?? '',
      },
    });

    return created(res, 'Project Created!', proj);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to create project', 400);
  }
};

export const getMyProjects = async (req: AuthRequest, res: Response) => {
  try {
    const { projectType } = req.query;
    const userId = req.userId as string;

    const type =
      typeof projectType === 'string' ? projectType.toLowerCase() : '';

    // Supervisor on a project is the assigned manager (`managerId`).
    const asSupervisor =
      type === 'managed' ||
      type === 'supervisor' ||
      type === 'supervised';

    const where = asSupervisor
      ? { managerId: userId }
      : { createdById: userId };

    const projs = await prisma.projects.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return success(res, 'My Projects Fetched', projs);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to fetch projects', 400);
  }
};

// get all projects

export const getAllProjects = async (req: AuthRequest, res: Response) => {
  try {
    const projs = await prisma.projects.findMany({
      include: {
        manager: {
          select: {
            id: true,
            name: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
            TeamPeoples: {
              select: {
                labour: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
        tasks: true,
      },
      orderBy: {
        createdAt: 'desc',
      }
    });

    const project = projs.map((project) => {

      const completedTasks = project.tasks.filter(
        (task) => task.status === TaskStatus.COMPLETED
      ).length;
      const totalTasks = project.tasks.length;

      delete (project as any)?.tasks;
      return {
        ...project,
        progress: (completedTasks / totalTasks) * 100,
        completedTasks,
        totalTasks
      };
    });

    return success(res, 'All Projects Fetched', project);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to get all projects', 400);
  }
};

export const updateProject = async (req: AuthRequest, res: Response) => {
  try {
    const data = req.body;
    if (data.contractValue !== undefined && data.contractValue !== null) {
      data.contractValue = Number(data.contractValue);
    }

    await prisma.projects.update({
      where: {
        id: req.params.id as any,
      },
      data,
    });
    return success(res, 'Project updated successfully');
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to update project', 400);
  }
};