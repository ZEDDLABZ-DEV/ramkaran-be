/**
 * @openapi
 * /inventory/items:
 *   get:
 *     tags: [Inventory]
 *     summary: List the inventory item master
 *     description: >-
 *       Returns every distinct material tracked in inventory. Items are created automatically
 *       (matched by name, case-insensitive) the first time a GRN receives that material.
 *       Viewable by Admin, Supervisor, and Accountant.
 *     responses:
 *       200:
 *         description: Inventory items fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/InventoryItem' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /inventory/stock/project/{projectId}:
 *   get:
 *     tags: [Inventory]
 *     summary: Get project-wise stock
 *     description: >-
 *       Current stock for every material at one project, derived as sum(IN) - sum(OUT) from the
 *       stock movement ledger. Stock is project-locked — never shared or transferred across projects.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Project stock fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/ProjectStock' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /inventory/stock/material/{inventoryItemId}:
 *   get:
 *     tags: [Inventory]
 *     summary: Get material-wise stock
 *     description: Current stock for one material, broken down per project.
 *     parameters:
 *       - name: inventoryItemId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Material stock fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/MaterialStock' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /inventory/movements:
 *   get:
 *     tags: [Inventory]
 *     summary: List stock movements (audit trail)
 *     description: Raw stock ledger entries, newest first. Optionally filter by project, item, or movement type.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: inventoryItemId
 *         in: query
 *         schema: { type: string }
 *       - name: type
 *         in: query
 *         schema: { $ref: '#/components/schemas/StockMovementType' }
 *     responses:
 *       200:
 *         description: Stock movements fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/StockMovement' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /inventory/issue:
 *   post:
 *     tags: [Inventory]
 *     summary: Record material issued/used on a project (stock OUT)
 *     description: >-
 *       Supervisor or Admin only. Quantity cannot exceed the project's current stock for that material.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, inventoryItemId, quantity]
 *             properties:
 *               projectId: { type: string }
 *               inventoryItemId: { type: string }
 *               quantity: { type: number, example: 30 }
 *               notes: { type: string, example: Used for foundation work }
 *     responses:
 *       201:
 *         description: Material issue recorded successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/StockMovement' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
export {};
