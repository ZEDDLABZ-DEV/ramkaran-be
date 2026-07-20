/**
 * @openapi
 * /boq/upload:
 *   post:
 *     tags: [BOQ]
 *     summary: Upload a BOQ file and auto-generate tasks
 *     description: >-
 *       Uploads a Bill of Quantities spreadsheet to S3, parses it, and generates project tasks
 *       (and subtasks) via the AI pipeline. Send as `multipart/form-data` with a `file` field.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file, projectId]
 *             properties:
 *               file: { type: string, format: binary, description: 'BOQ spreadsheet (.xlsx/.xls)' }
 *               projectId: { type: string }
 *     responses:
 *       200:
 *         description: BOQ uploaded and tasks created successfully.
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
 *                         project:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             name: { type: string }
 *                             clientName: { type: string }
 *                             projectId: { type: string }
 *                         boqId: { type: string }
 *                         tasksCreated: { type: integer, example: 12 }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *
 * /boq/download/{id}:
 *   get:
 *     tags: [BOQ]
 *     summary: Get a signed download URL for a BOQ
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Download URL generated successfully.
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
 *                         downloadUrl: { type: string }
 *                         fileName: { type: string }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /boq/project/{projectId}:
 *   get:
 *     tags: [BOQ]
 *     summary: Get all BOQs for a project
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: BOQs fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/BOQ' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /boq/project/{projectId}/file:
 *   get:
 *     tags: [BOQ]
 *     summary: Get the latest BOQ file for a project (with download URL)
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: BOQ file retrieved successfully.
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
 *                         id: { type: string }
 *                         fileName: { type: string }
 *                         status: { $ref: '#/components/schemas/BOQStatus' }
 *                         tasksGenerated: { type: integer }
 *                         downloadUrl: { type: string }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /boq/{id}:
 *   get:
 *     tags: [BOQ]
 *     summary: Get a BOQ by ID
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: BOQ fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/BOQ' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
