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

    let where: any;

    if (projectType === 'managed') {
      where = {
        managedId: req.userId as any,
      };
    } else {
      where = {
        createdById: req.userId as any,
      };
    }

    const projs = await prisma.projects.findMany(where);

    return success(200, 'My Projects Fetched', projs);
  } catch (err) {
    console.log(err);
    return error(res, 'Failed to create project', 400);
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