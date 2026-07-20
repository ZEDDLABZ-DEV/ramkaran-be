/**
 * @openapi
 * /books/allocations:
 *   post:
 *     tags: [Books]
 *     summary: Allocate cash to a supervisor (admin)
 *     description: >
 *       Admin only. Creates a fund allocation for a project supervisor.
 *       `supervisorName` is resolved server-side; `spentAmount`, `remainingAmount`
 *       and `status` are derived and returned on every allocation.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, supervisorId, date, amount, purpose]
 *             properties:
 *               projectId: { type: string }
 *               supervisorId: { type: string }
 *               date: { type: string, format: date-time, example: '2026-07-05T00:00:00Z' }
 *               amount: { type: number, example: 50000 }
 *               purpose: { type: string, example: 'Weekly Site Expenses' }
 *               notes: { type: string, nullable: true }
 *     responses:
 *       201:
 *         description: Fund allocation created.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/FundAllocation' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Validation error (amount must be > 0, purpose required).
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   get:
 *     tags: [Books]
 *     summary: List fund allocations (admin)
 *     description: Admin only. Sorted by `date` descending. `status` is derived from linked expenses.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by project (main use case).
 *       - name: supervisorId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by supervisor.
 *       - name: status
 *         in: query
 *         schema: { $ref: '#/components/schemas/FundAllocationStatus' }
 *         description: Filter by derived status.
 *     responses:
 *       200:
 *         description: Fund allocations fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/FundAllocation' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /books/allocations/open:
 *   get:
 *     tags: [Books]
 *     summary: My open fund allocations (supervisor)
 *     description: >
 *       Returns allocations belonging to the authenticated user with derived
 *       status `OPEN`, across all projects. Used by the supervisor's daily
 *       expense screen to pick which allocation to spend from.
 *     responses:
 *       200:
 *         description: Open fund allocations fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/FundAllocation' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /books/allocations/{id}:
 *   delete:
 *     tags: [Books]
 *     summary: Delete a fund allocation (admin)
 *     description: Admin only. Rejected with 400 when any expense is linked to the allocation.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Fund allocation deleted.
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
 *                         deleted: { type: boolean, example: true }
 *       400:
 *         description: Expenses are linked to this allocation.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /books/payments:
 *   post:
 *     tags: [Books]
 *     summary: Record a client payment (admin/accountant)
 *     description: Admin or Accountant. `type` is parsed case-insensitively and stored canonically (e.g. `RUNNING_BILL`).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, date, type, amount]
 *             properties:
 *               projectId: { type: string }
 *               date: { type: string, format: date-time, example: '2026-07-05T00:00:00Z' }
 *               type: { $ref: '#/components/schemas/ClientPaymentType' }
 *               amount: { type: number, example: 250000 }
 *               referenceNumber: { type: string, nullable: true, example: 'UTR12345' }
 *               notes: { type: string, nullable: true }
 *     responses:
 *       201:
 *         description: Client payment recorded.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/ClientPayment' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Validation error (amount must be > 0, type must be a valid enum value).
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   get:
 *     tags: [Books]
 *     summary: List client payments (admin/accountant)
 *     description: Admin or Accountant. Sorted by `date` descending.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by project.
 *     responses:
 *       200:
 *         description: Client payments fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/ClientPayment' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /books/payments/{id}:
 *   delete:
 *     tags: [Books]
 *     summary: Delete a client payment (admin)
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Client payment deleted.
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
 *                         deleted: { type: boolean, example: true }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /books/expenses:
 *   post:
 *     tags: [Books]
 *     summary: Create a site expense (supervisor/admin)
 *     description: >
 *       `supervisorId`/`supervisorName` are taken from the authenticated user.
 *       When `fundAllocationId` is provided, the allocation must exist, belong to the
 *       same project, and belong to the authenticated supervisor (admins bypass the
 *       ownership check). Rejected with 422 when the expense would overspend the allocation.
 *       `description` is required for the `Others` category.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, date, category, amount]
 *             properties:
 *               projectId: { type: string }
 *               fundAllocationId: { type: string, nullable: true }
 *               date: { type: string, format: date-time, example: '2026-07-05T00:00:00Z' }
 *               category: { type: string, example: 'Room Rent' }
 *               amount: { type: number, example: 12000 }
 *               description: { type: string, nullable: true }
 *     responses:
 *       201:
 *         description: Expense created.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/SiteExpense' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: Fund allocation does not belong to you.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Validation error (amount, allocation project mismatch, overspend, missing description for Others).
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   get:
 *     tags: [Books]
 *     summary: List site expenses (supervisor/admin)
 *     description: >
 *       Admins see all expenses; supervisors only their own. Sorted by `date` descending.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by project.
 *       - name: fundAllocationId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by allocation (linked expenses list on an allocation card).
 *       - name: supervisorId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by supervisor (admin only).
 *       - name: from
 *         in: query
 *         schema: { type: string, format: date-time }
 *         description: Start of date range.
 *       - name: to
 *         in: query
 *         schema: { type: string, format: date-time }
 *         description: End of date range.
 *     responses:
 *       200:
 *         description: Expenses fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/SiteExpense' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /books/expenses/{id}:
 *   put:
 *     tags: [Books]
 *     summary: Update a site expense (supervisor own / admin any)
 *     description: >
 *       Supervisors can only update their own expenses. Set `fundAllocationId` to
 *       null to unlink; omit to keep the current link. Allocation ownership,
 *       project match and overspend rules are re-validated.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               projectId: { type: string }
 *               fundAllocationId: { type: string, nullable: true }
 *               date: { type: string, format: date-time }
 *               category: { type: string, example: 'Gas' }
 *               amount: { type: number, example: 800 }
 *               description: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: Expense updated.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/SiteExpense' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: You can only update your own expenses.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Validation error.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   delete:
 *     tags: [Books]
 *     summary: Delete a site expense (supervisor own / admin any)
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Expense deleted.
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
 *                         deleted: { type: boolean, example: true }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: You can only delete your own expenses.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /books/project-expenses:
 *   post:
 *     tags: [Books]
 *     summary: Record a project expense (admin/accountant)
 *     description: >
 *       Admin or Accountant. Direct expense against a project paid from company funds
 *       (e.g. material purchases, contractor payments, office costs). Completely
 *       independent of supervisor fund allocations and daily budgets — it never
 *       reduces an allocation's remaining balance. `createdById` and
 *       `createdByName` are taken from the authenticated user; any values in
 *       the body are ignored.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, date, amount, notes]
 *             properties:
 *               projectId: { type: string }
 *               date: { type: string, format: date-time, example: '2026-07-08T00:00:00.000Z' }
 *               amount: { type: number, example: 25000 }
 *               notes: { type: string, example: 'Cement purchase for block A' }
 *     responses:
 *       201:
 *         description: Project expense recorded.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/ProjectExpense' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Validation error (amount must be > 0, notes required non-empty, date must be a valid ISO date).
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   get:
 *     tags: [Books]
 *     summary: List project expenses (admin/accountant)
 *     description: Admin or Accountant. Sorted by `date` descending, then `createdAt` descending.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *         description: Filter by project.
 *       - name: from
 *         in: query
 *         schema: { type: string, format: date-time }
 *         description: Start of date range (on `date`).
 *       - name: to
 *         in: query
 *         schema: { type: string, format: date-time }
 *         description: End of date range (on `date`).
 *     responses:
 *       200:
 *         description: Project expenses fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/ProjectExpense' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /books/project-expenses/{id}:
 *   delete:
 *     tags: [Books]
 *     summary: Delete an admin project expense (admin)
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Project expense deleted.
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
 *                         deleted: { type: boolean, example: true }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /books/projects/{projectId}/summary:
 *   get:
 *     tags: [Books]
 *     summary: Project finance summary (admin)
 *     description: >
 *       Admin only. Aggregated dashboard figures. The two expense streams are
 *       kept separate: `siteFundExpenses` (supervisor site expenses) and
 *       `adminProjectExpenses` (direct admin project expenses). Formulas:
 *       `totalProjectExpenses = siteFundExpenses + adminProjectExpenses`,
 *       `cashWithSupervisor = totalAllocated - siteFundExpenses` (admin expenses never affect it),
 *       `outstandingAmount = contractValue - totalReceived`,
 *       `expectedProfit = contractValue - budget`,
 *       `currentProfit = totalReceived - totalProjectExpenses`.
 *       `totalExpenses` and `cashBalance` are kept for backward compatibility and
 *       mirror `siteFundExpenses` and `cashWithSupervisor`.
 *       `contractValue` falls back to `budget` when missing/zero. Values may be negative and are returned as-is.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Project finance summary fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/ProjectFinanceSummary' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
