import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';
import { components } from './components';

const PORT = process.env.PORT || 8000;

/**
 * Glob patterns that point swagger-jsdoc at the annotation files.
 *
 * `__dirname` resolves to `src/swagger` when running with ts-node (dev) and to
 * `dist/swagger` when running the compiled build, so both `.ts` and `.js`
 * variants are covered. New endpoints are picked up automatically as soon as
 * their JSDoc `@openapi` block is added under `paths/`.
 */
const apis = [
  path.join(__dirname, 'paths/*.ts'),
  path.join(__dirname, 'paths/*.js'),
];

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Ramkaran Construction Management API',
      version: '1.0.0',
      description:
        'Complete REST API for the Ramkaran construction management platform: ' +
        'authentication, users & labour, projects, teams, tasks, roles & permissions, ' +
        'material requests, purchase orders, GRNs, vendors, budgets, BOQ processing and file storage.\n\n' +
        '**Authentication:** most endpoints require a JWT Bearer token obtained from ' +
        '`POST /v1/api/auth/login`. Click **Authorize** and paste the token.\n\n' +
        '**Response envelope:** successful responses use `{ "success": true, "message": string, "data": any }`. ' +
        'Errors use `{ "success": false, "message": string }`.',
      contact: { name: 'Ramkaran Backend' },
      license: { name: 'MIT' },
    },
    servers: [
      { url: `http://localhost:${PORT}/v1/api`, description: 'Local development' },
      { url: '/v1/api', description: 'Current host (relative)' },
    ],
    tags: [
      { name: 'Health', description: 'Service health checks' },
      { name: 'Auth', description: 'Authentication & session' },
      { name: 'Users', description: 'Users & labour management' },
      { name: 'Projects', description: 'Project lifecycle' },
      { name: 'Teams', description: 'Teams & members' },
      { name: 'Tasks', description: 'Task management' },
      { name: 'Roles & Permissions', description: 'RBAC configuration' },
      { name: 'Material Requests', description: 'Material requisitions & items' },
      { name: 'Purchase Orders', description: 'Purchase orders & items' },
      { name: 'GRN', description: 'Goods Received Notes' },
      { name: 'Vendors', description: 'Vendor management' },
      { name: 'Units', description: 'Admin-managed units of measurement (Bags, Tons, Kg, etc.) for MR/PO/GRN item dropdowns' },
      { name: 'Budget', description: 'Daily budgets & expenses' },
      { name: 'Books', description: 'Project finance: fund allocations, client payments, site expenses & summary' },
      { name: 'Labour Attendance', description: 'Daily labour attendance, advances, salary calculation & reports' },
      { name: 'Inventory', description: 'Project-wise & material-wise stock tracking, driven by GRN receipts and material issues' },
      { name: 'BOQ', description: 'Bill of Quantities upload & processing' },
      { name: 'Files', description: 'Project file storage' },
      { name: 'AI', description: 'AI-assisted BOQ task generation' },
    ],
    components: components as any,
    security: [{ bearerAuth: [] }],
  },
  apis,
};

export const swaggerSpec = swaggerJsdoc(options) as Record<string, unknown>;

export default swaggerSpec;
