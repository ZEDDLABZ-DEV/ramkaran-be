/**
 * @openapi
 * /grn:
 *   post:
 *     tags: [GRN]
 *     summary: Create a GRN from a purchase order
 *     description: >-
 *       Records goods received against a purchase order. The PO must be in `SENT`, `APPROVED`
 *       or `PARTIALLY_RECEIVED` status. Received quantities cannot exceed ordered quantities.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [purchaseOrderId, receivedBy, items]
 *             properties:
 *               purchaseOrderId: { type: string }
 *               receivedBy: { type: string, example: Site Supervisor }
 *               receivedDate: { type: string, format: date-time }
 *               remarks: { type: string }
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [purchaseOrderItemId, receivedQuantity]
 *                   properties:
 *                     purchaseOrderItemId: { type: string }
 *                     receivedQuantity: { type: number, example: 80 }
 *                     damagedQuantity: { type: number, example: 2 }
 *                     remarks: { type: string }
 *     responses:
 *       201:
 *         description: GRN created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/GRN' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   get:
 *     tags: [GRN]
 *     summary: List GRNs
 *     parameters:
 *       - name: status
 *         in: query
 *         schema: { $ref: '#/components/schemas/GRNStatus' }
 *       - name: purchaseOrderId
 *         in: query
 *         schema: { type: string }
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: GRNs fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/GRN' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /grn/{id}:
 *   get:
 *     tags: [GRN]
 *     summary: Get a GRN by ID
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: GRN fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/GRN' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   put:
 *     tags: [GRN]
 *     summary: Update a GRN
 *     description: Only GRNs in `PENDING` status can be updated. Providing `items` replaces existing items.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               receivedBy: { type: string }
 *               receivedDate: { type: string, format: date-time }
 *               remarks: { type: string }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     purchaseOrderItemId: { type: string }
 *                     receivedQuantity: { type: number }
 *                     damagedQuantity: { type: number }
 *                     remarks: { type: string }
 *     responses:
 *       200:
 *         description: GRN updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/GRN' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [GRN]
 *     summary: Delete a GRN
 *     description: Only GRNs in `PENDING` or `REJECTED` status can be deleted. Recalculates PO status.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: GRN deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /grn/{id}/status:
 *   patch:
 *     tags: [GRN]
 *     summary: Update GRN status
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { $ref: '#/components/schemas/GRNStatus' }
 *     responses:
 *       200:
 *         description: GRN status updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/GRN' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /grn/purchase-order/{purchaseOrderId}:
 *   get:
 *     tags: [GRN]
 *     summary: Get GRNs by purchase order
 *     parameters:
 *       - name: purchaseOrderId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: GRNs fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/GRN' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /grn/project/{projectId}:
 *   get:
 *     tags: [GRN]
 *     summary: Get GRNs by project
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: GRNs fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/GRN' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /grn/summary/purchase-order/{purchaseOrderId}:
 *   get:
 *     tags: [GRN]
 *     summary: Get GRN summary for a purchase order
 *     description: Aggregated ordered / received / damaged / pending quantities per PO item.
 *     parameters:
 *       - name: purchaseOrderId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: GRN summary fetched successfully.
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
 *                         purchaseOrder:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             poNumber: { type: string }
 *                             vendorName: { type: string, nullable: true }
 *                             status: { $ref: '#/components/schemas/PurchaseOrderStatus' }
 *                             totalAmount: { type: number }
 *                         summary:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               itemId: { type: string }
 *                               itemName: { type: string }
 *                               orderedQuantity: { type: number }
 *                               receivedQuantity: { type: number }
 *                               damagedQuantity: { type: number }
 *                               pendingQuantity: { type: number }
 *                         totalGRNs: { type: integer }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
