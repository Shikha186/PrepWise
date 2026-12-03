import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const profileSchema = new mongoose.Schema(
  {
    headline: String,
    experienceLevel: String, // e.g. "Fresher", "1-2 years"
    summary: String,
    skills: [String],
    projects: [{ name: String, description: String, tech: [String] }],
    experience: [{ title: String, company: String, highlights: [String] }],
    education: [String],
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 60 },
    email: { type: String, required: [true, 'Email is required.'], unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false }, // never returned by default
    credits: { type: Number, default: 0, min: 0 },
    resume: {
      fileName: String,
      text: { type: String, select: false }, // raw text, kept out of normal queries
      profile: profileSchema, // structured data the AI extracted
      uploadedAt: Date,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

// Shape sent to the browser. Never include password or raw resume text.
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    credits: this.credits,
    hasResume: Boolean(this.resume?.profile?.skills?.length || this.resume?.profile?.summary),
  };
};

export const User = mongoose.model('User', userSchema);
