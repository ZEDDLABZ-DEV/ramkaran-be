import { Router } from 'express';
import {
  createVendor,
  getAllVendors,
  getVendorById,
  updateVendor,
  updateVendorStatus,
  deleteVendor,
  getVendorStats,
  getActiveVendors,
  setVendorApproval,
  createVendorType,
  getVendorTypes,
} from '@/controllers/vendors';
import { vendorDocumentsUpload } from '@/middleware/vendorDocumentsUpload';

const router: any = Router();

/** Express 5 + Multer 2 can leave `req.body` undefined for multipart until fields are parsed; ensure an object exists. */
function ensureRequestBody(req: any, _res: any, next: any) {
  if (req.body == null) {
    req.body = {};
  }
  next();
}

function runVendorDocumentsUpload(req: any, res: any, next: any) {
  vendorDocumentsUpload(req, res, (err: unknown) => {
    if (err instanceof Error) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}

// Get active vendors (for dropdowns)
router.get('/active', getActiveVendors);

// Vendor types (admin creates; everyone can fetch for the dropdown)
router.post('/types', createVendorType);
router.get('/types', getVendorTypes);

// Create vendor (multipart: PDF/images gstCertificate, cancelledCheque, agreementQuotation, panCard + form fields)
router.post('/', ensureRequestBody, runVendorDocumentsUpload, createVendor);

// Get all vendors (with optional filters: status, search, approvalStatus)
router.get('/', getAllVendors);

// Admin: approve or reject pending vendor (body: { approvalStatus: "APPROVED" | "REJECTED" })
router.patch('/:id/approval', setVendorApproval);

// Get vendor by ID
router.get('/:id', getVendorById);

// Get vendor statistics
router.get('/:id/stats', getVendorStats);

// Update vendor (same multipart fields as create)
router.put('/:id', ensureRequestBody, runVendorDocumentsUpload, updateVendor);

// Update vendor status
router.patch('/:id/status', updateVendorStatus);

// Delete vendor
router.delete('/:id', deleteVendor);

export default router;
