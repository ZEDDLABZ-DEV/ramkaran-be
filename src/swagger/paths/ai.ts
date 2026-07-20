/**
 * @openapi
 * /ai:
 *   post:
 *     tags: [AI]
 *     summary: Upload a BOQ for AI task generation
 *     description: >-
 *       Public endpoint (no JWT required). Uploads a BOQ spreadsheet (`file` field, `multipart/form-data`),
 *       stores it in S3, parses it and generates tasks/subtasks for the given project via the AI pipeline.
 *     security: []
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
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */

export {};
