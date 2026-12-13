import { Conversation, Message } from './models.js';
import { requireRecord } from '../../shared/http.js';
export function createMongoStorage() {
  return {
    async read(id) {
      return Message.find({ conversationId: id })
        .sort({ createdAt: 1, _id: 1 })
        .select({ role: 1, content: 1, _id: 0 })
        .lean();
    },
    async append(id, prompt, response) {
      await Conversation.updateOne(
        { _id: id },
        { $setOnInsert: { title: prompt.slice(0, 100) }, $set: { updatedAt: new Date() } },
        { upsert: true },
      );
      // Ordered writes; standalone MongoDB does not make this a transaction.
      // insertMany allocates increasing ObjectIds, preserving user/assistant order on a timestamp tie.
      const createdAt = new Date();
      await Message.insertMany(
        [
          { conversationId: id, role: 'user', content: prompt, createdAt },
          { conversationId: id, role: 'assistant', content: response, createdAt },
        ],
        { ordered: true },
      );
    },
    async list() {
      const rows = await Conversation.find().sort({ updatedAt: -1, _id: 1 }).lean();
      return rows.map((row) => ({ id: row._id, title: row.title, updatedAt: row.updatedAt }));
    },
    async messages(id) {
      requireRecord(await Conversation.findById(id).lean(), 'Conversation');
      return this.read(id);
    },
    async clear(id) {
      await Message.deleteMany({ conversationId: id });
      await Conversation.deleteOne({ _id: id });
    },
  };
}
