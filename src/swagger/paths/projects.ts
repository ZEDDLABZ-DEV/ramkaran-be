/**
 * @openapi
 * /projects:
 *   get:
 *     tags: [Projects]
 *     summary: Get my projects
 *     description: Returns projects created by (or supervised by) the current user.
 *     parameters:
 *       - name: projectType
 *         in: query
 *         required: false
 *         description: "`managed` / `supervisor` / `supervised` returns projects where the user is the manager; anything else returns projects the user created."
 *         schema: { type: string, enum: [managed, supervisor, supervised, created] }
 *     responses:
 *       200:
 *         description: My Projects Fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Project' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *   post:
 *     tags: [Projects]
 *     summary: Create a project
 *     description: Requires the `create_projects` permission. Omit `managerId` to make yourself the manager.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, description, startDate, endDate, budget, location]
 *             properties:
 *               name: { type: string, example: Skyline Towers }
 *               description: { type: string, example: '20-storey residential complex' }
 *               startDate: { type: string, format: date-time, example: '2026-01-01T00:00:00.000Z' }
 *               endDate: { type: string, format: date-time, example: '2026-12-31T00:00:00.000Z' }
 *               managerId: { type: string, nullable: true, description: 'User id of the manager; omit to use yourself.' }
 *               clientName: { type: string, example: ABC Developers }
 *               budget: { type: string, example: '5000000' }
 *               contractValue: { type: number, nullable: true, example: 5500000, description: 'Client contract value (used by the Books module).' }
 *               location: { type: string, example: Mumbai }
 *     responses:
 *       201:
 *         description: Project Created!
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Project' }
 *       400:
 *         description: Invalid managerId or failed to create.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /projects/all:
 *   get:
 *     tags: [Projects]
 *     summary: Get all projects
 *     description: Returns every project with manager, team, and computed task progress. Requires the `view_projects` permission.
 *     responses:
 *       200:
 *         description: All Projects Fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         allOf:
 *                           - $ref: '#/components/schemas/Project'
 *                           - type: object
 *                             properties:
 *                               progress: { type: number, example: 42.5 }
 *                               completedTasks: { type: integer, example: 5 }
 *                               totalTasks: { type: integer, example: 12 }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /projects/assign-team:
 *   post:
 *     tags: [Projects]
 *     summary: Assign a team to a project
 *     description: Requires the `update_projects` permission.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, teamId]
 *             properties:
 *               projectId: { type: string }
 *               teamId: { type: string }
 *     responses:
 *       200:
 *         description: Project Assigned to team.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /projects/unassign-team:
 *   post:
 *     tags: [Projects]
 *     summary: Unassign a team from a project
 *     description: Requires the `update_projects` permission.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId]
 *             properties:
 *               projectId: { type: string }
 *     responses:
 *       200:
 *         description: Project unassigned from team.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Project' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *
 * /projects/{id}:
 *   put:
 *     tags: [Projects]
 *     summary: Update a project
 *     description: Partial update. Requires the `update_projects` permission.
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
 *               clientName: { type: string }
 *               budget: { type: string }
 *               contractValue: { type: number, nullable: true }
 *               location: { type: string }
 *               status: { $ref: '#/components/schemas/ProjectStatus' }
 *               startDate: { type: string, format: date-time }
 *               endDate: { type: string, format: date-time }
 *               managerId: { type: string }
 *     responses:
 *       200:
 *         description: Project updated successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 */

export {};
