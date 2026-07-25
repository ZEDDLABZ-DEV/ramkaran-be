/**
 * Reusable OpenAPI 3.0 components: security schemes, schemas (mirroring the
 * Prisma models), common query/path parameters and shared error responses.
 *
 * These are kept as a plain object (rather than JSDoc comments) so they can be
 * strongly referenced from the annotation files via `$ref: '#/components/...'`.
 */

const timestamp = { type: 'string', format: 'date-time' } as const;

export const components = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'JWT issued by `POST /v1/api/auth/login`. Send it as `Authorization: Bearer <token>`.',
    },
  },

  schemas: {
    /* ----------------------------- Envelopes ----------------------------- */
    SuccessResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Operation successful' },
        data: {
          nullable: true,
          description: 'Payload — shape depends on the endpoint.',
        },
      },
      required: ['success', 'message'],
    },
    ErrorResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Something went wrong' },
      },
      required: ['message'],
    },
    UnauthorizedResponse: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized User' },
      },
    },

    /* ------------------------------- Enums ------------------------------- */
    LoginMethod: { type: 'string', enum: ['EMAIL', 'PHONE'] },
    Priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
    TaskStatus: {
      type: 'string',
      enum: ['NOTSTARTED', 'INPROGRESS', 'COMPLETED', 'ACTIONREQUIRED', 'ONHOLD'],
    },
    LabourVerificationStatus: {
      type: 'string',
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
    },
    Status: {
      type: 'string',
      enum: ['ACTIVE', 'INACTIVE', 'BLOCKED', 'BUSY', 'ACTIONREQUIRED'],
    },
    ProjectStatus: {
      type: 'string',
      enum: [
        'NOTSTARTED',
        'INPROGRESS',
        'PAUSED',
        'COMPLETED',
        'ACTIONREQUIRED',
        'ONHOLD',
        'CANCELLED',
      ],
    },
    MaterialReqStatus: {
      type: 'string',
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'ORDERED', 'DELIVERED', 'CANCELLED'],
    },
    BOQStatus: {
      type: 'string',
      enum: ['PENDING', 'PROCESSING', 'PROCESSED', 'FAILED'],
    },
    PurchaseOrderStatus: {
      type: 'string',
      description:
        'POs are created directly as APPROVED (Admin both drafts and approves in one step). ' +
        'No DRAFT/PENDING review stage exists.',
      enum: [
        'APPROVED',
        'SENT',
        'PARTIALLY_RECEIVED',
        'RECEIVED',
        'CANCELLED',
      ],
    },
    GRNStatus: {
      type: 'string',
      enum: ['PENDING', 'COMPLETED', 'PARTIALLY_RECEIVED', 'REJECTED'],
    },
    VendorType: {
      type: 'string',
      description:
        'Admin-managed vendor type name. Fetch valid values from GET /vendors/types. ' +
        'Defaults include MATERIAL_SUPPLIER, LABOR_CONTRACTOR, SERVICE_PROVIDER, EQUIPMENT_RENTAL, TRANSPORTER.',
      example: 'MATERIAL_SUPPLIER',
    },
    VendorTypeEntry: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'ELECTRICAL_CONTRACTOR' },
        description: { type: 'string', nullable: true, example: 'Electrical Contractor' },
        status: { $ref: '#/components/schemas/Status' },
        createdById: { type: 'string', nullable: true },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    VendorApprovalStatus: {
      type: 'string',
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
    },
    Unit: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'Bags' },
        status: { $ref: '#/components/schemas/Status' },
        createdById: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    VendorStatus: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'BLOCKED'] },
    ClientPaymentType: {
      type: 'string',
      enum: ['ADVANCE', 'RUNNING_BILL', 'FINAL_BILL'],
    },
    FundAllocationStatus: { type: 'string', enum: ['OPEN', 'CLOSED'] },
    AttendanceStatus: { type: 'string', enum: ['PRESENT', 'ABSENT'] },
    AdvanceFundSource: {
      type: 'string',
      enum: ['DAILY_BUDGET', 'FUND_ALLOCATION'],
      description:
        'Where the advance cash was deducted from: the giver\'s daily-budget pool ' +
        '(today first, then older remaining balances), or their fund allocations ' +
        'when the budget pool is insufficient.',
    },
    ShiftType: {
      type: 'string',
      enum: ['DAY', 'EVENING', 'NIGHT', 'LATE_NIGHT'],
      description:
        'Predefined shifts: DAY 9 AM - 5 PM (8h), EVENING 5 PM - 11 PM (6h), ' +
        'NIGHT 11 PM - 1 AM (2h), LATE_NIGHT 1 AM - 5 AM (4h).',
    },

    /* ------------------------------ Models ------------------------------- */
    User: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'clx123abc' },
        email: { type: 'string', format: 'email', example: 'john@example.com' },
        name: { type: 'string', example: 'John Doe' },
        phone: { type: 'string', example: '+919999000001' },
        gender: { type: 'string', example: 'male' },
        dateOfBirth: { type: 'string', nullable: true, example: '1990-01-01' },
        status: { $ref: '#/components/schemas/Status' },
        roleId: { type: 'string', nullable: true },
        createdAt: timestamp,
      },
    },
    Labour: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'Ramesh Kumar' },
        phone: { type: 'string', nullable: true },
        email: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        age: { type: 'integer', nullable: true, example: 32 },
        gender: { type: 'string', nullable: true },
        skills: { type: 'array', items: { type: 'string' }, example: ['masonry', 'plumbing'] },
        experience: { type: 'string', nullable: true, example: '5 years' },
        aadhaarNumber: { type: 'string', nullable: true },
        aadhaarFrontUrl: { type: 'string', nullable: true },
        aadhaarBackUrl: { type: 'string', nullable: true },
        panNumber: { type: 'string', nullable: true },
        panFrontUrl: { type: 'string', nullable: true },
        panBackUrl: { type: 'string', nullable: true },
        rateDayShift: { type: 'number', format: 'float', example: 800 },
        rateEveningShift: { type: 'number', format: 'float', example: 900 },
        rateNightShift: { type: 'number', format: 'float', example: 1000 },
        rateLateNightShift: { type: 'number', format: 'float', example: 1200 },
        verificationStatus: { $ref: '#/components/schemas/LabourVerificationStatus' },
        status: { $ref: '#/components/schemas/Status' },
        addedbyId: { type: 'string' },
        createdAt: timestamp,
      },
    },
    ShiftConfigEntry: {
      type: 'object',
      properties: {
        type: { $ref: '#/components/schemas/ShiftType' },
        label: { type: 'string', example: 'Day' },
        timing: { type: 'string', example: '9 AM - 5 PM' },
        hours: { type: 'number', example: 8 },
      },
    },
    LabourAttendance: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        labourId: { type: 'string' },
        date: { type: 'string', format: 'date', example: '2026-07-15' },
        status: { $ref: '#/components/schemas/AttendanceStatus' },
        shifts: {
          type: 'array',
          items: { $ref: '#/components/schemas/ShiftType' },
          description: 'Shifts worked; empty when ABSENT.',
        },
        overtimeHours: { type: 'number', format: 'float', example: 1.5 },
        absentReason: { type: 'string', nullable: true, example: 'Sick leave' },
        markedById: { type: 'string' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    LabourAdvance: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        labourId: { type: 'string' },
        amount: { type: 'number', format: 'float', example: 2000 },
        date: timestamp,
        notes: { type: 'string', nullable: true },
        givenById: { type: 'string' },
        fundedFrom: { $ref: '#/components/schemas/AdvanceFundSource' },
        budgetExpenses: {
          type: 'array',
          description: 'Funding chunks taken from daily budgets (when fundedFrom = DAILY_BUDGET).',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              dailyBudgetId: { type: 'string' },
              amount: { type: 'number' },
            },
          },
        },
        siteExpenses: {
          type: 'array',
          description: 'Funding chunks taken from fund allocations (when fundedFrom = FUND_ALLOCATION).',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              fundAllocationId: { type: 'string', nullable: true },
              amount: { type: 'number' },
            },
          },
        },
        createdAt: timestamp,
      },
    },
    LabourSalary: {
      type: 'object',
      description: 'Per-labour salary breakdown for a date range.',
      properties: {
        labour: { $ref: '#/components/schemas/Labour' },
        presentDays: { type: 'integer', example: 22 },
        absentDays: { type: 'integer', example: 3 },
        totalShifts: { type: 'integer', example: 25 },
        shiftEarnings: { type: 'number', example: 20000 },
        overtimeHours: { type: 'number', example: 6.5 },
        overtimeEarnings: { type: 'number', example: 650 },
        grossSalary: { type: 'number', example: 20650 },
        advancesDeducted: { type: 'number', example: 3000 },
        netPayable: { type: 'number', example: 17650 },
      },
    },
    Project: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        createdById: { type: 'string' },
        name: { type: 'string', example: 'Skyline Towers' },
        clientName: { type: 'string', example: 'ABC Developers' },
        budget: { type: 'string', example: '5000000' },
        contractValue: {
          type: 'number',
          format: 'float',
          nullable: true,
          example: 5500000,
          description: 'Client contract value. Falls back to `budget` on the client when missing/zero.',
        },
        location: { type: 'string', example: 'Mumbai' },
        projectId: { type: 'string', example: 'PROJ-SKYL-1234' },
        teamId: { type: 'string', nullable: true },
        description: { type: 'string' },
        startDate: timestamp,
        endDate: timestamp,
        status: { $ref: '#/components/schemas/ProjectStatus' },
        managerId: { type: 'string' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    Team: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'Site Team A' },
        description: { type: 'string' },
        leadId: { type: 'string' },
        status: { $ref: '#/components/schemas/Status' },
        createdById: { type: 'string' },
        createdAt: timestamp,
      },
    },
    SubTask: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        taskId: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string', nullable: true },
        status: { $ref: '#/components/schemas/TaskStatus' },
        progress: { type: 'integer', example: 0 },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    Task: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'Foundation work' },
        description: { type: 'string' },
        assignedToId: {
          type: 'string',
          nullable: true,
          description: 'Assigned supervisor — references User.id (manager).',
        },
        dueDate: timestamp,
        priority: { $ref: '#/components/schemas/Priority' },
        taskProgress: { type: 'integer', example: 0 },
        status: { $ref: '#/components/schemas/TaskStatus' },
        projectId: { type: 'string' },
        attachments: { type: 'array', items: { type: 'string' } },
        createdById: { type: 'string' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    TaskProgressReport: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        taskId: { type: 'string' },
        date: timestamp,
        description: { type: 'string', example: 'Completed brickwork on the east wall' },
        hoursWorked: { type: 'number', example: 8 },
        issues: {
          type: 'string',
          nullable: true,
          example: 'Cement delivery was delayed by 2 hours',
        },
        images: {
          type: 'array',
          items: { type: 'string', format: 'uri' },
          description: 'S3 URLs of uploaded work-progress photos.',
        },
        reportedById: { type: 'string', description: 'User who filed the report.' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    Role: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'manager' },
        description: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    Permission: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'view_projects' },
        description: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    MaterialRequestItem: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        materialRequestId: { type: 'string' },
        itemName: { type: 'string', example: 'Cement' },
        quantity: { type: 'number', format: 'float', example: 100 },
        unit: { type: 'string', example: 'bags' },
        estimatedCost: { type: 'number', format: 'float', nullable: true, example: 350 },
        remarks: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    MaterialRequest: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        requestedBy: { type: 'string' },
        title: { type: 'string', example: 'Cement & Steel for Phase 1' },
        description: { type: 'string', nullable: true },
        status: { $ref: '#/components/schemas/MaterialReqStatus' },
        priority: { $ref: '#/components/schemas/Priority' },
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/MaterialRequestItem' },
        },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    BOQ: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        fileName: { type: 'string', example: 'boq-phase1.xlsx' },
        fileUrl: { type: 'string' },
        uploadedById: { type: 'string', nullable: true },
        status: { $ref: '#/components/schemas/BOQStatus' },
        tasksGenerated: { type: 'integer', example: 12 },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    ProjectFile: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        fileName: { type: 'string' },
        fileUrl: { type: 'string' },
        fileSize: { type: 'integer', example: 204800 },
        mimeType: { type: 'string', example: 'application/pdf' },
        uploadedById: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    Vendor: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'BuildWell Supplies' },
        vendorType: { $ref: '#/components/schemas/VendorType' },
        approvalStatus: { $ref: '#/components/schemas/VendorApprovalStatus' },
        contactPerson: { type: 'string', nullable: true },
        phone: { type: 'string', nullable: true },
        email: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        city: { type: 'string', nullable: true },
        state: { type: 'string', nullable: true },
        country: { type: 'string', nullable: true },
        zipCode: { type: 'string', nullable: true },
        gstNumber: { type: 'string', nullable: true },
        panNumber: { type: 'string', nullable: true },
        bankName: { type: 'string', nullable: true },
        accountHolderName: { type: 'string', nullable: true },
        accountNumber: { type: 'string', nullable: true },
        ifscCode: { type: 'string', nullable: true },
        gstCertificateUrl: { type: 'string', nullable: true },
        cancelledChequeUrl: { type: 'string', nullable: true },
        agreementQuotationUrl: { type: 'string', nullable: true },
        panCardUrl: { type: 'string', nullable: true },
        status: { $ref: '#/components/schemas/VendorStatus' },
        rating: { type: 'number', format: 'float', nullable: true, example: 4.5 },
        notes: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    PurchaseOrderItem: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        purchaseOrderId: { type: 'string' },
        itemName: { type: 'string', example: 'Cement' },
        description: { type: 'string', nullable: true },
        quantity: { type: 'number', format: 'float', example: 100 },
        unit: { type: 'string', example: 'bags' },
        unitPrice: { type: 'number', format: 'float', example: 350 },
        totalPrice: { type: 'number', format: 'float', example: 35000 },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    PurchaseOrder: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        poNumber: { type: 'string', example: 'PO-2607-0001' },
        materialRequestId: { type: 'string' },
        vendorId: { type: 'string', nullable: true },
        vendorName: { type: 'string', nullable: true },
        vendorContact: { type: 'string', nullable: true },
        vendorEmail: { type: 'string', nullable: true },
        vendorAddress: { type: 'string', nullable: true },
        status: { $ref: '#/components/schemas/PurchaseOrderStatus' },
        totalAmount: { type: 'number', format: 'float', example: 35000 },
        notes: { type: 'string', nullable: true },
        expectedDelivery: { type: 'string', format: 'date-time', nullable: true },
        createdById: { type: 'string', nullable: true },
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/PurchaseOrderItem' },
        },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    GRNItem: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        grnId: { type: 'string' },
        purchaseOrderItemId: { type: 'string' },
        orderedQuantity: { type: 'number', format: 'float', example: 100 },
        receivedQuantity: { type: 'number', format: 'float', example: 80 },
        damagedQuantity: { type: 'number', format: 'float', example: 2 },
        pendingQuantity: { type: 'number', format: 'float', example: 20 },
        remarks: { type: 'string', nullable: true },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    GRN: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        grnNumber: { type: 'string', example: 'GRN-2607-0001' },
        purchaseOrderId: { type: 'string' },
        receivedDate: timestamp,
        receivedBy: { type: 'string', example: 'Site Supervisor' },
        status: { $ref: '#/components/schemas/GRNStatus' },
        remarks: { type: 'string', nullable: true },
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/GRNItem' },
        },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    BudgetExpense: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        dailyBudgetId: { type: 'string' },
        amount: { type: 'number', format: 'float', example: 1500 },
        description: { type: 'string', example: 'Cement purchase' },
        category: { type: 'string', nullable: true, example: 'materials' },
        spentById: { type: 'string' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    StockMovementType: {
      type: 'string',
      enum: ['IN', 'OUT'],
    },
    InventoryItem: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string', example: 'Cement OPC 53' },
        unit: { type: 'string', nullable: true, example: 'bag' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    StockMovement: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        inventoryItemId: { type: 'string' },
        projectId: { type: 'string' },
        type: { $ref: '#/components/schemas/StockMovementType' },
        quantity: { type: 'number', format: 'float', example: 45 },
        unit: { type: 'string', nullable: true, example: 'bag' },
        referenceType: { type: 'string', example: 'GRN' },
        referenceId: { type: 'string', nullable: true },
        notes: { type: 'string', nullable: true },
        createdById: { type: 'string', nullable: true },
        createdAt: timestamp,
      },
    },
    ProjectStock: {
      type: 'object',
      properties: {
        project: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            projectId: { type: 'string' },
          },
        },
        stock: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              inventoryItemId: { type: 'string' },
              name: { type: 'string', example: 'Cement OPC 53' },
              unit: { type: 'string', nullable: true, example: 'bag' },
              currentStock: { type: 'number', format: 'float', example: 15 },
            },
          },
        },
      },
    },
    MaterialStock: {
      type: 'object',
      properties: {
        inventoryItem: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string', example: 'Cement OPC 53' },
            unit: { type: 'string', nullable: true, example: 'bag' },
          },
        },
        stock: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              projectId: { type: 'string' },
              projectName: { type: 'string' },
              currentStock: { type: 'number', format: 'float', example: 15 },
            },
          },
        },
      },
    },
    DailyBudget: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        date: timestamp,
        amount: { type: 'number', format: 'float', example: 10000 },
        description: { type: 'string', nullable: true },
        projectId: { type: 'string' },
        supervisorId: { type: 'string' },
        assignedById: { type: 'string' },
        expenses: {
          type: 'array',
          items: { $ref: '#/components/schemas/BudgetExpense' },
        },
        totalSpent: { type: 'number', format: 'float', example: 4500 },
        remaining: { type: 'number', format: 'float', example: 5500 },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    FundAllocation: {
      type: 'object',
      description:
        'Cash allocated by admin to a supervisor for a project. `spentAmount`, `remainingAmount` and `status` are derived from linked expenses at query time.',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        supervisorId: { type: 'string' },
        supervisorName: { type: 'string', example: 'Rahul Sharma' },
        date: timestamp,
        amount: { type: 'number', format: 'float', example: 50000 },
        purpose: { type: 'string', example: 'Weekly Site Expenses' },
        notes: { type: 'string', nullable: true },
        createdAt: timestamp,
        spentAmount: { type: 'number', format: 'float', example: 37000 },
        remainingAmount: { type: 'number', format: 'float', example: 13000 },
        status: { $ref: '#/components/schemas/FundAllocationStatus' },
      },
    },
    ClientPayment: {
      type: 'object',
      description: 'Money received from the client for a project.',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        date: timestamp,
        type: { $ref: '#/components/schemas/ClientPaymentType' },
        amount: { type: 'number', format: 'float', example: 500000 },
        referenceNumber: { type: 'string', nullable: true, example: 'UTR12345' },
        notes: { type: 'string', nullable: true },
        createdById: { type: 'string' },
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
    SiteExpense: {
      type: 'object',
      description:
        'Supervisor daily site expense, optionally linked to a fund allocation via `fundAllocationId`.',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        supervisorId: { type: 'string' },
        supervisorName: { type: 'string', example: 'Rahul Sharma' },
        fundAllocationId: { type: 'string', nullable: true },
        date: timestamp,
        category: { type: 'string', example: 'Room Rent' },
        amount: { type: 'number', format: 'float', example: 12000 },
        description: { type: 'string', nullable: true },
        createdAt: timestamp,
      },
    },
    ProjectExpense: {
      type: 'object',
      description:
        'Direct admin expense against a project, paid from company funds. Independent of supervisor fund allocations — never affects an allocation balance. `createdById`/`createdByName` are taken from the authenticated admin.',
      properties: {
        id: { type: 'string' },
        projectId: { type: 'string' },
        date: timestamp,
        amount: { type: 'number', format: 'float', example: 25000 },
        notes: { type: 'string', example: 'Cement purchase for block A' },
        createdById: { type: 'string' },
        createdByName: { type: 'string', example: 'Super Admin' },
        createdAt: timestamp,
      },
    },
    ProjectFinanceSummary: {
      type: 'object',
      description:
        'Aggregated finance figures for the project dashboard. Values may be negative (e.g. overspend) and are returned as-is. Expenses are split into two streams: `siteFundExpenses` (supervisor site expenses) and `adminProjectExpenses` (direct admin project expenses). `totalExpenses`/`cashBalance` are kept for backward compatibility and mirror `siteFundExpenses`/`cashWithSupervisor`.',
      properties: {
        projectId: { type: 'string' },
        contractValue: { type: 'number', example: 5000000 },
        budget: { type: 'number', example: 4000000 },
        totalAllocated: { type: 'number', example: 150000 },
        totalExpenses: { type: 'number', example: 87000 },
        siteFundExpenses: { type: 'number', example: 87000 },
        adminProjectExpenses: { type: 'number', example: 25000 },
        totalProjectExpenses: { type: 'number', example: 112000 },
        totalReceived: { type: 'number', example: 1500000 },
        cashBalance: { type: 'number', example: 63000 },
        cashWithSupervisor: { type: 'number', example: 63000 },
        outstandingAmount: { type: 'number', example: 3500000 },
        expectedProfit: { type: 'number', example: 1000000 },
        currentProfit: { type: 'number', example: 1388000 },
      },
    },
  },

  parameters: {
    IdPath: {
      name: 'id',
      in: 'path',
      required: true,
      description: 'Resource identifier (cuid).',
      schema: { type: 'string' },
    },
  },

  responses: {
    BadRequest: {
      description: 'Bad request — validation failed or invalid input.',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
          example: { success: false, message: 'Missing required fields' },
        },
      },
    },
    Unauthorized: {
      description: 'Missing or invalid JWT.',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/UnauthorizedResponse' },
          example: { message: 'Unauthorized User' },
        },
      },
    },
    Forbidden: {
      description: 'Authenticated but lacks the required permission/role.',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
          example: { message: 'Insufficient Permissions' },
        },
      },
    },
    NotFound: {
      description: 'Resource not found.',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
          example: { success: false, message: 'Resource not found' },
        },
      },
    },
    ServerError: {
      description: 'Unexpected server error.',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
          example: { success: false, message: 'Internal server error' },
        },
      },
    },
  },
} as const;

export default components;
