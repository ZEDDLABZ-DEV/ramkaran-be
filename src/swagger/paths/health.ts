/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Service health check
 *     description: Returns a plain message indicating the backend is up. This route is mounted at the host root (not under `/v1/api`) and requires no authentication.
 *     security: []
 *     servers:
 *       - url: http://localhost:8000
 *         description: Host root
 *     responses:
 *       200:
 *         description: Backend is healthy.
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *             example: "🚀 Backend is healthy"
 *
 * /:
 *   get:
 *     tags: [Health]
 *     summary: API root
 *     description: Root endpoint confirming the API is running. Mounted at the host root, no authentication required.
 *     security: []
 *     servers:
 *       - url: http://localhost:8000
 *         description: Host root
 *     responses:
 *       200:
 *         description: API is running.
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *             example: "🚀 API is running"
 */

export {};
