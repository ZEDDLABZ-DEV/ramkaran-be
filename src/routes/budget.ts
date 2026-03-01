import {
  assignBudget,
  getAllBudgets,
  getMyBudgets,
  addExpense,
  deleteExpense,
  deleteBudget,
  getBudgetSummary,
} from '@/controllers/budget';
import { authorize } from '@/middleware/Permissions';
import { Router } from 'express';

const budgetRouter: any = Router();

// Admin routes
budgetRouter.post('/assign', authorize(['manage_budget']), assignBudget);
budgetRouter.get('/all', authorize(['manage_budget']), getAllBudgets);
budgetRouter.get('/summary', authorize(['manage_budget']), getBudgetSummary);
budgetRouter.delete('/:id', authorize(['manage_budget']), deleteBudget);

// Supervisor routes
budgetRouter.get('/my', getMyBudgets);
budgetRouter.post('/expense', addExpense);
budgetRouter.delete('/expense/:id', deleteExpense);

export { budgetRouter };
