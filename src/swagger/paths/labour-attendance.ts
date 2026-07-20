/**
 * @openapi
 * /labour-attendance/shifts:
 *   get:
 *     tags: [Labour Attendance]
 *     summary: Predefined shift options
 *     description: >
 *       Returns the predefined shift catalogue (type, label, timing, duration in
 *       hours) so the app can render shift selection chips from the backend
 *       instead of hardcoding them. Overtime hourly rate is derived as
 *       `shift rate / shift hours`.
 *     responses:
 *       200:
 *         description: Shift configuration fetched.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/ShiftConfigEntry' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /labour-attendance/mark:
 *   post:
 *     tags: [Labour Attendance]
 *     summary: Mark attendance for a project + date (bulk upsert)
 *     description: >
 *       Marks (or re-marks) attendance for one or more labours of a project on a
 *       given date. `PRESENT` entries require at least one shift and may include
 *       `overtimeHours` (e.g. 1, 1.5, 2). `ABSENT` entries require an
 *       `absentReason`. Re-submitting for the same project/labour/date updates
 *       the existing record.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, date, entries]
 *             properties:
 *               projectId: { type: string }
 *               date: { type: string, format: date, example: '2026-07-15' }
 *               entries:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [labourId, status]
 *                   properties:
 *                     labourId: { type: string }
 *                     status: { $ref: '#/components/schemas/AttendanceStatus' }
 *                     shifts:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/ShiftType' }
 *                       description: Required (non-empty) when status is PRESENT.
 *                     overtimeHours: { type: number, example: 1.5 }
 *                     absentReason:
 *                       type: string
 *                       description: Required when status is ABSENT.
 *                       example: 'Sick leave'
 *     responses:
 *       201:
 *         description: Attendance marked.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/LabourAttendance' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Validation error (invalid shift, missing reason, labour not assigned to project...).
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *
 * /labour-attendance/{projectId}:
 *   get:
 *     tags: [Labour Attendance]
 *     summary: Project labour list with attendance for a date
 *     description: >
 *       Returns every labour assigned to the project merged with their
 *       attendance record for the given date (`attendance` is null when not yet
 *       marked). Defaults to today when `date` is omitted. Use this to render
 *       the attendance-marking screen.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *       - name: date
 *         in: query
 *         schema: { type: string, format: date, example: '2026-07-15' }
 *     responses:
 *       200:
 *         description: Attendance fetched.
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
 *                         date: { type: string, format: date }
 *                         labours:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               labour: { $ref: '#/components/schemas/Labour' }
 *                               attendance:
 *                                 nullable: true
 *                                 allOf:
 *                                   - $ref: '#/components/schemas/LabourAttendance'
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /labour-attendance/advances:
 *   post:
 *     tags: [Labour Attendance]
 *     summary: Record an advance given to a labour
 *     description: >
 *       Records an advance payment given to a labour against a project. The
 *       advance is deducted in that project's salary calculation. `date`
 *       defaults to today.
 *
 *       The cash is sourced from the giver's funds. First the daily-budget
 *       pool: all of the giver's daily budgets for this project up to the
 *       advance date with remaining balance, consumed today's-budget-first
 *       then oldest-first, splitting the advance across days when needed
 *       (one `BudgetExpense` per day, category `LABOUR_ADVANCE`). When the
 *       budget pool can't cover the amount, the giver's fund allocations are
 *       used the same way (`SiteExpense` per allocation). When neither pool
 *       has sufficient balance the request is rejected with 422.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, labourId, amount]
 *             properties:
 *               projectId: { type: string }
 *               labourId: { type: string }
 *               amount: { type: number, example: 2000 }
 *               date: { type: string, format: date, example: '2026-07-15' }
 *               notes: { type: string, nullable: true, example: 'Festival advance' }
 *     responses:
 *       201:
 *         description: Advance recorded.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/LabourAdvance' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: >
 *           Validation error — amount must be > 0, or insufficient balance
 *           (daily budget remaining / fund allocation remaining / no funds
 *           assigned at all).
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *   get:
 *     tags: [Labour Attendance]
 *     summary: List advances
 *     description: Lists advances with the running total, filterable by project, labour and date range.
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: labourId
 *         in: query
 *         schema: { type: string }
 *       - name: startDate
 *         in: query
 *         schema: { type: string, format: date }
 *       - name: endDate
 *         in: query
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Advances fetched.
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
 *                         totalAmount: { type: number, example: 5000 }
 *                         count: { type: integer, example: 3 }
 *                         advances:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/LabourAdvance' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /labour-attendance/advances/{id}:
 *   delete:
 *     tags: [Labour Attendance]
 *     summary: Delete an advance
 *     description: >
 *       Deletes the advance and its linked budget/site expense, restoring the
 *       daily budget or fund allocation balance.
 *     parameters:
 *       - $ref: '#/components/parameters/IdPath'
 *     responses:
 *       200:
 *         description: Advance deleted.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *
 * /labour-attendance/salary/{projectId}:
 *   get:
 *     tags: [Labour Attendance]
 *     summary: Salary calculation for a project over a date range
 *     description: >
 *       Calculates each assigned labour's salary between `startDate` and
 *       `endDate` (inclusive). Shift earnings sum the labour's rate for every
 *       shift worked on PRESENT days. Overtime earnings use the best hourly
 *       rate among the shifts worked that day (`shift rate / shift hours`)
 *       multiplied by the overtime hours. Advances recorded for the labour on
 *       this project within the range are deducted to produce `netPayable`.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *       - name: startDate
 *         in: query
 *         required: true
 *         schema: { type: string, format: date, example: '2026-07-01' }
 *       - name: endDate
 *         in: query
 *         required: true
 *         schema: { type: string, format: date, example: '2026-07-31' }
 *     responses:
 *       200:
 *         description: Salary report generated.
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
 *                         projectId: { type: string }
 *                         startDate: { type: string, format: date }
 *                         endDate: { type: string, format: date }
 *                         totals:
 *                           type: object
 *                           properties:
 *                             shiftEarnings: { type: number }
 *                             overtimeEarnings: { type: number }
 *                             grossSalary: { type: number }
 *                             advancesDeducted: { type: number }
 *                             netPayable: { type: number }
 *                         labours:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/LabourSalary' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /labour-attendance/report/{projectId}:
 *   get:
 *     tags: [Labour Attendance]
 *     summary: Attendance report for a project over a date range
 *     description: >
 *       Day-wise attendance records per labour between `startDate` and
 *       `endDate` (inclusive), with present/absent/unmarked day counts.
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *       - name: startDate
 *         in: query
 *         required: true
 *         schema: { type: string, format: date, example: '2026-07-01' }
 *       - name: endDate
 *         in: query
 *         required: true
 *         schema: { type: string, format: date, example: '2026-07-31' }
 *     responses:
 *       200:
 *         description: Attendance report generated.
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
 *                         projectId: { type: string }
 *                         startDate: { type: string, format: date }
 *                         endDate: { type: string, format: date }
 *                         totalDays: { type: integer, example: 31 }
 *                         labours:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               labour:
 *                                 type: object
 *                                 properties:
 *                                   id: { type: string }
 *                                   name: { type: string }
 *                                   phone: { type: string, nullable: true }
 *                                   skills: { type: array, items: { type: string } }
 *                               presentDays: { type: integer }
 *                               absentDays: { type: integer }
 *                               unmarkedDays: { type: integer }
 *                               records:
 *                                 type: array
 *                                 items:
 *                                   type: object
 *                                   properties:
 *                                     date: { type: string, format: date }
 *                                     status: { $ref: '#/components/schemas/AttendanceStatus' }
 *                                     shifts:
 *                                       type: array
 *                                       items: { $ref: '#/components/schemas/ShiftType' }
 *                                     overtimeHours: { type: number }
 *                                     absentReason: { type: string, nullable: true }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *
 * /labour-attendance/summary:
 *   get:
 *     tags: [Labour Attendance]
 *     summary: Attendance summary for a day
 *     description: >
 *       Returns total labourers, present today, absent today and not-marked
 *       counts. `date` defaults to today. When `projectId` is omitted the
 *       summary covers all projects (distinct labourers).
 *     parameters:
 *       - name: projectId
 *         in: query
 *         schema: { type: string }
 *       - name: date
 *         in: query
 *         schema: { type: string, format: date, example: '2026-07-15' }
 *     responses:
 *       200:
 *         description: Attendance summary fetched.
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
 *                         date: { type: string, format: date }
 *                         projectId: { type: string, nullable: true }
 *                         totalLabourers: { type: integer, example: 40 }
 *                         presentToday: { type: integer, example: 32 }
 *                         absentToday: { type: integer, example: 5 }
 *                         notMarked: { type: integer, example: 3 }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
