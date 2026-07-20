import {
  getShiftConfig,
  markAttendance,
  getAttendanceByDate,
  createAdvance,
  getAdvances,
  deleteAdvance,
  getSalaryReport,
  getAttendanceReport,
  getAttendanceSummary,
} from '@/controllers/labour-attendance';
import { Router } from 'express';

const labourAttendanceRouter: any = Router();

// Shift catalogue (predefined shift timings for the app UI)
labourAttendanceRouter.get('/shifts', getShiftConfig);

// Advances
labourAttendanceRouter.post('/advances', createAdvance);
labourAttendanceRouter.get('/advances', getAdvances);
labourAttendanceRouter.delete('/advances/:id', deleteAdvance);

// Salary + reports + summary
labourAttendanceRouter.get('/salary/:projectId', getSalaryReport);
labourAttendanceRouter.get('/report/:projectId', getAttendanceReport);
labourAttendanceRouter.get('/summary', getAttendanceSummary);

// Attendance marking (keep the param route last so it doesn't shadow the above)
labourAttendanceRouter.post('/mark', markAttendance);
labourAttendanceRouter.get('/:projectId', getAttendanceByDate);

export { labourAttendanceRouter };
