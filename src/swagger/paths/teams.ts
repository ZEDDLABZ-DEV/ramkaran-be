/**
 * @openapi
 * /teams:
 *   post:
 *     tags: [Teams]
 *     summary: Create a team
 *     description: Creates a team and optionally adds labour members.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, leadId, description]
 *             properties:
 *               name: { type: string, example: Site Team A }
 *               description: { type: string, example: 'Team for tower B' }
 *               leadId: { type: string, description: 'User id of the team lead' }
 *               labourIds:
 *                 type: array
 *                 items: { type: string }
 *                 description: Labour ids to add as members.
 *                 example: [clx_labour_1, clx_labour_2]
 *     responses:
 *       201:
 *         description: Team created.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Team' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /teams/all:
 *   get:
 *     tags: [Teams]
 *     summary: List all teams
 *     description: Returns all teams with lead info and member counts.
 *     responses:
 *       200:
 *         description: Team Fetched.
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
 *                           - $ref: '#/components/schemas/Team'
 *                           - type: object
 *                             properties:
 *                               lead: { type: object, properties: { id: { type: string }, name: { type: string } } }
 *                               _count: { type: object, properties: { TeamPeoples: { type: integer } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /teams/add-member:
 *   post:
 *     tags: [Teams]
 *     summary: Add members to a team
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [labourIds, teamId]
 *             properties:
 *               teamId: { type: string }
 *               labourIds: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Team members added.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { type: object, properties: { count: { type: integer, example: 2 } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /teams/assign-project:
 *   put:
 *     tags: [Teams]
 *     summary: Assign a project to a team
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
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /teams/members/{teamId}:
 *   get:
 *     tags: [Teams]
 *     summary: Get members of a team
 *     parameters:
 *       - name: teamId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Team members fetched.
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
 *                         type: object
 *                         properties:
 *                           id: { type: string }
 *                           name: { type: string }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /teams/assign-labour:
 *   post:
 *     tags: [Teams]
 *     summary: Assign labour to a project
 *     description: Assigns one or more labours directly to a project. Already-assigned labours are skipped (append semantics).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, labourIds]
 *             properties:
 *               projectId: { type: string }
 *               labourIds:
 *                 type: array
 *                 items: { type: string }
 *                 example: [clx_labour_1, clx_labour_2]
 *     responses:
 *       200:
 *         description: Labour assigned to project.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { type: object, properties: { count: { type: integer, example: 2 } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /teams/project-labours:
 *   put:
 *     tags: [Teams]
 *     summary: Update labours assigned to a project
 *     description: Replaces the project's labour assignments with the given list — labours not in the array are removed, new ones are added. Send an empty array to unassign all labours.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, labourIds]
 *             properties:
 *               projectId: { type: string }
 *               labourIds:
 *                 type: array
 *                 items: { type: string }
 *                 example: [clx_labour_1, clx_labour_3]
 *     responses:
 *       200:
 *         description: Project labours updated.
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
 *                         added: { type: integer, example: 1 }
 *                         removed: { type: integer, example: 2 }
 *                         total: { type: integer, example: 3 }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /teams/project-labours/{projectId}:
 *   get:
 *     tags: [Teams]
 *     summary: Get labours assigned to a project
 *     description: Returns the full labour details of all labours assigned to the given project.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Project labours fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Labour' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

export {};
