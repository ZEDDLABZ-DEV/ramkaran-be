import {
  listInventoryItems,
  getProjectStock,
  getMaterialStock,
  getStockMovements,
  createMaterialIssue,
} from '@/controllers/inventory';
import { Router } from 'express';

const inventoryRouter: any = Router();

// Inventory item master list
inventoryRouter.get('/items', listInventoryItems);

// Project-wise stock
inventoryRouter.get('/stock/project/:projectId', getProjectStock);

// Material-wise stock
inventoryRouter.get('/stock/material/:inventoryItemId', getMaterialStock);

// Raw stock ledger / audit trail
inventoryRouter.get('/movements', getStockMovements);

// Record material issued/used on a project (stock OUT)
inventoryRouter.post('/issue', createMaterialIssue);

export { inventoryRouter };
