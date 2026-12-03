import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    score: { type: Number, min: 0, max: 10 },
    strengths: [String],
    improvements: [String],
    idealAnswer: String,
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  topic: String,
  answer: String,
  feedback: feedbackSchema,
  answeredAt: Date,
});

const interviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['technical', 'hr'], required: true },
    role: { type: String, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    questions: [questionSchema],
    overall: {
      score: Number, // 0-100, computed by our code (not by the AI)
      answered: Number,
      summary: String,
      strengths: [String],
      weaknesses: [String],
      nextSteps: [String],
    },
    creditsUsed: { type: Number, default: 1 },
    completedAt: Date,
  },
  { timestamps: true }
);

export const Interview = mongoose.model('Interview', interviewSchema);
