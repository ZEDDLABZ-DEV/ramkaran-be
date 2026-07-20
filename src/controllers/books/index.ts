import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { canRecordBooksEntries, isAdminRole } from '@/Utils/roles';
import { Response } from 'express';
import logger from '@/config/logger';

const PAYMENT_TYPES = ['ADVANCE', 'RUNNING_BILL', 'FINAL_BILL'] as const;

/** Normalize client-sent payment type (advance / runningBill / RUNNING_BILL...) to the canonical enum. */
const normalizePaymentType = (raw: unknown): string | null => {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const snake = raw
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toUpperCase();
  return (PAYMENT_TYPES as readonly string[]).includes(snake) ? snake : null;
};

type AllocationWithRelations = {
  id: string;
  projectId: string;
  supervisorId: string;
  supervisor: { name: string };
  date: Date;
  amount: number;
  purpose: string;
  notes: string | null;
  createdAt: Date;
  expenses: { amount: number }[];
};

/** Shape an allocation for the client, computing the derived spent/remaining/status fields. */
const serializeAllocation = (a: AllocationWithRelations) => {
  const spentAmount = a.expenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingAmount = a.amount - spentAmount;
  return {
    id: a.id,
    projectId: a.projectId,
    supervisorId: a.supervisorId,
    supervisorName: a.supervisor.name,
    date: a.date,
    amount: a.amount,
    purpose: a.purpose,
    notes: a.notes,
    createdAt: a.createdAt,
    spentAmount,
    remainingAmount,
    status: remainingAmount <= 0 ? 'CLOSED' : 'OPEN',
  };
};

type ExpenseWithSupervisor = {
  id: string;
  projectId: string;
  supervisorId: string;
  supervisor: { name: string };
  fundAllocationId: string | null;
  date: Date;
  category: string;
  amount: number;
  description: string | null;
  createdAt: Date;
};

const serializeExpense = (e: ExpenseWithSupervisor) => ({
  id: e.id,
  projectId: e.projectId,
  supervisorId: e.supervisorId,
  supervisorName: e.supervisor.name,
  fundAllocationId: e.fundAllocationId,
  date: e.date,
  category: e.category,
  amount: e.amount,
  description: e.description,
  createdAt: e.createdAt,
});

const allocationInclude = {
  supervisor: { select: { name: true } },
  expenses: { select: { amount: true } },
} as const;

/* ------------------------------ Fund Allocations ------------------------------ */

// Admin: allocate cash to a supervisor for a project
export const createAllocation = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) return error(res, 'Insufficient Permissions', 403);

    const { projectId, supervisorId, date, amount, purpose, notes } = req.body;

    if (!projectId || !supervisorId || !date) {
      return error(res, 'projectId, supervisorId and date are required', 400);
    }
    if (typeof amount !== 'number' || amount <= 0) {
      return error(res, 'amount must be a number greater than 0', 422);
    }
    if (typeof purpose !== 'string' || !purpose.trim()) {
      return error(res, 'purpose is required', 422);
    }

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    const supervisor = await prisma.user.findUnique({ where: { id: supervisorId } });
    if (!supervisor) return error(res, 'Supervisor not found', 404);

    const allocation = await prisma.fundAllocation.create({
      data: {
        projectId,
        supervisorId,
        date: new Date(date),
        amount,
        purpose: purpose.trim(),
        notes: notes ?? null,
        createdById: req.userId as string,
      },
      include: allocationInclude,
    });

    return created(res, 'Fund allocation created', serializeAllocation(allocation));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to create fund allocation', 400);
  }
};

// Admin: list allocations (filter by projectId / supervisorId / status)
export const getAllocations = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) return error(res, 'Insufficient Permissions', 403);

    const { projectId, supervisorId, status } = req.query;

    const where: any = {};
    if (projectId) where.projectId = projectId as string;
    if (supervisorId) where.supervisorId = supervisorId as string;

    const allocations = await prisma.fundAllocation.findMany({
      where,
      include: allocationInclude,
      orderBy: { date: 'desc' },
    });

    let data = allocations.map(serializeAllocation);

    // status is derived, so filter after computing it
    if (status === 'OPEN' || status === 'CLOSED') {
      data = data.filter((a) => a.status === status);
    }

    return success(res, 'Fund allocations fetched', data);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch fund allocations', 400);
  }
};

// Supervisor: my open allocations across all projects
export const getMyOpenAllocations = async (req: AuthRequest, res: Response) => {
  try {
    const allocations = await prisma.fundAllocation.findMany({
      where: { supervisorId: req.userId as string },
      include: allocationInclude,
      orderBy: { date: 'desc' },
    });

    const data = allocations
      .map(serializeAllocation)
      .filter((a) => a.status === 'OPEN');

    return success(res, 'Open fund allocations fetched', data);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch open fund allocations', 400);
  }
};

// Admin: delete allocation (blocked when expenses are linked)
export const deleteAllocation = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) return error(res, 'Insufficient Permissions', 403);

    const id = req.params.id as string;

    const allocation = await prisma.fundAllocation.findUnique({
      where: { id },
      include: { expenses: { select: { id: true } } },
    });
    if (!allocation) return error(res, 'Fund allocation not found', 404);

    if (allocation.expenses.length > 0) {
      return error(res, 'Cannot delete allocation: expenses are linked to it', 400);
    }

    await prisma.fundAllocation.delete({ where: { id } });
    return success(res, 'Fund allocation deleted', { deleted: true });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete fund allocation', 400);
  }
};

/* ------------------------------ Client Payments ------------------------------ */

// Admin/Accountant: record a client payment
export const createPayment = async (req: AuthRequest, res: Response) => {
  try {
    if (!canRecordBooksEntries(req.role)) return error(res, 'Insufficient Permissions', 403);

    const { projectId, date, type, amount, referenceNumber, notes } = req.body;

    if (!projectId || !date) {
      return error(res, 'projectId and date are required', 400);
    }
    if (typeof amount !== 'number' || amount <= 0) {
      return error(res, 'amount must be a number greater than 0', 422);
    }
    const paymentType = normalizePaymentType(type);
    if (!paymentType) {
      return error(res, `type must be one of: ${PAYMENT_TYPES.join(', ')}`, 422);
    }

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    const payment = await prisma.clientPayment.create({
      data: {
        projectId,
        date: new Date(date),
        type: paymentType as any,
        amount,
        referenceNumber: referenceNumber ?? null,
        notes: notes ?? null,
        createdById: req.userId as string,
      },
    });

    return created(res, 'Client payment recorded', payment);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to record client payment', 400);
  }
};

// Admin/Accountant: list payments (filter by projectId)
export const getPayments = async (req: AuthRequest, res: Response) => {
  try {
    if (!canRecordBooksEntries(req.role)) return error(res, 'Insufficient Permissions', 403);

    const { projectId } = req.query;

    const where: any = {};
    if (projectId) where.projectId = projectId as string;

    const payments = await prisma.clientPayment.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    return success(res, 'Client payments fetched', payments);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch client payments', 400);
  }
};

// Admin: delete a payment
export const deletePayment = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) return error(res, 'Insufficient Permissions', 403);

    const id = req.params.id as string;

    const payment = await prisma.clientPayment.findUnique({ where: { id } });
    if (!payment) return error(res, 'Client payment not found', 404);

    await prisma.clientPayment.delete({ where: { id } });
    return success(res, 'Client payment deleted', { deleted: true });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete client payment', 400);
  }
};

/* -------------------------------- Site Expenses ------------------------------- */

/**
 * Validate an (optional) fund allocation link for an expense.
 * Returns an error message or null when valid.
 */
const validateAllocationLink = async (
  fundAllocationId: string,
  projectId: string,
  supervisorId: string,
  isAdmin: boolean,
  amount: number,
  excludeExpenseId?: string
): Promise<{ message: string; status: number } | null> => {
  const allocation = await prisma.fundAllocation.findUnique({
    where: { id: fundAllocationId },
  });
  if (!allocation) return { message: 'Fund allocation not found', status: 404 };
  if (allocation.projectId !== projectId) {
    return { message: 'Fund allocation belongs to a different project', status: 422 };
  }
  if (!isAdmin && allocation.supervisorId !== supervisorId) {
    return { message: 'Fund allocation does not belong to you', status: 403 };
  }

  // Overspend guard: expense must not push spentAmount above the allocated amount
  const spent = await prisma.siteExpense.aggregate({
    where: {
      fundAllocationId,
      ...(excludeExpenseId ? { id: { not: excludeExpenseId } } : {}),
    },
    _sum: { amount: true },
  });
  const spentAmount = spent._sum.amount ?? 0;
  if (spentAmount + amount > allocation.amount) {
    return {
      message: `Expense exceeds allocation balance. Remaining: ₹${(allocation.amount - spentAmount).toFixed(2)}`,
      status: 422,
    };
  }
  return null;
};

// Supervisor/Admin: create a site expense (optionally linked to a fund allocation)
export const createExpense = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, fundAllocationId, date, category, amount, description } = req.body;

    if (!projectId || !date || !category) {
      return error(res, 'projectId, date and category are required', 400);
    }
    if (typeof amount !== 'number' || amount <= 0) {
      return error(res, 'amount must be a number greater than 0', 422);
    }
    if (category === 'Others' && (!description || !String(description).trim())) {
      return error(res, 'description is required for the Others category', 422);
    }

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    const isAdmin = isAdminRole(req.role);
    const supervisorId = req.userId as string;

    if (fundAllocationId) {
      const linkError = await validateAllocationLink(
        fundAllocationId,
        projectId,
        supervisorId,
        isAdmin,
        amount
      );
      if (linkError) return error(res, linkError.message, linkError.status);
    }

    const expense = await prisma.siteExpense.create({
      data: {
        projectId,
        supervisorId,
        fundAllocationId: fundAllocationId ?? null,
        date: new Date(date),
        category,
        amount,
        description: description ?? null,
      },
      include: { supervisor: { select: { name: true } } },
    });

    return created(res, 'Expense created', serializeExpense(expense));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to create expense', 400);
  }
};

// Supervisor (own) / Admin (any): update a site expense
export const updateExpense = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { projectId, fundAllocationId, date, category, amount, description } = req.body;

    const existing = await prisma.siteExpense.findUnique({ where: { id } });
    if (!existing) return error(res, 'Expense not found', 404);

    if (existing.labourAdvanceId) {
      return error(res, 'This expense funds a labour advance and cannot be edited directly.', 422);
    }

    const isAdmin = isAdminRole(req.role);
    if (!isAdmin && existing.supervisorId !== req.userId) {
      return error(res, 'You can only update your own expenses', 403);
    }

    const nextProjectId = projectId ?? existing.projectId;
    const nextAmount = amount ?? existing.amount;
    const nextCategory = category ?? existing.category;
    const nextDescription = description !== undefined ? description : existing.description;

    if (typeof nextAmount !== 'number' || nextAmount <= 0) {
      return error(res, 'amount must be a number greater than 0', 422);
    }
    if (nextCategory === 'Others' && (!nextDescription || !String(nextDescription).trim())) {
      return error(res, 'description is required for the Others category', 422);
    }

    if (projectId && projectId !== existing.projectId) {
      const project = await prisma.projects.findUnique({ where: { id: projectId } });
      if (!project) return error(res, 'Project not found', 404);
    }

    // fundAllocationId: undefined = keep, null = unlink, string = relink
    const nextAllocationId =
      fundAllocationId === undefined ? existing.fundAllocationId : fundAllocationId;

    if (nextAllocationId) {
      const linkError = await validateAllocationLink(
        nextAllocationId,
        nextProjectId,
        existing.supervisorId,
        isAdmin,
        nextAmount,
        id
      );
      if (linkError) return error(res, linkError.message, linkError.status);
    }

    const expense = await prisma.siteExpense.update({
      where: { id },
      data: {
        projectId: nextProjectId,
        fundAllocationId: nextAllocationId ?? null,
        ...(date !== undefined ? { date: new Date(date) } : {}),
        category: nextCategory,
        amount: nextAmount,
        description: nextDescription ?? null,
      },
      include: { supervisor: { select: { name: true } } },
    });

    return success(res, 'Expense updated', serializeExpense(expense));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to update expense', 400);
  }
};

// Admin: all expenses; Supervisor: own only. Filters: projectId, fundAllocationId, supervisorId (admin), from/to
export const getExpenses = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, fundAllocationId, supervisorId, from, to } = req.query;
    const isAdmin = isAdminRole(req.role);

    const where: any = {};
    if (projectId) where.projectId = projectId as string;
    if (fundAllocationId) where.fundAllocationId = fundAllocationId as string;

    if (isAdmin) {
      if (supervisorId) where.supervisorId = supervisorId as string;
    } else {
      where.supervisorId = req.userId as string;
    }

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from as string);
      if (to) where.date.lte = new Date(to as string);
    }

    const expenses = await prisma.siteExpense.findMany({
      where,
      include: { supervisor: { select: { name: true } } },
      orderBy: { date: 'desc' },
    });

    return success(res, 'Expenses fetched', expenses.map(serializeExpense));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch expenses', 400);
  }
};

// Supervisor (own) / Admin (any): delete a site expense
export const deleteExpense = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const expense = await prisma.siteExpense.findUnique({ where: { id } });
    if (!expense) return error(res, 'Expense not found', 404);

    if (expense.labourAdvanceId) {
      return error(res, 'This expense funds a labour advance. Delete the advance instead.', 422);
    }

    if (!isAdminRole(req.role) && expense.supervisorId !== req.userId) {
      return error(res, 'You can only delete your own expenses', 403);
    }

    await prisma.siteExpense.delete({ where: { id } });
    return success(res, 'Expense deleted', { deleted: true });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete expense', 400);
  }
};

/* ------------------------- Admin Project Expenses ------------------------- */

type ProjectExpenseRow = {
  id: string;
  projectId: string;
  date: Date;
  amount: number;
  notes: string;
  createdById: string;
  createdByName: string;
  createdAt: Date;
};

const serializeProjectExpense = (e: ProjectExpenseRow) => ({
  id: e.id,
  projectId: e.projectId,
  date: e.date,
  amount: e.amount,
  notes: e.notes,
  createdById: e.createdById,
  createdByName: e.createdByName,
  createdAt: e.createdAt,
});

// Admin/Accountant: record a direct project expense paid from company funds
// (independent of supervisor fund allocations / daily budgets)
export const createProjectExpense = async (req: AuthRequest, res: Response) => {
  try {
    if (!canRecordBooksEntries(req.role)) return error(res, 'Insufficient Permissions', 403);

    const { projectId, date, amount, notes } = req.body;

    if (!projectId) {
      return error(res, 'projectId is required', 400);
    }
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      return error(res, 'amount must be a number greater than 0', 422);
    }
    if (typeof notes !== 'string' || !notes.trim()) {
      return error(res, 'notes is required', 422);
    }
    if (!date || typeof date !== 'string' || isNaN(new Date(date).getTime())) {
      return error(res, 'date is required and must be a valid ISO date', 422);
    }

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    // createdById / createdByName always come from the authenticated user
    const creator = await prisma.user.findUnique({
      where: { id: req.userId as string },
      select: { name: true },
    });
    if (!creator) return error(res, 'User not found', 404);

    const expense = await prisma.projectExpense.create({
      data: {
        projectId,
        date: new Date(date),
        amount,
        notes: notes.trim(),
        createdById: req.userId as string,
        createdByName: creator.name,
      },
    });

    return created(res, 'Project expense recorded', serializeProjectExpense(expense));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to record project expense', 400);
  }
};

// Admin/Accountant: list project expenses (filters: projectId, from/to on date)
export const getProjectExpenses = async (req: AuthRequest, res: Response) => {
  try {
    if (!canRecordBooksEntries(req.role)) return error(res, 'Insufficient Permissions', 403);

    const { projectId, from, to } = req.query;

    const where: any = {};
    if (projectId) where.projectId = projectId as string;
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from as string);
      if (to) where.date.lte = new Date(to as string);
    }

    const expenses = await prisma.projectExpense.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    return success(res, 'Project expenses fetched', expenses.map(serializeProjectExpense));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch project expenses', 400);
  }
};

// Admin: delete a project expense
export const deleteProjectExpense = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) return error(res, 'Insufficient Permissions', 403);

    const id = req.params.id as string;

    const expense = await prisma.projectExpense.findUnique({ where: { id } });
    if (!expense) return error(res, 'Project expense not found', 404);

    await prisma.projectExpense.delete({ where: { id } });
    return success(res, 'Project expense deleted', { deleted: true });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete project expense', 400);
  }
};

/* --------------------------- Project Finance Summary --------------------------- */

// Admin: aggregated finance figures for the project dashboard
export const getProjectFinanceSummary = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) return error(res, 'Insufficient Permissions', 403);

    const projectId = req.params.projectId as string;

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    const [allocated, siteExpenses, adminExpenses, received] = await Promise.all([
      prisma.fundAllocation.aggregate({ where: { projectId }, _sum: { amount: true } }),
      prisma.siteExpense.aggregate({ where: { projectId }, _sum: { amount: true } }),
      prisma.projectExpense.aggregate({ where: { projectId }, _sum: { amount: true } }),
      prisma.clientPayment.aggregate({ where: { projectId }, _sum: { amount: true } }),
    ]);

    const totalAllocated = allocated._sum.amount ?? 0;
    // Two separate expense streams: supervisor site-fund expenses vs direct admin expenses
    const siteFundExpenses = siteExpenses._sum.amount ?? 0;
    const adminProjectExpenses = adminExpenses._sum.amount ?? 0;
    const totalProjectExpenses = siteFundExpenses + adminProjectExpenses;
    const totalReceived = received._sum.amount ?? 0;

    const budget = parseFloat(project.budget) || 0;
    // Client falls back to budget when contractValue is missing/zero — mirror that here
    const contractValue =
      project.contractValue && project.contractValue > 0 ? project.contractValue : budget;

    return success(res, 'Project finance summary fetched', {
      projectId,
      contractValue,
      budget,
      totalAllocated,
      totalExpenses: siteFundExpenses, // kept for backward compatibility (site-fund stream only)
      siteFundExpenses,
      adminProjectExpenses,
      totalProjectExpenses,
      totalReceived,
      // Admin project expenses never touch supervisor cash
      cashBalance: totalAllocated - siteFundExpenses, // kept for backward compatibility
      cashWithSupervisor: totalAllocated - siteFundExpenses,
      outstandingAmount: contractValue - totalReceived,
      expectedProfit: contractValue - budget,
      // Admin project expenses DO reduce profit
      currentProfit: totalReceived - totalProjectExpenses,
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch project finance summary', 400);
  }
};
