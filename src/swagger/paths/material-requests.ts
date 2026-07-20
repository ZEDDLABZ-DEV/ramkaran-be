/**
 * @openapi
 * /material-requests:
 *   post:
 *     tags: [Material Requests]
 *     summary: Create a material request
 *     description: Requires the `create_material_requests` permission. Must include at least one item.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, title, items]
 *             properties:
 *               projectId: { type: string }
 *               title: { type: string, example: 'Cement & Steel for Phase 1' }
 *               description: { type: string }
 *               priority: { $ref: '#/components/schemas/Priority' }
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [itemName, quantity, unit]
 *                   properties:
 *                     itemName: { type: string, example: Cement }
 *                     quantity: { type: number, example: 100 }
 *                     unit: { type: string, example: bags }
 *                     estimatedCost: { type: number, example: 350 }
 *                     remarks: { type: string }
 *     responses:
 *       201:
 *         description: Material request created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/MaterialRequest' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   get:
 *     tags: [Material Requests]
 *     summary: List material requests
 *     description: Requires the `view_material_requests` permission. Supports filtering.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: status
 *         in: query
 *         schema: { $ref: '#/components/schemas/MaterialReqStatus' }
 *       - name: priority
 *         in: query
 *         schema: { $ref: '#/components/schemas/Priority' }
 *     responses:
 *       200:
 *         description: Material requests fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/MaterialRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /material-requests/{id}:
 *   get:
 *     tags: [Material Requests]
 *     summary: Get a material request by ID
 *     description: Requires the `view_material_requests` permission.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Material request fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/MaterialRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   put:
 *     tags: [Material Requests]
 *     summary: Update a material request
 *     description: Requires the `update_material_requests` permission.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               priority: { $ref: '#/components/schemas/Priority' }
 *               status: { $ref: '#/components/schemas/MaterialReqStatus' }
 *     responses:
 *       200:
 *         description: Material request updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/MaterialRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Material Requests]
 *     summary: Delete a material request
 *     description: Requires the `delete_material_requests` permission. Items are cascade-deleted.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Material request deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /material-requests/{id}/status:
 *   patch:
 *     tags: [Material Requests]
 *     summary: Update material request status
 *     description: Requires the `update_material_requests` permission.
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
 *               status: { $ref: '#/components/schemas/MaterialReqStatus' }
 *     responses:
 *       200:
 *         description: Material request status updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/MaterialRequest' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /material-requests/project/{projectId}:
 *   get:
 *     tags: [Material Requests]
 *     summary: Get material requests by project
 *     description: Requires the `view_material_requests` permission.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Material requests fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/MaterialRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /material-requests/{id}/items:
 *   post:
 *     tags: [Material Requests]
 *     summary: Add an item to a material request
 *     description: Requires the `update_material_requests` permission.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [itemName, quantity, unit]
 *             properties:
 *               itemName: { type: string }
 *               quantity: { type: number }
 *               unit: { type: string }
 *               estimatedCost: { type: number }
 *               remarks: { type: string }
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
 *                     data: { $ref: '#/components/schemas/MaterialRequestItem' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /material-requests/items/{itemId}:
 *   put:
 *     tags: [Material Requests]
 *     summary: Update a material request item
 *     description: Requires the `update_material_requests` permission.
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
 *               quantity: { type: number }
 *               unit: { type: string }
 *               estimatedCost: { type: number }
 *               remarks: { type: string }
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
 *                     data: { $ref: '#/components/schemas/MaterialRequestItem' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Material Requests]
 *     summary: Delete a material request item
 *     description: Requires the `update_material_requests` permission.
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
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
