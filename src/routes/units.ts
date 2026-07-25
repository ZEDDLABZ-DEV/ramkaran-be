import { Router } from 'express';
import {
  createUnit,
  getUnits,
  updateUnit,
  updateUnitStatus,
  deleteUnit,
} from '@/controllers/units';

const router: any = Router();

// Admin creates a unit; everyone can fetch (defaults to active only, ?status=ALL for admin panel management)
router.post('/', createUnit);
router.get('/', getUnits);

// Admin: rename a unit
router.put('/:id', updateUnit);

// Admin: activate/deactivate a unit
router.patch('/:id/status', updateUnitStatus);

// Admin: permanently delete a unit
router.delete('/:id', deleteUnit);

export default router;
