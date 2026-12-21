const Quiz = require('../models/Quiz');
const LearningProfile = require('../models/LearningProfile');

exports.generateQuiz = async (req, res, next) => {
  try {
    const { topic, difficulty, count } = req.body || {};
    const profile = await LearningProfile.findOne({ user: req.user._id }).lean();
    const quizTopic = (topic || profile?.goal || 'General knowledge').trim();
    const quizDifficulty = difficulty || 'medium';
    const numQuestions = Math.min(Number(count) || 5, 10);

    const questions = [];
    for (let i = 0; i < numQuestions; i++) {
      questions.push({
        question: `Question ${i + 1}: What is an important concept in ${quizTopic}?`,
        type: 'mcq',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        explanation: 'This is a placeholder explanation. Replace with AI-generated content.',
        difficulty: quizDifficulty,
      });
    }

    const quiz = await Quiz.create({
      user: req.user._id,
      topic: quizTopic,
      difficulty: quizDifficulty,
      questions,
      totalQuestions: numQuestions,
    });
    return res.status(201).json({ quiz });
  } catch (err) {
    return next(err);
  }
};

exports.submitQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user._id });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    let score = 0;
    const graded = answers.map((a) => {
      const q = quiz.questions.id(a.questionId);
      const correct = q && q.correctAnswer === a.answer;
      if (correct) score++;
      return { questionId: a.questionId, answer: a.answer, correct };
    });
    quiz.answers = graded;
    quiz.score = score;
    quiz.status = 'graded';
    await quiz.save();
    return res.json({ quiz, score, total: quiz.totalQuestions });
  } catch (err) {
    return next(err);
  }
};

exports.listQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20).lean();
    return res.json({ quizzes });
  } catch (err) {
    return next(err);
  }
};

exports.getQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    return res.json({ quiz });
  } catch (err) {
    return next(err);
  }
};
