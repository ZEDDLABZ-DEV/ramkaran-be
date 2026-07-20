/**
 * @openapi
 * /tasks:
 *   post:
 *     tags: [Tasks]
 *     summary: Create a task
 *     description: >-
 *       Creates a task under a project. Accepts only the fields available on the app's
 *       Create Task form. `status` (defaults to `NOTSTARTED`) and `taskProgress` (defaults to `0`)
 *       are set automatically and cannot be provided on creation.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, projectId, assignedToId, priority, dueDate, description]
 *             properties:
 *               name: { type: string, description: 'Task Name', example: 'Task 1' }
 *               projectId: { type: string, description: 'Project' }
 *               assignedToId: { type: string, description: 'Assign Supervisor — user (manager) id from GET /users/list/managers' }
 *               priority: { $ref: '#/components/schemas/Priority' }
 *               dueDate: { type: string, format: date-time, description: 'Due Date', example: '2026-07-16T00:00:00.000Z' }
 *               description: { type: string, description: 'Task Description', example: 'This is first task' }
 *     responses:
 *       201:
 *         description: Task created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Task' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   get:
 *     tags: [Tasks]
 *     summary: List all tasks
 *     responses:
 *       200:
 *         description: Tasks fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /tasks/my:
 *   get:
 *     tags: [Tasks]
 *     summary: Get tasks assigned to me
 *     responses:
 *       200:
 *         description: My tasks fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /tasks/created-by-me:
 *   get:
 *     tags: [Tasks]
 *     summary: Get tasks created by me
 *     responses:
 *       200:
 *         description: Tasks created by me fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get a task by ID
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Task fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   put:
 *     tags: [Tasks]
 *     summary: Update a task
 *     description: Partial update of a task.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               assignedToId: { type: string }
 *               dueDate: { type: string, format: date-time }
 *               priority: { $ref: '#/components/schemas/Priority' }
 *               taskProgress: { type: integer }
 *               status: { $ref: '#/components/schemas/TaskStatus' }
 *               attachments: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Task updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Tasks]
 *     summary: Delete a task
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Task deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /tasks/{id}/progress-reports:
 *   post:
 *     tags: [Tasks]
 *     summary: Add a daily progress report to a task
 *     description: >-
 *       Files a daily progress report against a task (Daily Progress screen).
 *       Send as `multipart/form-data`. `issues` and `images` are optional;
 *       up to 10 images can be attached under the `images` field and are
 *       uploaded to S3.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [date, description, hours]
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 description: 'Select Date'
 *                 example: '2026-07-10'
 *               description:
 *                 type: string
 *                 description: 'Work Description — the work completed today'
 *                 example: 'Completed brickwork on the east wall'
 *               hours:
 *                 type: number
 *                 description: 'Hours Worked (0–24)'
 *                 example: 8
 *               issues:
 *                 type: string
 *                 description: 'Issues / Blockers (optional)'
 *                 example: 'Cement delivery was delayed by 2 hours'
 *               images:
 *                 type: array
 *                 description: 'Photos of work progress (optional, max 10, images only, 10MB each)'
 *                 items: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Progress report added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/TaskProgressReport' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   get:
 *     tags: [Tasks]
 *     summary: List progress reports of a task
 *     description: Returns all daily progress reports of a task, newest first.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Progress reports fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/TaskProgressReport' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /tasks/project/{projectId}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get tasks by project ID
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Tasks fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

export {};
