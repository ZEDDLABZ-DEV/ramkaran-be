import {
  createAllocation,
  getAllocations,
  getMyOpenAllocations,
  deleteAllocation,
  createPayment,
  getPayments,
  deletePayment,
  createExpense,
  updateExpense,
  getExpenses,
  deleteExpense,
  createProjectExpense,
  getProjectExpenses,
  deleteProjectExpense,
  getProjectFinanceSummary,
} from '@/controllers/books';
import { Router } from 'express';

const booksRouter: any = Router();

// Fund allocations
booksRouter.post('/allocations', createAllocation);
booksRouter.get('/allocations/open', getMyOpenAllocations);
booksRouter.get('/allocations', getAllocations);
booksRouter.delete('/allocations/:id', deleteAllocation);

// Client payments
booksRouter.post('/payments', createPayment);
booksRouter.get('/payments', getPayments);
booksRouter.delete('/payments/:id', deletePayment);

// Site expenses
booksRouter.post('/expenses', createExpense);
booksRouter.get('/expenses', getExpenses);
booksRouter.put('/expenses/:id', updateExpense);
booksRouter.delete('/expenses/:id', deleteExpense);

// Admin project expenses (direct expenses from company funds, admin-only)
booksRouter.post('/project-expenses', createProjectExpense);
booksRouter.get('/project-expenses', getProjectExpenses);
booksRouter.delete('/project-expenses/:id', deleteProjectExpense);

// Project finance summary
booksRouter.get('/projects/:projectId/summary', getProjectFinanceSummary);

export { booksRouter };
