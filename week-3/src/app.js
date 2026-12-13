import { z } from 'zod';
import { createApp, errors, parse, text, chatId } from '../../shared/http.js';
import { generate } from '../../shared/ai.js';
import { createQueue } from '../../shared/queue.js';
import { tutorPrompt } from './prompt.js';
export function createWeek3App({ ai, storage, mode = 'map' }) {
  const app = createApp();
  const queue = createQueue();
  app.get('/api/mode', (_req, res) => res.json({ mode }));
  app.post(['/api/tutor/chat', '/api/ai/chat'], async (req, res) => {
    const { conversationId, prompt } = parse(
      z.object({ conversationId: chatId, prompt: text() }),
      req.body,
    );
    const response = await queue(mode === 'array' ? 'shared-array' : conversationId, async () => {
      const history = await storage.read(conversationId);
      const response = await generate(ai, [
        { role: 'system', content: tutorPrompt },
        ...history,
        { role: 'user', content: prompt },
      ]);
      await storage.append(conversationId, prompt, response);
      return response;
    });
    res.json({ conversationId, response });
  });
  app.delete('/api/tutor/conversations/:id', async (req, res) => {
    const id = parse(chatId, req.params.id);
    await queue(mode === 'array' ? 'shared-array' : id, () => storage.clear(id));
    res.sendStatus(204);
  });
  if (mode === 'mongo') {
    app.get('/api/conversations', async (_req, res) => res.json(await storage.list()));
    app.get('/api/conversations/:id/messages', async (req, res) => {
      const conversationId = parse(chatId, req.params.id);
      res.json({ conversationId, messages: await storage.messages(conversationId) });
    });
  }
  return errors(app);
}
