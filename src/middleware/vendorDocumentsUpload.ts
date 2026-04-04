import multer from 'multer';
import {
  DOCUMENT_UPLOAD_TYPE_ERROR,
  isAllowedDocumentUpload,
} from '@/middleware/documentUploadPolicy';

const memory = multer.memoryStorage();

/** Multipart fields: gstCertificate, cancelledCheque, agreementQuotation, panCard — PDF or images */
export const vendorDocumentsUpload = multer({
  storage: memory,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (isAllowedDocumentUpload(file)) {
      cb(null, true);
    } else {
      cb(new Error(`Vendor documents: ${DOCUMENT_UPLOAD_TYPE_ERROR}`));
    }
  },
}).fields([
  { name: 'gstCertificate', maxCount: 1 },
  { name: 'cancelledCheque', maxCount: 1 },
  { name: 'agreementQuotation', maxCount: 1 },
  { name: 'panCard', maxCount: 1 },
]);
