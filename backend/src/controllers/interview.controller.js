import { env } from '../config/env.js';
import { Interview } from '../models/Interview.js';
import { User } from '../models/User.js';
import { evaluateAnswer, generateQuestions, summarizeInterview } from '../services/ai.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const TYPES = ['technical', 'hr'];
const LEVELS = ['easy', 'medium', 'hard'];

// Loads an interview and makes sure it belongs to the logged-in user.
async function findOwned(id, userId) {
  const interview = await Interview.findOne({ _id: id, user: userId });
  if (!interview) throw new ApiError(404, 'Interview not found.');
  return interview;
}

// POST /api/interviews/start
export const startInterview = asyncHandler(async (req, res) => {
  const type = req.body.type;
  const difficulty = req.body.difficulty || 'medium';
  const role = String(req.body.role || '').trim().slice(0, 80);
  const count = Math.max(3, Math.min(10, Number(req.body.count) || 5));

  if (!TYPES.includes(type)) throw new ApiError(400, 'Choose technical or HR.');
  if (!LEVELS.includes(difficulty)) throw new ApiError(400, 'Choose easy, medium or hard.');
  if (!role) throw new ApiError(400, 'Enter the role you are preparing for.');

  const profile = req.user.resume?.profile;
  if (!profile) throw new ApiError(400, 'Upload your resume first so we can tailor the questions.');

  // Deduct credits ATOMICALLY: the filter and the decrement happen in one DB operation,
  // so two quick clicks can never spend the same credit twice or push the balance below zero.
  const cost = env.credits.perInterview;
  const charged = await User.findOneAndUpdate({ _id: req.user._id, credits: { $gte: cost } }, { $inc: { credits: -cost } }, { new: true });
  if (!charged) throw new ApiError(402, 'You are out of credits. Buy a pack to continue.');

  let questions;
  try {
    questions = await generateQuestions({ profile, type, role, difficulty, count });
  } catch (err) {
    await User.findByIdAndUpdate(req.user._id, { $inc: { credits: cost } }); // refund if the AI failed
    throw err;
  }

  const interview = await Interview.create({ user: req.user._id, type, role, difficulty, questions, creditsUsed: cost });
  res.status(201).json({ interview, credits: charged.credits });
});

// GET /api/interviews
export const listInterviews = asyncHandler(async (req, res) => {
  const interviews = await Interview.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('type role difficulty status overall.score overall.answered createdAt completedAt');
  res.json({ interviews });
});

// GET /api/interviews/stats
export const getStats = asyncHandler(async (req, res) => {
  const done = await Interview.find({ user: req.user._id, status: 'completed' })
    .sort({ completedAt: 1 })
    .select('type overall.score completedAt');
  const scores = done.map((i) => i.overall?.score || 0);
  res.json({
    completed: done.length,
    average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
    best: scores.length ? Math.max(...scores) : 0,
    trend: done.slice(-8).map((i) => ({ id: i._id, type: i.type, score: i.overall?.score || 0, date: i.completedAt })),
  });
});

// GET /api/interviews/:id
export const getInterview = asyncHandler(async (req, res) => {
  res.json({ interview: await findOwned(req.params.id, req.user._id) });
});

// POST /api/interviews/:id/answer   body: { index, answer }
export const submitAnswer = asyncHandler(async (req, res) => {
  const interview = await findOwned(req.params.id, req.user._id);
  const index = Number(req.body.index);
  const answer = String(req.body.answer || '').trim();

  if (interview.status !== 'in_progress') throw new ApiError(409, 'This interview is already finished.');
  const q = interview.questions[index];
  if (!q) throw new ApiError(400, 'Question not found.');
  if (q.answer) throw new ApiError(409, 'You already answered this question.');
  if (answer.length < 10) throw new ApiError(400, 'Write a slightly longer answer so it can be evaluated.');

  const feedback = await evaluateAnswer({ question: q.question, answer, type: interview.type, role: interview.role, difficulty: interview.difficulty });

  q.answer = answer.slice(0, 3000);
  q.feedback = feedback;
  q.answeredAt = new Date();
  await interview.save();

  res.json({ feedback, answeredCount: interview.questions.filter((x) => x.answer).length });
});

// POST /api/interviews/:id/complete
export const completeInterview = asyncHandler(async (req, res) => {
  const interview = await findOwned(req.params.id, req.user._id);
  if (interview.status === 'completed') return res.json({ interview }); // idempotent

  const answered = interview.questions.filter((q) => q.answer && q.feedback);
  if (!answered.length) throw new ApiError(400, 'Answer at least one question before finishing.');

  // The number is computed by OUR code from per-question scores, never by the model.
  // The model only writes the words. This keeps scores consistent and hard to manipulate.
  const average10 = answered.reduce((sum, q) => sum + q.feedback.score, 0) / answered.length;
  const score = Math.round(average10 * 10);

  const report = await summarizeInterview({
    type: interview.type,
    role: interview.role,
    items: answered.map((q) => ({ question: q.question, score: q.feedback.score })),
  });

  interview.overall = { score, answered: answered.length, ...report };
  interview.status = 'completed';
  interview.completedAt = new Date();
  await interview.save();

  res.json({ interview });
});
