/**
 * @openapi
 * /budget/assign:
 *   post:
 *     tags: [Budget]
 *     summary: Assign a daily budget to a supervisor for a project (admin)
 *     description: Requires the `manage_budget` permission. Upserts by supervisor + project + date.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [supervisorId, projectId, date, amount]
 *             properties:
 *               supervisorId: { type: string }
 *               projectId: { type: string }
 *               date: { type: string, format: date-time, example: '2026-07-04T00:00:00.000Z' }
 *               amount: { type: number, example: 10000 }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Budget assigned successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/DailyBudget' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /budget/all:
 *   get:
 *     tags: [Budget]
 *     summary: List all budgets (admin)
 *     description: Requires the `manage_budget` permission. Includes computed `totalSpent` and `remaining`.
 *     parameters:
 *       - name: supervisorId
 *         in: query
 *         schema: { type: string }
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: startDate
 *         in: query
 *         schema: { type: string, format: date }
 *       - name: endDate
 *         in: query
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Budgets fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/DailyBudget' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /budget/summary:
 *   get:
 *     tags: [Budget]
 *     summary: Get budget summary/stats (admin)
 *     description: Requires the `manage_budget` permission.
 *     parameters:
 *       - name: supervisorId
 *         in: query
 *         schema: { type: string }
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: startDate
 *         in: query
 *         schema: { type: string, format: date }
 *       - name: endDate
 *         in: query
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Budget summary fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         totalBudget: { type: number }
 *                         totalSpent: { type: number }
 *                         totalRemaining: { type: number }
 *                         totalEntries: { type: integer }
 *                         supervisorBreakdown:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               supervisorId: { type: string }
 *                               name: { type: string }
 *                               budget: { type: number }
 *                               spent: { type: number }
 *                               remaining: { type: number }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /budget/{id}:
 *   delete:
 *     tags: [Budget]
 *     summary: Delete a daily budget (admin)
 *     description: Requires the `manage_budget` permission.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Budget deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /budget/my:
 *   get:
 *     tags: [Budget]
 *     summary: Get my budgets (supervisor)
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: startDate
 *         in: query
 *         schema: { type: string, format: date }
 *       - name: endDate
 *         in: query
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: My budgets fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/DailyBudget' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /budget/expense:
 *   post:
 *     tags: [Budget]
 *     summary: Add an expense to a daily budget (supervisor)
 *     description: The budget must belong to the current user and the expense must not exceed the remaining amount.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [dailyBudgetId, amount, description]
 *             properties:
 *               dailyBudgetId: { type: string }
 *               amount: { type: number, example: 1500 }
 *               description: { type: string, example: 'Cement purchase' }
 *               category: { type: string, example: materials }
 *     responses:
 *       201:
 *         description: Expense added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/BudgetExpense' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: You can only add expenses to your own budget.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /budget/expense/{id}:
 *   delete:
 *     tags: [Budget]
 *     summary: Delete an expense (supervisor)
 *     description: You can only delete your own expenses.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Expense deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: You can only delete your own expenses.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
