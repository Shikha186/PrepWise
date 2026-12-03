import { Router } from 'express';
import { getResume, uploadResume } from '../controllers/resume.controller.js';
import { protect } from '../middleware/auth.js';
import { uploadResume as parseUpload } from '../middleware/upload.js';

const router = Router();
router.use(protect);
router.get('/', getResume);
router.post('/', parseUpload, uploadResume); // multer parses the file first, then our controller runs

export default router;
