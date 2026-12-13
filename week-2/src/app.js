import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import {
  createApp,
  errors,
  parse,
  text,
  objectId,
  requireRecord,
  HttpError,
} from '../../shared/http.js';
import { createQueue } from '../../shared/queue.js';
import * as defaultModels from './models.js';
import { budget, previewPlan } from '../01-personalized-study-plan/service.js';
import { generateQuestions, evaluateAnswer } from '../02-ai-interview-preparation/service.js';
import { draftReview } from '../03-ai-project-reviewer/service.js';
import { confirmOnce } from '../01-personalized-study-plan/confirmation.js';
const level = z.enum(['Beginner', 'Intermediate', 'Advanced']);
const interviewRubric = z.enum(['conceptual', 'coding']).default('conceptual');
const topics = z.array(text(200)).min(1).max(50);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (value) =>
      !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value,
    'Invalid calendar date',
  );
const goalSchema = z.object({
  title: text(200),
  topics,
  proficiency: level,
  hoursPerDay: z.number().min(0.1).max(24),
  deadline: date,
});
const profileSchema = z.object({ role: text(200), experienceLevel: level, topics });
const rubricSchema = z.object({
  title: text(200),
  criteria: z
    .array(z.object({ name: text(200), description: text(2000) }))
    .min(1)
    .max(20),
  assignmentInstructions: text(),
});
export function createWeek2App({ ai, models = defaultModels, now = () => new Date() }) {
  const app = createApp();
  const queue = createQueue();
  const {
    StudyGoal,
    StudyPlan,
    InterviewProfile,
    PracticeSet,
    AnswerReview,
    Rubric,
    Submission,
    Review,
  } = models;
  const id = (value) => parse(objectId, value);
  const find = async (Model, value, label) =>
    requireRecord(await Model.findById(id(value)).lean(), label);
  app.get('/api/goals', async (_req, res) => res.json(await StudyGoal.find().lean()));
  app.post('/api/goals', async (req, res) =>
    res.status(201).json(await StudyGoal.create(parse(goalSchema, req.body))),
  );
  app.patch('/api/goals/:id', async (req, res) => {
    const data = parse(goalSchema, req.body);
    const result = await queue(`goal:${id(req.params.id)}`, () =>
      StudyGoal.findByIdAndUpdate(req.params.id, data, {
        returnDocument: 'after',
        runValidators: true,
      }),
    );
    res.json(requireRecord(result, 'Goal'));
  });
  app.get('/api/plans', async (_req, res) =>
    res.json(await StudyPlan.find().sort({ createdAt: -1 }).lean()),
  );
  app.post('/api/plans/preview', async (req, res) => {
    const { goalId } = parse(z.object({ goalId: objectId }), req.body);
    const goal = await find(StudyGoal, goalId, 'Goal');
    const preview = await previewPlan(ai, goal, now());
    res.json({
      goalId,
      ...preview,
      goalVersion: goal.updatedAt.toISOString(),
      previewId: randomUUID(),
    });
  });
  app.post('/api/plans/confirm', async (req, res) => {
    const data = parse(
      z.object({
        goalId: objectId,
        goalVersion: z.string().datetime(),
        generatedPlan: text(50000),
        previewId: z.string().uuid().optional(),
      }),
      req.body,
    );
    const saved = await queue(`goal:${data.goalId}`, async () => {
      const goal = await find(StudyGoal, data.goalId, 'Goal');
      budget(goal, now());
      if (goal.updatedAt.toISOString() !== data.goalVersion)
        throw new HttpError(409, 'Goal changed; generate a fresh preview');
      return confirmOnce(StudyPlan, data);
    });
    res.status(201).json(saved);
  });
  app.post('/api/profiles', async (req, res) =>
    res.status(201).json(await InterviewProfile.create(parse(profileSchema, req.body))),
  );
  app.get('/api/profiles', async (_req, res) => res.json(await InterviewProfile.find().lean()));
  app.post('/api/practice/generate', async (req, res) => {
    const { profileId, questionCount, rubric } = parse(
      z.object({
        profileId: objectId,
        questionCount: z.number().int().min(1).max(10),
        rubric: interviewRubric,
      }),
      req.body,
    );
    const profile = await find(InterviewProfile, profileId, 'Profile');
    const questionsText = await generateQuestions(ai, profile, questionCount, rubric);
    res.status(201).json(await PracticeSet.create({ profileId, questionsText, rubric }));
  });
  app.post('/api/practice/review', async (req, res) => {
    const data = parse(
      z.object({ profileId: objectId, question: text(), answer: text(), rubric: interviewRubric }),
      req.body,
    );
    const profile = await find(InterviewProfile, data.profileId, 'Profile');
    const feedback = await evaluateAnswer(ai, profile, data.question, data.answer, data.rubric);
    res.status(201).json(await AnswerReview.create({ ...data, feedback }));
  });
  app.get('/api/profiles/:id/reviews', async (req, res) => {
    await find(InterviewProfile, req.params.id, 'Profile');
    res.json(await AnswerReview.find({ profileId: req.params.id }).sort({ createdAt: -1 }).lean());
  });
  app.get('/api/rubrics', async (_req, res) => res.json(await Rubric.find().lean()));
  app.post('/api/rubrics', async (req, res) =>
    res.status(201).json(await Rubric.create(parse(rubricSchema, req.body))),
  );
  app.post('/api/submissions', async (req, res) => {
    const data = parse(
      z.object({
        rubricId: objectId,
        projectName: text(200),
        summary: text(),
        codeExcerpt: z.string().max(50000).default(''),
      }),
      req.body,
    );
    await find(Rubric, data.rubricId, 'Rubric');
    res.status(201).json(await Submission.create(data));
  });
  app.get('/api/submissions', async (_req, res) =>
    res.json(await Submission.find().sort({ createdAt: -1 }).lean()),
  );
  app.post('/api/submissions/:id/reviews', async (req, res) => {
    const submission = await find(Submission, req.params.id, 'Submission');
    const rubric = await find(Rubric, submission.rubricId.toString(), 'Rubric');
    const draftFeedback = await draftReview(ai, rubric, submission);
    res.status(201).json(await Review.create({ submissionId: submission._id, draftFeedback }));
  });
  app.get('/api/submissions/:id/reviews', async (req, res) => {
    await find(Submission, req.params.id, 'Submission');
    res.json(await Review.find({ submissionId: req.params.id }).sort({ createdAt: -1 }).lean());
  });
  app.patch('/api/reviews/:id/approve', async (req, res) => {
    const reviewId = id(req.params.id);
    const { finalFeedback } = parse(z.object({ finalFeedback: text(50000) }), req.body);
    const result = await queue(`review:${reviewId}`, async () => {
      const review = await find(Review, reviewId, 'Review');
      if (review.status !== 'draft') throw new HttpError(409, 'Review already approved');
      await find(Submission, review.submissionId.toString(), 'Submission');
      const approved = await Review.findOneAndUpdate(
        { _id: reviewId, status: 'draft' },
        { finalFeedback, status: 'approved' },
        { returnDocument: 'after', runValidators: true },
      );
      if (!approved) throw new HttpError(409, 'Review already approved');
      await Submission.updateOne({ _id: review.submissionId }, { status: 'reviewed' });
      return approved;
    });
    res.json(result);
  });
  return errors(app);
}
