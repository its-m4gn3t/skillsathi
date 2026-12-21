const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  type: { type: String, enum: ['mcq', 'short', 'truefalse'], default: 'mcq' },
  options: [{ type: String }],
  correctAnswer: { type: String, default: '' },
  explanation: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
}, { _id: true });

const QuizSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  questions: [QuestionSchema],
  answers: [{ questionId: mongoose.Schema.Types.ObjectId, answer: String, correct: Boolean }],
  score: { type: Number, default: 0 },
  totalQuestions: { type: Number, default: 0 },
  status: { type: String, enum: ['generated', 'submitted', 'graded'], default: 'generated' },
}, { timestamps: true });

module.exports = mongoose.model('Quiz', QuizSchema);
