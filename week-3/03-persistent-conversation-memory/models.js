import mongoose from 'mongoose';
const conversationSchema = new mongoose.Schema(
  { _id: String, title: { type: String, required: true, maxlength: 100 } },
  { timestamps: true },
);
const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String, ref: 'Conversation', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true },
);
messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });
export const Conversation =
  mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
export const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
