const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimiter = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');

const authRoutes = require('./routes/authRoutes');
const skillRoutes = require('./routes/skillRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const messageRoutes = require('./routes/messageRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const workshopRoutes = require('./routes/workshopRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const billingRoutes = require('./routes/billingRoutes');
const plansRoutes = require('./routes/plansRoutes');
const walletRoutes = require('./routes/walletRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const callRoutes = require('./routes/callRoutes');
const aiRoutes = require('./routes/aiRoutes');
const communityRoutes = require('./routes/communityRoutes');
const supportRoutes = require('./routes/supportRoutes');
const jobRoutes = require('./routes/jobRoutes');
const topupRoutes = require('./routes/topupRoutes');
const transferRoutes = require('./routes/transferRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const learningProfileRoutes = require('./routes/learningProfileRoutes');
const learningPlanRoutes = require('./routes/learningPlanRoutes');
const quizRoutes = require('./routes/quizRoutes');
const learningMemoryRoutes = require('./routes/learningMemoryRoutes');
const knowledgeRoutes = require('./routes/knowledgeRoutes');
const kycRoutes = require('./routes/kycRoutes');
const contractRoutes = require('./routes/contractRoutes');
const guruRecommendationRoutes = require('./routes/guruRecommendationRoutes');
const roadmapRoutes = require('./routes/roadmapRoutes');
const premiumRoutes = require('./routes/premiumRoutes');
const { webhookHandler } = require('./controllers/paymentController');

const app = express();

app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
}));
app.use(helmet());
app.use(rateLimiter);

app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhookHandler);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('<h1>Skill Connect API</h1><p>Welcome to the P2P Skill Exchange Platform!</p>');
});

app.use('/api/auth', authRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/workshops', workshopRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/users', userRoutes);
app.use('/api/plans', plansRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/topup', topupRoutes);
app.use('/api/transfer', transferRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/ai/learning-profile', learningProfileRoutes);
app.use('/api/ai/learning-plans', learningPlanRoutes);
app.use('/api/ai/quizzes', quizRoutes);
app.use('/api/ai/learning-memory', learningMemoryRoutes);
app.use('/api/ai/knowledge', knowledgeRoutes);
app.use('/api/kyc', kycRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/ai/guru-recommendations', guruRecommendationRoutes);
app.use('/api/roadmaps', roadmapRoutes);
app.use('/api/premium', premiumRoutes);
app.use(errorHandler);

module.exports = app;
