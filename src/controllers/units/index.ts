import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { isAdminRole } from '@/Utils/roles';
import { Response } from 'express';
import logger from '@/config/logger';

/**
 * Units are admin-managed rows in the `Unit` table (e.g. Bags, Tons, Kg).
 * Material Request / Purchase Order / GRN items still store `unit` as
 * free-text, so this is a suggestion list consumed by the admin panel /
 * mobile app dropdowns — not an enforced foreign key.
 */

/** Admin only: record a new unit for the MR/PO/GRN dropdowns. */
export const createUnit = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) {
      return error(res, 'Only administrators can create units', 403);
    }

    const { name } = req.body as { name?: string };

    if (!name || typeof name !== 'string' || !name.trim()) {
      return error(res, 'Unit name is required', 400);
    }

    const trimmedName = name.trim();

    const existing = await prisma.unit.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });
    if (existing) {
      return error(res, 'Unit with this name already exists', 400);
    }

    const unit = await prisma.unit.create({
      data: {
        name: trimmedName,
        createdById: req.userId ?? null,
      },
    });

    return created(res, 'Unit created successfully', unit);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to create unit', 500);
  }
};

/** List units. Everyone can fetch; defaults to active only, pass ?status=ALL for the admin panel to manage every unit. */
export const getUnits = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.query as { status?: string };

    const where: any = {};
    if (!status || status.toUpperCase() === 'ACTIVE') {
      where.status = 'ACTIVE';
    } else if (status.toUpperCase() !== 'ALL') {
      where.status = status.toUpperCase();
    }

    const units = await prisma.unit.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return success(res, 'Units fetched successfully', units);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch units', 500);
  }
};

/** Admin only: rename a unit. */
export const updateUnit = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) {
      return error(res, 'Only administrators can update units', 403);
    }

    const { id } = req.params;
    const { name } = req.body as { name?: string };

    const existing = await prisma.unit.findUnique({ where: { id: id as string } });
    if (!existing) {
      return error(res, 'Unit not found', 404);
    }

    if (!name || typeof name !== 'string' || !name.trim()) {
      return error(res, 'Unit name is required', 400);
    }
    const trimmedName = name.trim();

    const duplicate = await prisma.unit.findFirst({
      where: {
        name: { equals: trimmedName, mode: 'insensitive' },
        id: { not: id as string },
      },
    });
    if (duplicate) {
      return error(res, 'Unit with this name already exists', 400);
    }

    const unit = await prisma.unit.update({
      where: { id: id as string },
      data: { name: trimmedName },
    });

    return success(res, 'Unit updated successfully', unit);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to update unit', 500);
  }
};

/** Admin only: activate/deactivate a unit (soft-disable, keeps history intact). */
export const updateUnitStatus = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) {
      return error(res, 'Only administrators can update unit status', 403);
    }

    const { id } = req.params;
    const { status } = req.body as { status?: string };

    if (!status || !['ACTIVE', 'INACTIVE'].includes(status)) {
      return error(res, 'status must be ACTIVE or INACTIVE', 400);
    }

    const existing = await prisma.unit.findUnique({ where: { id: id as string } });
    if (!existing) {
      return error(res, 'Unit not found', 404);
    }

    const unit = await prisma.unit.update({
      where: { id: id as string },
      data: { status: status as 'ACTIVE' | 'INACTIVE' },
    });

    return success(res, 'Unit status updated successfully', unit);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to update unit status', 500);
  }
};

/** Admin only: permanently remove a unit from the catalogue. */
export const deleteUnit = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) {
      return error(res, 'Only administrators can delete units', 403);
    }

    const { id } = req.params;

    const existing = await prisma.unit.findUnique({ where: { id: id as string } });
    if (!existing) {
      return error(res, 'Unit not found', 404);
    }

    await prisma.unit.delete({ where: { id: id as string } });

    return success(res, 'Unit deleted successfully');
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete unit', 500);
  }
};
