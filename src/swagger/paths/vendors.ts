/**
 * @openapi
 * /vendors:
 *   post:
 *     tags: [Vendors]
 *     summary: Create a vendor
 *     description: >-
 *       Creates a vendor. Accepts `multipart/form-data` with optional document files
 *       (`gstCertificate`, `cancelledCheque`, `agreementQuotation`, `panCard`) uploaded to S3,
 *       or the equivalent `*Url` string fields in a JSON body. Vendors created by non-admins
 *       start in `PENDING` approval status.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: BuildWell Supplies }
 *               vendorType: { $ref: '#/components/schemas/VendorType' }
 *               contactPerson: { type: string }
 *               phone: { type: string }
 *               email: { type: string, format: email }
 *               address: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               country: { type: string }
 *               zipCode: { type: string }
 *               gstNumber: { type: string }
 *               panNumber: { type: string }
 *               bankName: { type: string }
 *               accountHolderName: { type: string }
 *               accountNumber: { type: string }
 *               ifscCode: { type: string }
 *               notes: { type: string }
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               vendorType: { type: string }
 *               contactPerson: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               address: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               country: { type: string }
 *               zipCode: { type: string }
 *               gstNumber: { type: string }
 *               panNumber: { type: string }
 *               bankName: { type: string }
 *               accountHolderName: { type: string }
 *               accountNumber: { type: string }
 *               ifscCode: { type: string }
 *               notes: { type: string }
 *               gstCertificate: { type: string, format: binary }
 *               cancelledCheque: { type: string, format: binary }
 *               agreementQuotation: { type: string, format: binary }
 *               panCard: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Vendor created / submitted for approval.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Vendor' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       502:
 *         description: Failed to upload vendor documents to S3.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       503:
 *         description: Document upload requires AWS S3 configuration.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   get:
 *     tags: [Vendors]
 *     summary: List vendors
 *     parameters:
 *       - name: status
 *         in: query
 *         schema: { $ref: '#/components/schemas/VendorStatus' }
 *       - name: approvalStatus
 *         in: query
 *         schema: { $ref: '#/components/schemas/VendorApprovalStatus' }
 *       - name: search
 *         in: query
 *         description: Case-insensitive search over name, email, phone, contact, city, GST and PAN.
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Vendors fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Vendor' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /vendors/active:
 *   get:
 *     tags: [Vendors]
 *     summary: List active, approved vendors
 *     description: Lightweight list for dropdowns (id, name, type, contact, phone, email).
 *     responses:
 *       200:
 *         description: Active vendors fetched successfully.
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
 *                           vendorType: { $ref: '#/components/schemas/VendorType' }
 *                           contactPerson: { type: string, nullable: true }
 *                           phone: { type: string, nullable: true }
 *                           email: { type: string, nullable: true }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /vendors/types:
 *   post:
 *     tags: [Vendors]
 *     summary: Create a vendor type (admin only)
 *     description: >-
 *       Adds a vendor type to the admin-managed catalogue used by the vendor
 *       form's Vendor Type dropdown. Only administrators can create types.
 *       Names are unique (case-insensitive).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: 'ELECTRICAL_CONTRACTOR' }
 *               description: { type: string, example: 'Electrical Contractor' }
 *     responses:
 *       201:
 *         description: Vendor type created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/VendorTypeEntry' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *   get:
 *     tags: [Vendors]
 *     summary: List vendor types
 *     description: Active vendor types for the vendor form's Vendor Type dropdown.
 *     responses:
 *       200:
 *         description: Vendor types fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/VendorTypeEntry' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /vendors/{id}:
 *   get:
 *     tags: [Vendors]
 *     summary: Get a vendor by ID
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Vendor fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Vendor' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   put:
 *     tags: [Vendors]
 *     summary: Update a vendor
 *     description: Partial update. Same multipart file fields as create.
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
 *               vendorType: { $ref: '#/components/schemas/VendorType' }
 *               contactPerson: { type: string }
 *               phone: { type: string }
 *               email: { type: string }
 *               address: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               country: { type: string }
 *               zipCode: { type: string }
 *               gstNumber: { type: string }
 *               panNumber: { type: string }
 *               bankName: { type: string }
 *               accountHolderName: { type: string }
 *               accountNumber: { type: string }
 *               ifscCode: { type: string }
 *               rating: { type: number }
 *               notes: { type: string }
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               gstCertificate: { type: string, format: binary }
 *               cancelledCheque: { type: string, format: binary }
 *               agreementQuotation: { type: string, format: binary }
 *               panCard: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Vendor updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Vendor' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Vendors]
 *     summary: Delete a vendor
 *     description: Fails if the vendor has any purchase orders (set status to INACTIVE instead).
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Vendor deleted successfully.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /vendors/{id}/stats:
 *   get:
 *     tags: [Vendors]
 *     summary: Get vendor statistics
 *     description: PO counts, financials, on-time delivery % and damage rate.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Vendor statistics fetched successfully.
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
 *                         vendor: { type: object }
 *                         purchaseOrders: { type: object }
 *                         financial: { type: object }
 *                         performance: { type: object }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /vendors/{id}/status:
 *   patch:
 *     tags: [Vendors]
 *     summary: Update vendor status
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
 *               status: { $ref: '#/components/schemas/VendorStatus' }
 *     responses:
 *       200:
 *         description: Vendor status updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Vendor' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /vendors/{id}/approval:
 *   patch:
 *     tags: [Vendors]
 *     summary: Approve or reject a vendor (admin only)
 *     description: Admin-only. Approving sets status ACTIVE; rejecting sets status INACTIVE.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [approvalStatus]
 *             properties:
 *               approvalStatus: { type: string, enum: [APPROVED, REJECTED] }
 *     responses:
 *       200:
 *         description: Vendor approved / rejected.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Vendor' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

export {};
