import multer from 'multer';
import {
  DOCUMENT_UPLOAD_TYPE_ERROR,
  isAllowedDocumentUpload,
} from '@/middleware/documentUploadPolicy';

const memory = multer.memoryStorage();

/** Aadhaar front/back + PAN front/back — PDF or images; URLs still accepted via JSON body when no file. */
export const labourDocumentsUpload = multer({
  storage: memory,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (isAllowedDocumentUpload(file)) {
      cb(null, true);
    } else {
      cb(new Error(DOCUMENT_UPLOAD_TYPE_ERROR));
    }
  },
}).fields([
  { name: 'aadhaarFront', maxCount: 1 },
  { name: 'aadhaarBack', maxCount: 1 },
  { name: 'panFront', maxCount: 1 },
  { name: 'panBack', maxCount: 1 },
  // Postman / clients often use *Url keys for file uploads — same slots as above
  { name: 'aadhaarFrontUrl', maxCount: 1 },
  { name: 'aadhaarBackUrl', maxCount: 1 },
  { name: 'panFrontUrl', maxCount: 1 },
  { name: 'panBackUrl', maxCount: 1 },
]);
