import { connectDatabase } from '../../shared/config.js';
import { createAI } from '../../shared/ai.js';
import { createWeek2App } from './app.js';
import { StudyPlan } from './models.js';
await connectDatabase();
await StudyPlan.init();
createWeek2App({ ai: createAI() }).listen(3200, '127.0.0.1', () =>
  console.log('Week 2 API: http://127.0.0.1:3200'),
);
