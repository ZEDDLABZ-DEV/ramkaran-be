import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { isAdminRole, isAccountantRole, isSupervisorRole } from '@/Utils/roles';
import { Response } from 'express';
import logger from '@/config/logger';

/** Everyone involved in the procurement chain can view stock. */
const canViewInventory = (role?: string): boolean =>
  isAdminRole(role) || isAccountantRole(role) || isSupervisorRole(role);

/** Only the site-level role (+ Admin oversight) can record material usage. */
const canRecordUsage = (role?: string): boolean => isAdminRole(role) || isSupervisorRole(role);

/** Current stock for one project+item = sum(IN) - sum(OUT), derived from the ledger. */
const getCurrentStock = async (projectId: string, inventoryItemId: string): Promise<number> => {
  const grouped = await prisma.stockMovement.groupBy({
    by: ['type'],
    where: { projectId, inventoryItemId },
    _sum: { quantity: true },
  });

  const inQty = grouped.find((g) => g.type === 'IN')?._sum.quantity || 0;
  const outQty = grouped.find((g) => g.type === 'OUT')?._sum.quantity || 0;
  return inQty - outQty;
};

// List the inventory item master (for dropdowns etc.)
export const listInventoryItems = async (req: AuthRequest, res: Response) => {
  try {
    if (!canViewInventory(req.role)) {
      return error(res, 'Insufficient Permissions', 403);
    }

    const items = await prisma.inventoryItem.findMany({
      orderBy: { name: 'asc' },
    });

    return success(res, 'Inventory items fetched successfully', items);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch inventory items', 500);
  }
};

// Project-wise stock: every material currently in stock for one project
export const getProjectStock = async (req: AuthRequest, res: Response) => {
  try {
    if (!canViewInventory(req.role)) {
      return error(res, 'Insufficient Permissions', 403);
    }

    const { projectId } = req.params;

    const project = await prisma.projects.findUnique({
      where: { id: projectId as string },
    });
    if (!project) return error(res, 'Project not found', 404);

    const grouped = await prisma.stockMovement.groupBy({
      by: ['inventoryItemId', 'type'],
      where: { projectId: projectId as string },
      _sum: { quantity: true },
    });

    const itemIds = Array.from(new Set(grouped.map((g) => g.inventoryItemId)));
    const inventoryItems = await prisma.inventoryItem.findMany({
      where: { id: { in: itemIds } },
    });
    const itemsById = new Map(inventoryItems.map((i) => [i.id, i]));

    const stockByItem = new Map<string, { inQty: number; outQty: number }>();
    for (const g of grouped) {
      const entry = stockByItem.get(g.inventoryItemId) || { inQty: 0, outQty: 0 };
      if (g.type === 'IN') entry.inQty += g._sum.quantity || 0;
      if (g.type === 'OUT') entry.outQty += g._sum.quantity || 0;
      stockByItem.set(g.inventoryItemId, entry);
    }

    const stock = Array.from(stockByItem.entries())
      .map(([inventoryItemId, { inQty, outQty }]) => {
        const inventoryItem = itemsById.get(inventoryItemId);
        return {
          inventoryItemId,
          name: inventoryItem?.name ?? 'Unknown item',
          unit: inventoryItem?.unit ?? null,
          currentStock: inQty - outQty,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    return success(res, 'Project stock fetched successfully', {
      project: { id: project.id, name: project.name, projectId: project.projectId },
      stock,
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch project stock', 500);
  }
};

// Material-wise stock: how much of one material exists, broken down per project
export const getMaterialStock = async (req: AuthRequest, res: Response) => {
  try {
    if (!canViewInventory(req.role)) {
      return error(res, 'Insufficient Permissions', 403);
    }

    const { inventoryItemId } = req.params;

    const inventoryItem = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId as string },
    });
    if (!inventoryItem) return error(res, 'Inventory item not found', 404);

    const grouped = await prisma.stockMovement.groupBy({
      by: ['projectId', 'type'],
      where: { inventoryItemId: inventoryItemId as string },
      _sum: { quantity: true },
    });

    const projectIds = Array.from(new Set(grouped.map((g) => g.projectId)));
    const projects = await prisma.projects.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true, projectId: true },
    });
    const projectsById = new Map(projects.map((p) => [p.id, p]));

    const stockByProject = new Map<string, { inQty: number; outQty: number }>();
    for (const g of grouped) {
      const entry = stockByProject.get(g.projectId) || { inQty: 0, outQty: 0 };
      if (g.type === 'IN') entry.inQty += g._sum.quantity || 0;
      if (g.type === 'OUT') entry.outQty += g._sum.quantity || 0;
      stockByProject.set(g.projectId, entry);
    }

    const stock = Array.from(stockByProject.entries())
      .map(([projectId, { inQty, outQty }]) => {
        const project = projectsById.get(projectId);
        return {
          projectId,
          projectName: project?.name ?? 'Unknown project',
          currentStock: inQty - outQty,
        };
      })
      .sort((a, b) => a.projectName.localeCompare(b.projectName));

    return success(res, 'Material stock fetched successfully', {
      inventoryItem: { id: inventoryItem.id, name: inventoryItem.name, unit: inventoryItem.unit },
      stock,
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch material stock', 500);
  }
};

// Raw stock ledger / audit trail (optionally filtered by project and/or item)
export const getStockMovements = async (req: AuthRequest, res: Response) => {
  try {
    if (!canViewInventory(req.role)) {
      return error(res, 'Insufficient Permissions', 403);
    }

    const { projectId, inventoryItemId, type } = req.query;

    const where: any = {};
    if (projectId) where.projectId = projectId as string;
    if (inventoryItemId) where.inventoryItemId = inventoryItemId as string;
    if (type) where.type = type as string;

    const movements = await prisma.stockMovement.findMany({
      where,
      include: {
        inventoryItem: { select: { id: true, name: true, unit: true } },
        project: { select: { id: true, name: true, projectId: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return success(res, 'Stock movements fetched successfully', movements);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch stock movements', 500);
  }
};

// Record material used on a project (stock OUT)
export const createMaterialIssue = async (req: AuthRequest, res: Response) => {
  try {
    if (!canRecordUsage(req.role)) {
      return error(res, 'Insufficient Permissions', 403);
    }

    const { projectId, inventoryItemId, quantity, notes } = req.body;

    if (!projectId || !inventoryItemId) {
      return error(res, 'projectId and inventoryItemId are required', 400);
    }

    const parsedQuantity = parseFloat(quantity);
    if (!parsedQuantity || parsedQuantity <= 0) {
      return error(res, 'quantity must be a number greater than 0', 400);
    }

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    const inventoryItem = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
    if (!inventoryItem) return error(res, 'Inventory item not found', 404);

    const currentStock = await getCurrentStock(projectId, inventoryItemId);
    if (parsedQuantity > currentStock) {
      return error(
        res,
        `Cannot issue more than available stock. Available: ${currentStock} ${inventoryItem.unit ?? ''}`.trim(),
        400
      );
    }

    const movement = await prisma.stockMovement.create({
      data: {
        inventoryItemId,
        projectId,
        type: 'OUT',
        quantity: parsedQuantity,
        unit: inventoryItem.unit,
        referenceType: 'MATERIAL_ISSUE',
        notes,
        createdById: req.userId,
      },
      include: {
        inventoryItem: { select: { id: true, name: true, unit: true } },
        project: { select: { id: true, name: true, projectId: true } },
      },
    });

    return created(res, 'Material issue recorded successfully', movement);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to record material issue', 500);
  }
};
