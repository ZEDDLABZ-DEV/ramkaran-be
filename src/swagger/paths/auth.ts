/**
 * @openapi
 * /auth/signup:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     description: Creates a `User` and associated `Auth` record. Public endpoint (no JWT required).
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name, phone, gender, roleId]
 *             properties:
 *               email: { type: string, format: email, example: john@example.com }
 *               password: { type: string, format: password, example: Secret@123 }
 *               name: { type: string, example: John Doe }
 *               phone: { type: string, example: '+919999000002' }
 *               gender: { type: string, example: male }
 *               roleId: { type: string, example: clx_role_id }
 *               dateOfBirth: { type: string, nullable: true, example: '1990-01-01' }
 *               loginWith: { $ref: '#/components/schemas/LoginMethod' }
 *     responses:
 *       201:
 *         description: Signup successful.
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
 *                         email: { type: string }
 *                         role: { type: string, nullable: true }
 *                         name: { type: string }
 *             example:
 *               success: true
 *               message: Signup successful
 *               data: { id: clx123, email: john@example.com, role: null, name: John Doe }
 *       400:
 *         description: User already exists with this Email / Phone.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *             example: { message: 'User already exists with this Email / Phone' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in and obtain a JWT
 *     description: Validates credentials and returns a signed JWT. Public endpoint.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [login, password]
 *             properties:
 *               login:
 *                 type: string
 *                 description: Email or phone used at signup.
 *                 example: john@example.com
 *               password: { type: string, format: password, example: Secret@123 }
 *     responses:
 *       200:
 *         description: Login successful.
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
 *                         token: { type: string, example: eyJhbGciOiJIUzI1NiIsIn... }
 *             example:
 *               success: true
 *               message: Login successful
 *               data: { token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... }
 *       401:
 *         description: Invalid login or password.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *             example: { success: false, message: 'Invalid login or password' }
 *
 * /auth/create-password:
 *   post:
 *     tags: [Auth]
 *     summary: Set / reset a user's password
 *     description: Hashes and stores a new password for the given user. Public endpoint.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password, userId]
 *             properties:
 *               password: { type: string, format: password, example: NewSecret@123 }
 *               userId: { type: string, example: clx123 }
 *     responses:
 *       201:
 *         description: Password created.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *             example: { success: true, message: Password Created }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get the current authenticated user
 *     description: Returns the logged-in user's profile, role and flattened permissions. Requires a valid JWT.
 *     responses:
 *       200:
 *         description: User details fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       allOf:
 *                         - $ref: '#/components/schemas/User'
 *                         - type: object
 *                           properties:
 *                             role:
 *                               type: object
 *                               properties:
 *                                 id: { type: string }
 *                                 name: { type: string }
 *                             permissions:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   id: { type: string }
 *                                   name: { type: string }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */

export {};
