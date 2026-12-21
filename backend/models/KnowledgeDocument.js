const mongoose = require('mongoose');

const KnowledgeDocumentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  type: { type: String, enum: ['text', 'pdf', 'docx'], default: 'text' },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isPublic: { type: Boolean, default: false },
  chunks: [{ type: String }],
}, { timestamps: true });

module.exports = mongoose.model('KnowledgeDocument', KnowledgeDocumentSchema);
