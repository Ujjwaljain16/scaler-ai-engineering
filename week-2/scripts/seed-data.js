import { StudyGoal, InterviewProfile, Rubric, Submission } from '../src/models.js';
export async function seed() {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + 4);
  await StudyGoal.updateOne(
    { title: 'React foundations (synthetic)' },
    {
      $setOnInsert: {
        topics: ['Hooks', 'Routing', 'Redux'],
        deadline,
        hoursPerDay: 1.5,
        proficiency: 'Beginner',
      },
    },
    { upsert: true },
  );
  for (const experienceLevel of ['Beginner', 'Advanced'])
    await InterviewProfile.updateOne(
      { role: 'Frontend Developer', experienceLevel },
      { $setOnInsert: { topics: ['JavaScript', 'React', 'browser APIs'] } },
      { upsert: true },
    );
  const rubric = await Rubric.findOneAndUpdate(
    { title: 'Synthetic Express assignment' },
    {
      $setOnInsert: {
        assignmentInstructions: 'Build a validated Express endpoint with controlled failures.',
        criteria: ['Functionality', 'Validation', 'Error handling', 'Code organization'].map(
          (name) => ({
            name,
            description: `Assess supplied evidence of ${name.toLowerCase()}. Flag missing evidence.`,
          }),
        ),
      },
    },
    { upsert: true, returnDocument: 'after' },
  );
  await Submission.updateOne(
    { projectName: 'Synthetic task API' },
    {
      $setOnInsert: {
        rubricId: rubric._id,
        summary: 'A task endpoint validates a required title. No execution evidence supplied.',
        codeExcerpt:
          'app.post("/tasks", (req,res) => { if (!req.body.title?.trim()) return res.status(400).json({error:"title required"}); res.status(201).json({title:req.body.title}); });',
        status: 'pending',
      },
    },
    { upsert: true },
  );
}
