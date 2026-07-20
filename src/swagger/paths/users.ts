/**
 * @openapi
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: List all users
 *     description: Returns all users with their auth login method and role. Requires JWT.
 *     responses:
 *       200:
 *         description: Users fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/User' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *
 * /users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Get a user by ID
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: User fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/User' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   put:
 *     tags: [Users]
 *     summary: Update a user
 *     description: Updates arbitrary user fields (partial). Requires JWT.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string, example: John Doe }
 *               email: { type: string, format: email }
 *               phone: { type: string }
 *               gender: { type: string }
 *               dateOfBirth: { type: string, nullable: true }
 *               status: { $ref: '#/components/schemas/Status' }
 *               roleId: { type: string }
 *     responses:
 *       201:
 *         description: User updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/User' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *
 * /users/labour:
 *   post:
 *     tags: [Users]
 *     summary: Add a labour
 *     description: >-
 *       Creates a labour record. Accepts JSON or `multipart/form-data`. When sending documents,
 *       use file fields `aadhaarFront`, `aadhaarBack`, `panFront`, `panBack` (uploaded to S3).
 *       `name`, `address`, `gender` and `age` (>= 18) are required.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, address, gender, age]
 *             properties:
 *               name: { type: string, example: Ramesh Kumar }
 *               phone: { type: string, example: '+919888877766' }
 *               email: { type: string, format: email }
 *               address: { type: string, example: '123 Main St' }
 *               age: { type: integer, example: 32 }
 *               gender: { type: string, example: male }
 *               experience: { type: string, example: '5 years' }
 *               skills: { type: array, items: { type: string }, example: [masonry, plumbing] }
 *               aadhaarNumber: { type: string }
 *               panNumber: { type: string }
 *               rateDayShift: { type: number, example: 800 }
 *               rateEveningShift: { type: number, example: 900 }
 *               rateNightShift: { type: number, example: 1000 }
 *               rateLateNightShift: { type: number, example: 1200 }
 *               status: { type: string, enum: [ACTIVE, INACTIVE] }
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, address, gender, age]
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               address: { type: string }
 *               age: { type: integer }
 *               gender: { type: string }
 *               experience: { type: string }
 *               skills: { type: string, description: 'JSON array or comma-separated list' }
 *               aadhaarNumber: { type: string }
 *               panNumber: { type: string }
 *               aadhaarFront: { type: string, format: binary }
 *               aadhaarBack: { type: string, format: binary }
 *               panFront: { type: string, format: binary }
 *               panBack: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Labour added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Labour' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       503:
 *         description: Document upload requires AWS S3 configuration.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *
 * /users/labour/{id}:
 *   put:
 *     tags: [Users]
 *     summary: Update a labour
 *     description: Partial update of a labour. Supports JSON or `multipart/form-data` (same file fields as create).
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               address: { type: string }
 *               age: { type: integer }
 *               gender: { type: string }
 *               skills: { type: array, items: { type: string } }
 *               experience: { type: string }
 *               aadhaarNumber: { type: string }
 *               panNumber: { type: string }
 *               rateDayShift: { type: number }
 *               rateEveningShift: { type: number }
 *               rateNightShift: { type: number }
 *               rateLateNightShift: { type: number }
 *               verificationStatus: { $ref: '#/components/schemas/LabourVerificationStatus' }
 *               status: { $ref: '#/components/schemas/Status' }
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               aadhaarFront: { type: string, format: binary }
 *               aadhaarBack: { type: string, format: binary }
 *               panFront: { type: string, format: binary }
 *               panBack: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Labour updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Labour' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /users/labour/{id}/approval:
 *   patch:
 *     tags: [Users]
 *     summary: Approve or reject a labour (admin only)
 *     description: >-
 *       Admin-only. Approves or rejects a labour submitted by non-admin users.
 *       Labours added by admins are auto-approved on creation. Approval sets
 *       status to ACTIVE; rejection sets status to INACTIVE.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [verificationStatus]
 *             properties:
 *               verificationStatus:
 *                 type: string
 *                 enum: [APPROVED, REJECTED]
 *     responses:
 *       200:
 *         description: Labour approval updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Labour' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /users/list/labours:
 *   get:
 *     tags: [Users]
 *     summary: List all labours
 *     responses:
 *       200:
 *         description: Labours fetched successfully.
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
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /users/list/managers:
 *   get:
 *     tags: [Users]
 *     summary: List all managers
 *     description: Returns users whose role name is `manager`.
 *     responses:
 *       200:
 *         description: Managers fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/User' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

export {};
