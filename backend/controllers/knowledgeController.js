const KnowledgeDocument = require('../models/KnowledgeDocument');

const chunkText = (text, size = 500) => {
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + size));
    i += size;
  }
  return chunks;
};

exports.uploadDocument = async (req, res, next) => {
  try {
    const { title, content, isPublic } = req.body || {};
    if (!title || !title.trim()) return res.status(400).json({ message: 'title is required' });
    if (!content || !content.trim()) return res.status(400).json({ message: 'content is required' });
    const doc = await KnowledgeDocument.create({
      title: title.trim(),
      content: content.trim(),
      type: 'text',
      uploadedBy: req.user._id,
      isPublic: Boolean(isPublic),
      chunks: chunkText(content.trim()),
    });
    return res.status(201).json({ document: doc });
  } catch (err) {
    return next(err);
  }
};

exports.listDocuments = async (req, res, next) => {
  try {
    const docs = await KnowledgeDocument.find({
      $or: [{ uploadedBy: req.user._id }, { isPublic: true }],
    }).select('title type isPublic createdAt').sort({ createdAt: -1 }).lean();
    return res.json({ documents: docs });
  } catch (err) {
    return next(err);
  }
};

exports.getDocument = async (req, res, next) => {
  try {
    const doc = await KnowledgeDocument.findOne({
      _id: req.params.id,
      $or: [{ uploadedBy: req.user._id }, { isPublic: true }],
    }).lean();
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    return res.json({ document: doc });
  } catch (err) {
    return next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    await KnowledgeDocument.deleteOne({ _id: req.params.id, uploadedBy: req.user._id });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

exports.searchKnowledge = async (req, res, next) => {
  try {
    const query = (req.query.q || '').trim().toLowerCase();
    if (!query) return res.json({ results: [] });
    const docs = await KnowledgeDocument.find({
      $or: [{ uploadedBy: req.user._id }, { isPublic: true }],
    }).lean();
    const results = [];
    for (const doc of docs) {
      for (const chunk of doc.chunks || []) {
        if (chunk.toLowerCase().includes(query)) {
          results.push({ documentId: doc._id, title: doc.title, snippet: chunk.slice(0, 200) });
        }
      }
    }
    return res.json({ results: results.slice(0, 10) });
  } catch (err) {
    return next(err);
  }
};
