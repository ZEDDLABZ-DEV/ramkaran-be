/**
 * @openapi
 * /purchase-orders:
 *   post:
 *     tags: [Purchase Orders]
 *     summary: Create a purchase order
 *     description: >-
 *       Creates a PO from a material request. Admin-only. The PO is created directly in `APPROVED`
 *       status — there is no DRAFT/PENDING review stage, since only Admin drafts and approves POs.
 *       Provide either `vendorId` (an approved, active vendor) or free-text vendor details.
 *       If `items` are omitted, items are derived from the material request.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [materialRequestId]
 *             properties:
 *               materialRequestId: { type: string }
 *               vendorId: { type: string, nullable: true }
 *               vendorName: { type: string }
 *               vendorContact: { type: string }
 *               vendorEmail: { type: string }
 *               vendorAddress: { type: string }
 *               notes: { type: string }
 *               expectedDelivery: { type: string, format: date-time }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     itemName: { type: string }
 *                     description: { type: string }
 *                     quantity: { type: number }
 *                     unit: { type: string }
 *                     unitPrice: { type: number }
 *     responses:
 *       201:
 *         description: Purchase order created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/PurchaseOrder' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   get:
 *     tags: [Purchase Orders]
 *     summary: List purchase orders
 *     parameters:
 *       - name: status
 *         in: query
 *         schema: { $ref: '#/components/schemas/PurchaseOrderStatus' }
 *       - name: vendorId
 *         in: query
 *         schema: { type: string }
 *       - name: vendorName
 *         in: query
 *         description: Case-insensitive match against free-text vendor name or linked vendor name.
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Purchase orders fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/PurchaseOrder' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /purchase-orders/material-request/{materialRequestId}:
 *   get:
 *     tags: [Purchase Orders]
 *     summary: Get purchase orders by material request
 *     parameters:
 *       - name: materialRequestId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Purchase orders fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/PurchaseOrder' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /purchase-orders/{id}:
 *   get:
 *     tags: [Purchase Orders]
 *     summary: Get a purchase order by ID
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Purchase order fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/PurchaseOrder' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   put:
 *     tags: [Purchase Orders]
 *     summary: Update a purchase order
 *     description: Only POs still in `APPROVED` status (not yet sent to the vendor) can be updated.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               vendorId: { type: string }
 *               vendorName: { type: string }
 *               vendorContact: { type: string }
 *               vendorEmail: { type: string }
 *               vendorAddress: { type: string }
 *               notes: { type: string }
 *               expectedDelivery: { type: string, format: date-time }
 *               status: { $ref: '#/components/schemas/PurchaseOrderStatus' }
 *     responses:
 *       200:
 *         description: Purchase order updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/PurchaseOrder' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Purchase Orders]
 *     summary: Delete a purchase order
 *     description: Only purchase orders still in `APPROVED` status (not yet sent to the vendor) can be deleted.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Purchase order deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /purchase-orders/{id}/status:
 *   patch:
 *     tags: [Purchase Orders]
 *     summary: Update purchase order status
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
 *               status: { $ref: '#/components/schemas/PurchaseOrderStatus' }
 *     responses:
 *       200:
 *         description: Purchase order status updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/PurchaseOrder' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /purchase-orders/{id}/items:
 *   post:
 *     tags: [Purchase Orders]
 *     summary: Add an item to a purchase order
 *     description: Only allowed while the PO is still in `APPROVED` status (not yet sent to the vendor).
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [itemName, quantity, unit, unitPrice]
 *             properties:
 *               itemName: { type: string }
 *               description: { type: string }
 *               quantity: { type: number }
 *               unit: { type: string }
 *               unitPrice: { type: number }
 *     responses:
 *       201:
 *         description: Item added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/PurchaseOrderItem' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /purchase-orders/items/{itemId}:
 *   put:
 *     tags: [Purchase Orders]
 *     summary: Update a purchase order item
 *     description: Only allowed while the parent PO is still in `APPROVED` status (not yet sent to the vendor).
 *     parameters:
 *       - name: itemId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               itemName: { type: string }
 *               description: { type: string }
 *               quantity: { type: number }
 *               unit: { type: string }
 *               unitPrice: { type: number }
 *     responses:
 *       200:
 *         description: Item updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/PurchaseOrderItem' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Purchase Orders]
 *     summary: Delete a purchase order item
 *     description: Only allowed while the parent PO is still in `APPROVED` status (not yet sent to the vendor).
 *     parameters:
 *       - name: itemId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Item deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
