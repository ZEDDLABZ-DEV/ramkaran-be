import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { Response } from 'express';
import logger from '@/config/logger';

// Admin: Assign daily budget to a supervisor
export const assignBudget = async (req: AuthRequest, res: Response) => {
  try {
    const { supervisorId, projectId, date, amount, description } = req.body;

    if (!supervisorId || !projectId || !date || !amount) {
      return error(res, 'supervisorId, projectId, date, and amount are required', 400);
    }

    // Check if supervisor exists
    const supervisor = await prisma.user.findUnique({
      where: { id: supervisorId },
    });
    if (!supervisor) return error(res, 'Supervisor not found', 404);

    // Check if project exists
    const project = await prisma.projects.findUnique({
      where: { id: projectId },
    });
    if (!project) return error(res, 'Project not found', 404);

    // Create or update the daily budget (upsert by supervisor+project+date)
    const budget = await prisma.dailyBudget.upsert({
      where: {
        supervisorId_projectId_date: {
          supervisorId,
          projectId,
          date: new Date(date),
        },
      },
      update: {
        amount,
        description,
        assignedById: req.userId as string,
      },
      create: {
        supervisorId,
        projectId,
        date: new Date(date),
        amount,
        description,
        assignedById: req.userId as string,
      },
      include: {
        supervisor: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    return created(res, 'Budget assigned successfully', budget);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to assign budget', 400);
  }
};

// Admin: Get all budgets with expenses (with optional filters)
export const getAllBudgets = async (req: AuthRequest, res: Response) => {
  try {
    const { supervisorId, projectId, startDate, endDate } = req.query;

    const where: any = {};
    if (supervisorId) where.supervisorId = supervisorId;
    if (projectId) where.projectId = projectId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const budgets = await prisma.dailyBudget.findMany({
      where,
      include: {
        supervisor: { select: { id: true, name: true, email: true } },
        assignedBy: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        expenses: {
          include: {
            spentBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { date: 'desc' },
    });

    // Add computed fields
    const data = budgets.map((b) => {
      const totalSpent = b.expenses.reduce((sum, e) => sum + e.amount, 0);
      return {
        ...b,
        totalSpent,
        remaining: b.amount - totalSpent,
      };
    });

    return success(res, 'Budgets fetched successfully', data);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch budgets', 400);
  }
};

// Supervisor: Get my budgets
export const getMyBudgets = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, startDate, endDate } = req.query;

    const where: any = { supervisorId: req.userId };
    if (projectId) where.projectId = projectId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const budgets = await prisma.dailyBudget.findMany({
      where,
      include: {
        assignedBy: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        expenses: {
          include: {
            spentBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { date: 'desc' },
    });

    const data = budgets.map((b) => {
      const totalSpent = b.expenses.reduce((sum, e) => sum + e.amount, 0);
      return {
        ...b,
        totalSpent,
        remaining: b.amount - totalSpent,
      };
    });

    return success(res, 'My budgets fetched successfully', data);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch budgets', 400);
  }
};

// Supervisor: Add an expense to a daily budget
export const addExpense = async (req: AuthRequest, res: Response) => {
  try {
    const { dailyBudgetId, amount, description, category } = req.body;

    if (!dailyBudgetId || !amount || !description) {
      return error(res, 'dailyBudgetId, amount, and description are required', 400);
    }

    // Verify budget exists and belongs to the user
    const budget = await prisma.dailyBudget.findUnique({
      where: { id: dailyBudgetId },
      include: { expenses: true },
    });

    if (!budget) return error(res, 'Daily budget not found', 404);
    if (budget.supervisorId !== req.userId) {
      return error(res, 'You can only add expenses to your own budget', 403);
    }

    // Check remaining budget
    const totalSpent = budget.expenses.reduce((sum, e) => sum + e.amount, 0);
    if (totalSpent + amount > budget.amount) {
      return error(res, `Expense exceeds remaining budget. Available: ₹${(budget.amount - totalSpent).toFixed(2)}`, 400);
    }

    const expense = await prisma.budgetExpense.create({
      data: {
        dailyBudgetId,
        amount,
        description,
        category,
        spentById: req.userId as string,
      },
      include: {
        spentBy: { select: { id: true, name: true } },
      },
    });

    return created(res, 'Expense added successfully', expense);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to add expense', 400);
  }
};

// Delete an expense
export const deleteExpense = async (req: AuthRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return error(res, 'Expense ID is required', 400);

    const expense = await prisma.budgetExpense.findUnique({
      where: { id },
    });

    if (!expense) return error(res, 'Expense not found', 404);
    if (expense.labourAdvanceId) {
      return error(res, 'This expense funds a labour advance. Delete the advance instead.', 422);
    }
    if (expense.spentById !== req.userId) {
      return error(res, 'You can only delete your own expenses', 403);
    }

    await prisma.budgetExpense.delete({ where: { id } });
    return success(res, 'Expense deleted successfully');
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete expense', 400);
  }
};

// Admin: Delete a daily budget
export const deleteBudget = async (req: AuthRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return error(res, 'Budget ID is required', 400);

    const budget = await prisma.dailyBudget.findUnique({ where: { id } });
    if (!budget) return error(res, 'Budget not found', 404);

    await prisma.dailyBudget.delete({ where: { id } });
    return success(res, 'Budget deleted successfully');
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete budget', 400);
  }
};

// Admin: Get budget summary/stats
export const getBudgetSummary = async (req: AuthRequest, res: Response) => {
  try {
    const { supervisorId, projectId, startDate, endDate } = req.query;

    const where: any = {};
    if (supervisorId) where.supervisorId = supervisorId;
    if (projectId) where.projectId = projectId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const budgets = await prisma.dailyBudget.findMany({
      where,
      include: {
        expenses: true,
        supervisor: { select: { id: true, name: true } },
      },
    });

    const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
    const totalSpent = budgets.reduce(
      (sum, b) => sum + b.expenses.reduce((s, e) => s + e.amount, 0),
      0
    );

    // Per-supervisor breakdown
    const supervisorMap: Record<string, { name: string; budget: number; spent: number }> = {};
    for (const b of budgets) {
      if (!supervisorMap[b.supervisorId]) {
        supervisorMap[b.supervisorId] = {
          name: b.supervisor.name,
          budget: 0,
          spent: 0,
        };
      }
      supervisorMap[b.supervisorId].budget += b.amount;
      supervisorMap[b.supervisorId].spent += b.expenses.reduce((s, e) => s + e.amount, 0);
    }

    return success(res, 'Budget summary fetched', {
      totalBudget,
      totalSpent,
      totalRemaining: totalBudget - totalSpent,
      totalEntries: budgets.length,
      supervisorBreakdown: Object.entries(supervisorMap).map(([id, data]) => ({
        supervisorId: id,
        ...data,
        remaining: data.budget - data.spent,
      })),
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch budget summary', 400);
  }
};
