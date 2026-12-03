import pdf from 'pdf-parse/lib/pdf-parse.js'; // import the lib file directly: the package index runs debug code on import
import { User } from '../models/User.js';
import { analyzeResume } from '../services/ai.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// POST /api/resume   (multipart/form-data, field "resume")
export const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Choose a PDF file to upload.');

  let text = '';
  try {
    text = (await pdf(req.file.buffer)).text.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  } catch {
    throw new ApiError(422, 'We could not read this PDF. Try exporting it again from Word or Google Docs.');
  }
  if (text.length < 200) {
    throw new ApiError(422, 'This PDF has almost no readable text. Scanned resumes are not supported, so upload a text-based PDF.');
  }

  const profile = await analyzeResume(text);

  await User.findByIdAndUpdate(req.user._id, {
    resume: { fileName: req.file.originalname, text, profile, uploadedAt: new Date() },
  });

  res.status(201).json({ resume: { fileName: req.file.originalname, uploadedAt: new Date(), profile } });
});

// GET /api/resume
export const getResume = asyncHandler(async (req, res) => {
  const { resume } = req.user;
  if (!resume?.profile) return res.json({ resume: null });
  res.json({ resume: { fileName: resume.fileName, uploadedAt: resume.uploadedAt, profile: resume.profile } });
});
