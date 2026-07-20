import { addLabour, getAllManagers, getLabours, getUserById, getUsers, setLabourApproval, updateLabour, updateUser } from "@/controllers/users";
import { labourDocumentsUpload } from "@/middleware/labourDocumentsUpload";
import { Router } from "express";

const userRouter:any = Router();

function ensureRequestBody(req: any, _res: any, next: any) {
  if (req.body == null) {
    req.body = {};
  }
  next();
}

function runLabourDocumentsUpload(req: any, res: any, next: any) {
  labourDocumentsUpload(req, res, (err: unknown) => {
    if (err instanceof Error) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}

userRouter.get("/", getUsers);
userRouter.get("/:id", getUserById);
userRouter.put('/:id', updateUser);
userRouter.post('/labour', ensureRequestBody, runLabourDocumentsUpload, addLabour);
userRouter.put('/labour/:id', ensureRequestBody, runLabourDocumentsUpload, updateLabour);
// Admin: approve or reject pending labour (body: { verificationStatus: "APPROVED" | "REJECTED" })
userRouter.patch('/labour/:id/approval', setLabourApproval);
userRouter.get('/list/labours', getLabours);
userRouter.get('/list/managers', getAllManagers);

export {userRouter};
