const crypto = require('crypto');
const AITutorSession = require('../../models/AITutorSession');
const PointTransaction = require('../../models/PointTransaction');
const Wallet = require('../../models/Wallet');
const { assertApprovedMentorship, assertKycVerified, createHttpError } = require('./policy');
const { buildContext } = require('./context');
const providerModule = require('./provider');
const generateText = (...args) => providerModule.generateText(...args);

const { TEXT_TURN_POINTS, PROMPT_VERSIONS } = require('./constants');

const validateMessage = (payload) => {
  if (!payload || typeof payload !== 'object') {
    throw createHttpError(400, 'INVALID_INPUT', 'Message body is required');
  }
  const { content, mode = 'socratic', sessionId } = payload;
  if (typeof content !== 'string' || content.trim().length === 0) {
    throw createHttpError(400, 'INVALID_INPUT', 'content must be a non-empty string');
  }
  if (content.length > 4000) {
    throw createHttpError(413, 'MESSAGE_TOO_LONG', 'content must be 4000 characters or less');
  }
  if (!['socratic', 'code_review', 'drill', 'explain', 'practice', 'quiz'].includes(mode)) {
    throw createHttpError(400, 'INVALID_MODE', 'mode must be socratic, code_review, drill, explain, practice or quiz');
  }
  if (sessionId !== undefined && !/^[A-Za-z0-9-]{8,64}$/.test(sessionId)) {
    throw createHttpError(400, 'INVALID_SESSION_ID', 'sessionId is invalid');
  }
  return { content, mode, sessionId };
};

const getOrCreateWallet = async (userId) => Wallet.findOneAndUpdate(
  { user: userId },
  { $setOnInsert: { balancePoints: 0 } },
  { new: true, upsert: true, setDefaultsOnInsert: true }
);

const lockMentorship = async (user, session) => {
  await assertKycVerified(user);
  const link = await assertApprovedMentorship(user);
  if (session && session.user.toString() !== user._id.toString()) {
    throw createHttpError(403, 'POLICY_DENIED', 'Session not found for this user');
  }
  return link;
};

const buildConversationMessages = (session, content) => [
  ...(session && session.turns ? session.turns.slice(-6) : []),
  { role: 'user', content },
];

const runTurn = async ({ user, payload, idempotencyKey }) => {
  const { content, mode, sessionId } = validateMessage(payload);
  const key = idempotencyKey || crypto.randomUUID();

  const mentorPromise = lockMentorship(user)
    .then((mentor) => ({ ok: true, mentor }))
    .catch((error) => ({ ok: false, error }));

  const [session, existing, wallet, mentorResult] = await Promise.all([
    sessionId ? AITutorSession.findById(sessionId).lean() : Promise.resolve(null),
    PointTransaction.findOne({ user: user._id, idempotencyKey: key }).lean(),
    getOrCreateWallet(user._id),
    mentorPromise,
  ]);

  if (sessionId && !session) throw createHttpError(404, 'SESSION_NOT_FOUND', 'Session not found');
  if (session && session.user.toString() !== user._id.toString()) {
    throw createHttpError(403, 'POLICY_DENIED', 'Session not found for this user');
  }
  if (!mentorResult.ok) throw mentorResult.error;
  const mentor = mentorResult.mentor;

  if (existing) {
    const lastTurn = session && session.turns && session.turns.length ? session.turns[session.turns.length - 1] : null;
    return {
      sessionId: session ? session._id : existing.refId,
      response: lastTurn && lastTurn.role === 'tutor' ? lastTurn.content : 'Request already completed.',
      receipt: {
        idempotencyKey: existing.idempotencyKey,
        pointsCharged: 0,
        refund: null,
        balanceAfter: existing.balanceAfter,
        model: 'cache',
        latencyMs: 0,
        originalPointsCharged: existing.points < 0 ? -existing.points : 0,
      },
      context: {
        promptVersion: PROMPT_VERSIONS[mode] || '1.0.0',
        role: user.role,
        tier: user.tier,
      },
      duplicate: true,
    };
  }

  if (wallet.balancePoints < TEXT_TURN_POINTS) {
    throw createHttpError(402, 'INSUFFICIENT_POINTS', 'Not enough points for a tutor turn');
  }

  const context = await buildContext({
    user,
    mode,
    messages: buildConversationMessages(session, content),
    partnerId: mentor.guru,
  });

  const prompt = [
    `[SYSTEM POLICY] ${context.systemPolicy}`,
    `[MODE] ${context.modePrompt}`,
    `[PROMPT VERSION] ${context.promptVersion}`,
    context.learnerProfile ? `[LEARNER] level=${context.learnerProfile.skillLevel}, lang=${context.learnerProfile.preferredLanguage}, style=${context.learnerProfile.explanationStyle}, daily=${context.learnerProfile.dailyStudyMinutes}min, goal=${context.learnerProfile.goal || 'none'}` : null,
    context.learningMemory ? `[MEMORY] topics=${context.learningMemory.topicsStudied.join(',') || 'none'}, weak=${context.learningMemory.weakAreas.join(',') || 'none'}, strong=${context.learningMemory.strongAreas.join(',') || 'none'}` : null,
    context.knowledgeResults && context.knowledgeResults.length ? `[KNOWLEDGE] ${context.knowledgeResults.map((r) => `${r.title}: ${r.snippet}`).join(' | ')}` : null,
    `[CURRICULUM] ${context.curriculum.skillCount} approved skills: ${context.curriculum.skillTitles.slice(0, 8).join(', ')}`,
    ...context.conversationWindow.map((message) => `${message.role.toUpperCase()}: ${message.content}`),
    'Answer in a short, safe reply. Ask a diagnostic question when useful.',
  ].filter(Boolean).join('\n');

  const startedAt = Date.now();
  let upstream;
  try {
    upstream = await generateText({ prompt, mode, sessionId: session && session._id });
  } catch (error) {
    await PointTransaction.create({
      user: user._id,
      type: 'ai_refund',
      points: TEXT_TURN_POINTS,
      balanceAfter: wallet.balancePoints,
      description: 'AI turn refund for upstream failure',
      refType: 'ai_session',
      refId: sessionId || null,
      idempotencyKey: `${key}-refund`,
    });
    throw Object.assign(error, { refundTransactionId: `${key}-refund` });
  }
  const latencyMs = Date.now() - startedAt;
  const balanceAfter = wallet.balancePoints - TEXT_TURN_POINTS;

  const turns = [...(session && session.turns ? session.turns : []), { role: 'user', content }, { role: 'tutor', content: upstream.text }];
  const takeaways = (session && session.summary && session.summary.takeaways)
    ? [...session.summary.takeaways, `Tried ${mode} with a measured step.`]
    : [`Tried ${mode} with a measured step.`];

  const summary = {
    takeaways: takeaways.slice(-10),
    masteryGaps: (session && session.summary && session.summary.masteryGaps) ? session.summary.masteryGaps : [],
    nextDrill: 'Explain your next step in one sentence.',
  };

  const sessionPromise = session
    ? AITutorSession.findByIdAndUpdate(
      session._id,
      { $set: { turns: turns.slice(-24), summary } },
      { new: true }
    ).lean()
    : AITutorSession.create({
      user: user._id,
      mode,
      status: 'active',
      turns: turns.slice(-24),
      summary,
    }).then((created) => created.toObject());

  const [, updatedWallet, savedSession] = await Promise.all([
    PointTransaction.create({
      user: user._id,
      type: 'ai_charge',
      points: -TEXT_TURN_POINTS,
      balanceAfter,
      description: 'AI tutor turn',
      refType: 'ai_session',
      refId: (session && session._id) ? String(session._id) : (sessionId || null),
      idempotencyKey: key,
    }),
    Wallet.findOneAndUpdate(
      { user: user._id },
      { $inc: { balancePoints: -TEXT_TURN_POINTS } },
      { new: true }
    ).lean(),
    sessionPromise,
  ]);

  return {
    sessionId: savedSession._id,
    response: upstream.text,
    receipt: {
      idempotencyKey: key,
      pointsCharged: TEXT_TURN_POINTS,
      refund: null,
      balanceAfter: updatedWallet ? updatedWallet.balancePoints : null,
      model: upstream.model,
      latencyMs,
      cacheHit: Boolean(upstream.cache_hit),
    },
    context: {
      promptVersion: context.promptVersion,
      role: context.relationship.role,
      tier: context.relationship.tier,
    },
    duplicate: false,
  };
};

const getSummary = async (user, sessionId) => {
  const session = await AITutorSession.findById(sessionId).lean();
  if (!session || session.user.toString() !== user._id.toString()) {
    throw createHttpError(404, 'SESSION_NOT_FOUND', 'Session not found');
  }
  return {
    sessionId: session._id,
    mode: session.mode,
    status: session.status,
    summary: session.summary,
    turnCount: session.turns ? session.turns.length : 0,
  };
};

const generateGuruDraft = async (user, { text, mentorId } = {}) => {
  if (user.role !== 'Guru') throw createHttpError(403, 'FORBIDDEN_ROLE', 'Guru role required');
  const safeText = (typeof text === 'string' && text.trim()) ? text.trim() : '';
  const context = await buildContext({
    user,
    mode: 'guru_copilot',
    messages: safeText ? [{ role: 'user', content: safeText }] : [],
    partnerId: mentorId || null,
    compact: true,
  });
  const prompt = [
    '[MODE] You are Guru Copilot. Draft intake questions before approving a mentorship.',
    `[POLICY] ${context.systemPolicy}`,
    `[CURRICULUM] ${context.curriculum.skillCount} approved skills`,
    safeText ? `WORK: ${safeText}` : 'NO_BRIEF',
    'Return a short set of intake questions and one approval checklist.',
  ].join('\n');

  const upstream = await generateText({ prompt, mode: 'guru_copilot' });
  return {
    draft: upstream.text,
    promptVersion: context.promptVersion,
    mode: 'guru_copilot',
  };
};

module.exports = { runTurn, getSummary, generateGuruDraft, lockMentorship };
