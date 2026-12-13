import mongoose from 'mongoose';
const { Schema } = mongoose;
const requiredText = { type: String, required: true, trim: true, maxlength: 50000 };
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model, required: true });
const model = (name, fields) =>
  mongoose.models[name] || mongoose.model(name, new Schema(fields, { timestamps: true }));
export const StudyGoal = model('StudyGoal', {
  title: requiredText,
  topics: { type: [String], required: true },
  deadline: { type: Date, required: true },
  hoursPerDay: { type: Number, min: 0.1, max: 24, required: true },
  proficiency: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
});
export const StudyPlan = model('StudyPlan', {
  goalId: ref('StudyGoal'),
  generatedPlan: requiredText,
  source: { type: String, enum: ['ai'], required: true },
  confirmationKey: { type: String, unique: true, sparse: true },
});
export const InterviewProfile = model('InterviewProfile', {
  role: requiredText,
  experienceLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
  topics: { type: [String], required: true },
});
const interviewRubric = { type: String, enum: ['conceptual', 'coding'], default: 'conceptual' };
export const PracticeSet = model('PracticeSet', {
  profileId: ref('InterviewProfile'),
  questionsText: requiredText,
  rubric: interviewRubric,
});
export const AnswerReview = model('AnswerReview', {
  profileId: ref('InterviewProfile'),
  question: requiredText,
  answer: requiredText,
  feedback: requiredText,
  rubric: interviewRubric,
});
export const Rubric = model('Rubric', {
  title: requiredText,
  criteria: [{ name: requiredText, description: requiredText }],
  assignmentInstructions: requiredText,
});
export const Submission = model('Submission', {
  rubricId: ref('Rubric'),
  projectName: requiredText,
  summary: requiredText,
  codeExcerpt: { type: String, default: '', maxlength: 50000 },
  status: { type: String, enum: ['pending', 'reviewed'], default: 'pending' },
});
export const Review = model('Review', {
  submissionId: ref('Submission'),
  draftFeedback: requiredText,
  finalFeedback: { type: String, maxlength: 50000 },
  status: { type: String, enum: ['draft', 'approved'], default: 'draft' },
});
