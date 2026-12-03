import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

// Files are kept in memory (no disk writes) because we only need the text inside the PDF.
// Render's disk is ephemeral anyway, so this is also the deploy-friendly choice.
export const uploadResume = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new ApiError(400, 'Please upload your resume as a PDF.'));
    cb(null, true);
  },
}).single('resume');
