import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { Response } from 'express';
import logger from '@/config/logger';

/* ----------------------------- Shift configuration ----------------------------- */

export type ShiftTypeKey = 'DAY' | 'EVENING' | 'NIGHT' | 'LATE_NIGHT';

type RateFields = {
  rateDayShift: number;
  rateEveningShift: number;
  rateNightShift: number;
  rateLateNightShift: number;
};

/** Predefined shifts. Overtime hourly rate is derived from (shift rate / hours). */
export const SHIFT_CONFIG: Record<
  ShiftTypeKey,
  { label: string; timing: string; hours: number; rateField: keyof RateFields }
> = {
  DAY: { label: 'Day', timing: '9 AM - 5 PM', hours: 8, rateField: 'rateDayShift' },
  EVENING: { label: 'Evening', timing: '5 PM - 11 PM', hours: 6, rateField: 'rateEveningShift' },
  NIGHT: { label: 'Night', timing: '11 PM - 1 AM', hours: 2, rateField: 'rateNightShift' },
  LATE_NIGHT: { label: 'Late Night', timing: '1 AM - 5 AM', hours: 4, rateField: 'rateLateNightShift' },
};

const SHIFT_TYPES = Object.keys(SHIFT_CONFIG) as ShiftTypeKey[];

/* ----------------------------------- Helpers ----------------------------------- */

/** Normalize any parseable date string (ideally YYYY-MM-DD) to a UTC date-only value. */
const toDateOnly = (raw: unknown): Date | null => {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/** Today as a UTC date-only value, based on the server's local calendar date. */
const todayDateOnly = (): Date => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const round2 = (n: number) => Math.round(n * 100) / 100;

const shiftEarningsForDay = (rates: RateFields, shifts: ShiftTypeKey[]) =>
  shifts.reduce((sum, s) => sum + (rates[SHIFT_CONFIG[s].rateField] ?? 0), 0);

/** Overtime hourly rate = best hourly rate among the shifts worked that day. */
const overtimeHourlyRate = (rates: RateFields, shifts: ShiftTypeKey[]) =>
  shifts.reduce((best, s) => {
    const cfg = SHIFT_CONFIG[s];
    const hourly = cfg.hours > 0 ? (rates[cfg.rateField] ?? 0) / cfg.hours : 0;
    return Math.max(best, hourly);
  }, 0);

const labourSelect = {
  id: true,
  name: true,
  phone: true,
  skills: true,
  rateDayShift: true,
  rateEveningShift: true,
  rateNightShift: true,
  rateLateNightShift: true,
} as const;

/* ------------------------------- Shift catalogue ------------------------------- */

// GET /labour-attendance/shifts — predefined shift options for the app UI
export const getShiftConfig = async (_req: AuthRequest, res: Response) => {
  const shifts = SHIFT_TYPES.map((type) => ({
    type,
    label: SHIFT_CONFIG[type].label,
    timing: SHIFT_CONFIG[type].timing,
    hours: SHIFT_CONFIG[type].hours,
  }));
  return success(res, 'Shift configuration fetched', shifts);
};

/* ------------------------------ Mark attendance ------------------------------ */

// POST /labour-attendance/mark — bulk upsert attendance for one project + date
export const markAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, date, entries } = req.body;

    if (!projectId) return error(res, 'projectId is required', 400);
    const attendanceDate = toDateOnly(date);
    if (!attendanceDate) return error(res, 'A valid date (YYYY-MM-DD) is required', 400);
    if (!Array.isArray(entries) || entries.length === 0) {
      return error(res, 'entries must be a non-empty array', 400);
    }

    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return error(res, 'Project not found', 404);

    // Validate every entry before writing anything
    const normalized: {
      labourId: string;
      status: 'PRESENT' | 'ABSENT';
      shifts: ShiftTypeKey[];
      overtimeHours: number;
      absentReason: string | null;
    }[] = [];

    for (const entry of entries) {
      const { labourId, status } = entry ?? {};
      if (!labourId || typeof labourId !== 'string') {
        return error(res, 'Each entry requires a labourId', 422);
      }
      if (status !== 'PRESENT' && status !== 'ABSENT') {
        return error(res, `Entry for labour ${labourId}: status must be PRESENT or ABSENT`, 422);
      }

      if (status === 'PRESENT') {
        const shifts = entry.shifts;
        if (!Array.isArray(shifts) || shifts.length === 0) {
          return error(res, `Entry for labour ${labourId}: at least one shift is required when PRESENT`, 422);
        }
        const uniqueShifts = [...new Set(shifts)] as ShiftTypeKey[];
        const invalid = uniqueShifts.filter((s) => !SHIFT_TYPES.includes(s));
        if (invalid.length > 0) {
          return error(
            res,
            `Entry for labour ${labourId}: invalid shift(s) ${invalid.join(', ')}. Valid: ${SHIFT_TYPES.join(', ')}`,
            422
          );
        }
        const overtimeHours = entry.overtimeHours ?? 0;
        if (typeof overtimeHours !== 'number' || overtimeHours < 0 || overtimeHours > 24) {
          return error(res, `Entry for labour ${labourId}: overtimeHours must be a number between 0 and 24`, 422);
        }
        normalized.push({ labourId, status, shifts: uniqueShifts, overtimeHours, absentReason: null });
      } else {
        const absentReason = entry.absentReason;
        if (typeof absentReason !== 'string' || !absentReason.trim()) {
          return error(res, `Entry for labour ${labourId}: absentReason is required when ABSENT`, 422);
        }
        normalized.push({ labourId, status, shifts: [], overtimeHours: 0, absentReason: absentReason.trim() });
      }
    }

    const labourIds = [...new Set(normalized.map((e) => e.labourId))];
    if (labourIds.length !== normalized.length) {
      return error(res, 'Duplicate labourId in entries', 422);
    }

    // Every labour must be assigned to this project
    const assignments = await prisma.projectLabours.findMany({
      where: { projectId, labourId: { in: labourIds } },
      select: { labourId: true },
    });
    const assignedIds = new Set(assignments.map((a) => a.labourId));
    const unassigned = labourIds.filter((id) => !assignedIds.has(id));
    if (unassigned.length > 0) {
      return error(res, `Labour(s) not assigned to this project: ${unassigned.join(', ')}`, 422);
    }

    const markedById = req.userId as string;

    const records = await prisma.$transaction(
      normalized.map((e) =>
        prisma.labourAttendance.upsert({
          where: {
            projectId_labourId_date: { projectId, labourId: e.labourId, date: attendanceDate },
          },
          create: {
            projectId,
            labourId: e.labourId,
            date: attendanceDate,
            status: e.status,
            shifts: e.shifts,
            overtimeHours: e.overtimeHours,
            absentReason: e.absentReason,
            markedById,
          },
          update: {
            status: e.status,
            shifts: e.shifts,
            overtimeHours: e.overtimeHours,
            absentReason: e.absentReason,
            markedById,
          },
          include: { labour: { select: { id: true, name: true } } },
        })
      )
    );

    return created(res, 'Attendance marked', records);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to mark attendance', 400);
  }
};

// GET /labour-attendance/:projectId?date=YYYY-MM-DD — project labours merged with that date's attendance
export const getAttendanceByDate = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    if (!projectId) return error(res, 'Project ID is required', 400);

    const date = req.query.date ? toDateOnly(req.query.date as string) : todayDateOnly();
    if (!date) return error(res, 'Invalid date, expected YYYY-MM-DD', 400);

    const [assignments, attendances] = await Promise.all([
      prisma.projectLabours.findMany({
        where: { projectId: projectId as string },
        orderBy: { createdAt: 'desc' },
        include: { labour: { select: labourSelect } },
      }),
      prisma.labourAttendance.findMany({
        where: { projectId: projectId as string, date },
      }),
    ]);

    const attendanceByLabour = new Map(attendances.map((a) => [a.labourId, a]));

    const data = assignments.map((assignment) => {
      const attendance = attendanceByLabour.get(assignment.labourId) ?? null;
      return {
        labour: assignment.labour,
        attendance: attendance
          ? {
              id: attendance.id,
              status: attendance.status,
              shifts: attendance.shifts,
              overtimeHours: attendance.overtimeHours,
              absentReason: attendance.absentReason,
              markedById: attendance.markedById,
              updatedAt: attendance.updatedAt,
            }
          : null,
      };
    });

    return success(res, 'Attendance fetched', { date, labours: data });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch attendance', 400);
  }
};

/* --------------------------------- Advances --------------------------------- */

const ADVANCE_EXPENSE_CATEGORY = 'LABOUR_ADVANCE';

/** Sources with a positive remaining balance, in the order they should be consumed. */
type FundingSource = { id: string; remaining: number };

/** Take from sources in order until `amount` is covered; assumes total remaining is sufficient. */
const splitAcrossSources = (sources: FundingSource[], amount: number) => {
  const chunks: { id: string; amount: number }[] = [];
  let needed = amount;
  for (const source of sources) {
    if (needed <= 0) break;
    const take = Math.min(source.remaining, needed);
    if (take <= 0) continue;
    chunks.push({ id: source.id, amount: round2(take) });
    needed = round2(needed - take);
  }
  return chunks;
};

// POST /labour-attendance/advances — record an advance given to a labour for a project.
// The cash is deducted from the giver's daily budgets (today's budget first,
// then older remaining balances, split across days when needed); when the
// budget pool can't cover it, from the giver's fund allocations. Rejected when
// neither has enough balance.
export const createAdvance = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, labourId, amount, date, notes } = req.body;

    if (!projectId || !labourId) return error(res, 'projectId and labourId are required', 400);
    if (typeof amount !== 'number' || amount <= 0) {
      return error(res, 'amount must be a number greater than 0', 422);
    }

    const advanceDate = date ? toDateOnly(date) : todayDateOnly();
    if (!advanceDate) return error(res, 'Invalid date, expected YYYY-MM-DD', 422);

    const assignment = await prisma.projectLabours.findUnique({
      where: { projectId_labourId: { projectId, labourId } },
      include: { labour: { select: { name: true } } },
    });
    if (!assignment) return error(res, 'Labour is not assigned to this project', 404);

    const givenById = req.userId as string;
    const expenseDescription = `Advance to labour ${assignment.labour.name}`;

    const advanceData = {
      projectId,
      labourId,
      amount,
      date: advanceDate,
      notes: typeof notes === 'string' && notes.trim() ? notes.trim() : null,
      givenById,
    };
    const advanceInclude = {
      labour: { select: { id: true, name: true } },
      givenBy: { select: { id: true, name: true } },
      budgetExpenses: { select: { id: true, dailyBudgetId: true, amount: true } },
      siteExpenses: { select: { id: true, fundAllocationId: true, amount: true } },
    } as const;

    // 1) Budget pool: the giver's daily budgets for this project up to the
    //    advance date. Consumed today's-budget-first, then oldest-first.
    const budgets = await prisma.dailyBudget.findMany({
      where: { supervisorId: givenById, projectId, date: { lte: advanceDate } },
      orderBy: { date: 'asc' },
      include: { expenses: { select: { amount: true } } },
    });

    const budgetSources: FundingSource[] = budgets
      .map((b) => ({
        id: b.id,
        isToday: b.date.getTime() === advanceDate.getTime(),
        remaining: round2(b.amount - b.expenses.reduce((sum, e) => sum + e.amount, 0)),
      }))
      .filter((b) => b.remaining > 0)
      .sort((a, b) => Number(b.isToday) - Number(a.isToday));
    const budgetPool = round2(budgetSources.reduce((sum, b) => sum + b.remaining, 0));

    if (budgetPool >= amount) {
      const chunks = splitAcrossSources(budgetSources, amount);
      const advance = await prisma.$transaction(async (tx) => {
        const record = await tx.labourAdvance.create({
          data: { ...advanceData, fundedFrom: 'DAILY_BUDGET' },
        });
        for (const chunk of chunks) {
          await tx.budgetExpense.create({
            data: {
              dailyBudgetId: chunk.id,
              amount: chunk.amount,
              description: expenseDescription,
              category: ADVANCE_EXPENSE_CATEGORY,
              spentById: givenById,
              labourAdvanceId: record.id,
            },
          });
        }
        return tx.labourAdvance.findUniqueOrThrow({
          where: { id: record.id },
          include: advanceInclude,
        });
      });

      return created(res, 'Advance recorded (deducted from daily budget balance)', advance);
    }

    // 2) Budget pool can't cover it — fall back to the giver's fund allocations.
    const allocations = await prisma.fundAllocation.findMany({
      where: { projectId, supervisorId: givenById },
      orderBy: { date: 'asc' },
      include: { expenses: { select: { amount: true } } },
    });

    const allocationSources: FundingSource[] = allocations
      .map((a) => ({
        id: a.id,
        remaining: round2(a.amount - a.expenses.reduce((sum, e) => sum + e.amount, 0)),
      }))
      .filter((a) => a.remaining > 0);
    const allocationPool = round2(allocationSources.reduce((sum, a) => sum + a.remaining, 0));

    if (allocationPool < amount) {
      return error(
        res,
        `Insufficient balance for this advance. Daily budget remaining: ₹${budgetPool.toFixed(2)}, ` +
          `fund allocation remaining: ₹${allocationPool.toFixed(2)}. Ask the admin to assign funds.`,
        422
      );
    }

    const chunks = splitAcrossSources(allocationSources, amount);
    const advance = await prisma.$transaction(async (tx) => {
      const record = await tx.labourAdvance.create({
        data: { ...advanceData, fundedFrom: 'FUND_ALLOCATION' },
      });
      for (const chunk of chunks) {
        await tx.siteExpense.create({
          data: {
            projectId,
            supervisorId: givenById,
            fundAllocationId: chunk.id,
            date: advanceDate,
            category: ADVANCE_EXPENSE_CATEGORY,
            amount: chunk.amount,
            description: expenseDescription,
            labourAdvanceId: record.id,
          },
        });
      }
      return tx.labourAdvance.findUniqueOrThrow({
        where: { id: record.id },
        include: advanceInclude,
      });
    });

    return created(res, 'Advance recorded (deducted from fund allocation balance)', advance);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to record advance', 400);
  }
};

// GET /labour-attendance/advances?projectId=&labourId=&startDate=&endDate= — list advances with total
export const getAdvances = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, labourId, startDate, endDate } = req.query as Record<string, string | undefined>;

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (labourId) where.labourId = labourId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        const from = toDateOnly(startDate);
        if (!from) return error(res, 'Invalid startDate, expected YYYY-MM-DD', 400);
        where.date.gte = from;
      }
      if (endDate) {
        const to = toDateOnly(endDate);
        if (!to) return error(res, 'Invalid endDate, expected YYYY-MM-DD', 400);
        // include the whole end day (advance dates may carry a time component)
        where.date.lt = new Date(to.getTime() + 24 * 60 * 60 * 1000);
      }
    }

    const advances = await prisma.labourAdvance.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        labour: { select: { id: true, name: true } },
        givenBy: { select: { id: true, name: true } },
        budgetExpenses: { select: { id: true, dailyBudgetId: true, amount: true } },
        siteExpenses: { select: { id: true, fundAllocationId: true, amount: true } },
      },
    });

    const totalAmount = round2(advances.reduce((sum, a) => sum + a.amount, 0));

    return success(res, 'Advances fetched', { totalAmount, count: advances.length, advances });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch advances', 400);
  }
};

// DELETE /labour-attendance/advances/:id — remove a wrongly entered advance.
// Its funding expenses are removed with it (DB cascade), restoring the
// budget/allocation balances.
export const deleteAdvance = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const advance = await prisma.labourAdvance.findUnique({ where: { id: id as string } });
    if (!advance) return error(res, 'Advance not found', 404);

    await prisma.labourAdvance.delete({ where: { id: id as string } });
    return success(res, 'Advance deleted and balance restored');
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete advance', 400);
  }
};

/* ----------------------------- Salary calculation ----------------------------- */

// GET /labour-attendance/salary/:projectId?startDate=&endDate= — per-labour salary breakdown
export const getSalaryReport = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    if (!projectId) return error(res, 'Project ID is required', 400);

    const startDate = toDateOnly(req.query.startDate as string);
    const endDate = toDateOnly(req.query.endDate as string);
    if (!startDate || !endDate) {
      return error(res, 'startDate and endDate (YYYY-MM-DD) are required', 400);
    }
    if (startDate > endDate) return error(res, 'startDate must be before endDate', 422);

    const endExclusive = new Date(endDate.getTime() + 24 * 60 * 60 * 1000);

    const [assignments, attendances, advances] = await Promise.all([
      prisma.projectLabours.findMany({
        where: { projectId: projectId as string },
        include: { labour: { select: labourSelect } },
      }),
      prisma.labourAttendance.findMany({
        where: { projectId: projectId as string, date: { gte: startDate, lte: endDate } },
      }),
      prisma.labourAdvance.findMany({
        where: { projectId: projectId as string, date: { gte: startDate, lt: endExclusive } },
      }),
    ]);

    const attendanceByLabour = new Map<string, typeof attendances>();
    for (const a of attendances) {
      const list = attendanceByLabour.get(a.labourId) ?? [];
      list.push(a);
      attendanceByLabour.set(a.labourId, list);
    }

    const advancesByLabour = new Map<string, number>();
    for (const adv of advances) {
      advancesByLabour.set(adv.labourId, (advancesByLabour.get(adv.labourId) ?? 0) + adv.amount);
    }

    const labourSalaries = assignments.map(({ labour }) => {
      const rates: RateFields = {
        rateDayShift: labour.rateDayShift,
        rateEveningShift: labour.rateEveningShift,
        rateNightShift: labour.rateNightShift,
        rateLateNightShift: labour.rateLateNightShift,
      };

      let presentDays = 0;
      let absentDays = 0;
      let totalShifts = 0;
      let shiftEarnings = 0;
      let overtimeHours = 0;
      let overtimeEarnings = 0;

      for (const record of attendanceByLabour.get(labour.id) ?? []) {
        if (record.status === 'ABSENT') {
          absentDays += 1;
          continue;
        }
        presentDays += 1;
        const shifts = record.shifts as ShiftTypeKey[];
        totalShifts += shifts.length;
        shiftEarnings += shiftEarningsForDay(rates, shifts);
        if (record.overtimeHours > 0) {
          overtimeHours += record.overtimeHours;
          overtimeEarnings += overtimeHourlyRate(rates, shifts) * record.overtimeHours;
        }
      }

      const grossSalary = shiftEarnings + overtimeEarnings;
      const advancesDeducted = advancesByLabour.get(labour.id) ?? 0;

      return {
        labour,
        presentDays,
        absentDays,
        totalShifts,
        shiftEarnings: round2(shiftEarnings),
        overtimeHours: round2(overtimeHours),
        overtimeEarnings: round2(overtimeEarnings),
        grossSalary: round2(grossSalary),
        advancesDeducted: round2(advancesDeducted),
        netPayable: round2(grossSalary - advancesDeducted),
      };
    });

    const totals = labourSalaries.reduce(
      (acc, l) => ({
        shiftEarnings: round2(acc.shiftEarnings + l.shiftEarnings),
        overtimeEarnings: round2(acc.overtimeEarnings + l.overtimeEarnings),
        grossSalary: round2(acc.grossSalary + l.grossSalary),
        advancesDeducted: round2(acc.advancesDeducted + l.advancesDeducted),
        netPayable: round2(acc.netPayable + l.netPayable),
      }),
      { shiftEarnings: 0, overtimeEarnings: 0, grossSalary: 0, advancesDeducted: 0, netPayable: 0 }
    );

    return success(res, 'Salary report generated', {
      projectId,
      startDate,
      endDate,
      totals,
      labours: labourSalaries,
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to generate salary report', 400);
  }
};

/* ----------------------------- Attendance report ----------------------------- */

// GET /labour-attendance/report/:projectId?startDate=&endDate= — per-labour day-wise attendance
export const getAttendanceReport = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    if (!projectId) return error(res, 'Project ID is required', 400);

    const startDate = toDateOnly(req.query.startDate as string);
    const endDate = toDateOnly(req.query.endDate as string);
    if (!startDate || !endDate) {
      return error(res, 'startDate and endDate (YYYY-MM-DD) are required', 400);
    }
    if (startDate > endDate) return error(res, 'startDate must be before endDate', 422);

    const totalDays =
      Math.floor((endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000)) + 1;

    const [assignments, attendances] = await Promise.all([
      prisma.projectLabours.findMany({
        where: { projectId: projectId as string },
        include: { labour: { select: { id: true, name: true, phone: true, skills: true } } },
      }),
      prisma.labourAttendance.findMany({
        where: { projectId: projectId as string, date: { gte: startDate, lte: endDate } },
        orderBy: { date: 'asc' },
      }),
    ]);

    const attendanceByLabour = new Map<string, typeof attendances>();
    for (const a of attendances) {
      const list = attendanceByLabour.get(a.labourId) ?? [];
      list.push(a);
      attendanceByLabour.set(a.labourId, list);
    }

    const labourReports = assignments.map(({ labour }) => {
      const records = (attendanceByLabour.get(labour.id) ?? []).map((r) => ({
        date: r.date,
        status: r.status,
        shifts: r.shifts,
        overtimeHours: r.overtimeHours,
        absentReason: r.absentReason,
      }));
      const presentDays = records.filter((r) => r.status === 'PRESENT').length;
      const absentDays = records.filter((r) => r.status === 'ABSENT').length;

      return {
        labour,
        presentDays,
        absentDays,
        unmarkedDays: totalDays - presentDays - absentDays,
        records,
      };
    });

    return success(res, 'Attendance report generated', {
      projectId,
      startDate,
      endDate,
      totalDays,
      labours: labourReports,
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to generate attendance report', 400);
  }
};

/* --------------------------------- Summary --------------------------------- */

// GET /labour-attendance/summary?projectId=&date= — totals for a day (defaults to today)
export const getAttendanceSummary = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.query as Record<string, string | undefined>;

    const date = req.query.date ? toDateOnly(req.query.date as string) : todayDateOnly();
    if (!date) return error(res, 'Invalid date, expected YYYY-MM-DD', 400);

    const projectFilter = projectId ? { projectId } : {};

    const [assignments, attendances] = await Promise.all([
      prisma.projectLabours.findMany({ where: projectFilter, select: { labourId: true } }),
      prisma.labourAttendance.findMany({
        where: { ...projectFilter, date },
        select: { labourId: true, status: true },
      }),
    ]);

    // A labour may be assigned to multiple projects; count distinct people
    const totalLabourers = new Set(assignments.map((a) => a.labourId)).size;
    const presentSet = new Set(
      attendances.filter((a) => a.status === 'PRESENT').map((a) => a.labourId)
    );
    const absentSet = new Set(
      attendances.filter((a) => a.status === 'ABSENT' && !presentSet.has(a.labourId)).map((a) => a.labourId)
    );

    return success(res, 'Attendance summary fetched', {
      date,
      projectId: projectId ?? null,
      totalLabourers,
      presentToday: presentSet.size,
      absentToday: absentSet.size,
      notMarked: Math.max(0, totalLabourers - presentSet.size - absentSet.size),
    });
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch attendance summary', 400);
  }
};
