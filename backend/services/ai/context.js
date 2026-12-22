const { SYSTEM_POLICY_LAYER, MODE_PROMPTS, PROMPT_VERSIONS } = require('./constants');
const { redact } = require('./redact');

const WINDOW_SIZE = 6;
const MAX_MESSAGE_CHARS = 2000;
const MAX_KNOWLEDGE_RESULTS = 3;

const getPartnerCurriculum = async (partnerId) => {
  if (!partnerId) return { skillCount: 0, skillTitles: [] };
  const Skill = require('../../models/Skill');
  const skills = await Skill.find({ guru: partnerId, status: 'active' }).select('title').lean();
  return { skillCount: skills.length, skillTitles: skills.map((skill) => skill.title) };
};

const getLearningProfile = async (userId) => {
  try {
    const LearningProfile = require('../../models/LearningProfile');
    return await LearningProfile.findOne({ user: userId }).lean();
  } catch (err) {
    return null;
  }
};

const getLearningMemory = async (userId) => {
  try {
    const LearningMemory = require('../../models/LearningMemory');
    return await LearningMemory.findOne({ user: userId }).lean();
  } catch (err) {
    return null;
  }
};

const searchKnowledge = async (userId, query) => {
  try {
    if (!query) return [];
    const KnowledgeDocument = require('../../models/KnowledgeDocument');
    const q = query.toLowerCase().slice(0, 200);
    const docs = await KnowledgeDocument.find({
      $or: [{ uploadedBy: userId }, { isPublic: true }],
    }).select('title chunks').limit(50).lean();
    const results = [];
    for (const doc of docs) {
      for (const chunk of doc.chunks || []) {
        if (chunk.toLowerCase().includes(q)) {
          results.push({ title: doc.title, snippet: chunk.slice(0, 150) });
          if (results.length >= MAX_KNOWLEDGE_RESULTS) return results;
        }
      }
    }
    return results;
  } catch (err) {
    return [];
  }
};

const buildContext = async ({ user, mode, messages, partnerId, compact = false }) => {
  const safeMessages = redact(messages)
    .map((message) => ({
      role: message.role,
      content: typeof message.content === 'string' ? message.content.slice(0, MAX_MESSAGE_CHARS) : '',
    }))
    .filter((message) => message.content);
  const window = safeMessages.slice(-WINDOW_SIZE);
  const lastUserMsg = [...safeMessages].reverse().find((m) => m.role === 'user');
  const needsLearnerContext = !compact && mode !== 'guru_copilot';
  const [curriculum, profile, memory, knowledge] = await Promise.all([
    getPartnerCurriculum(partnerId),
    needsLearnerContext ? getLearningProfile(user._id) : Promise.resolve(null),
    needsLearnerContext ? getLearningMemory(user._id) : Promise.resolve(null),
    needsLearnerContext ? searchKnowledge(user._id, lastUserMsg?.content || '') : Promise.resolve([]),
  ]);
  return {
    systemPolicy: SYSTEM_POLICY_LAYER,
    promptVersion: PROMPT_VERSIONS[mode] || '1.0.0',
    modePrompt: MODE_PROMPTS[mode] || MODE_PROMPTS.socratic,
    relationship: {
      status: 'approved',
      role: user.role,
      tier: user.tier,
      kyc_status: user.kyc_status,
    },
    curriculum,
    conversationWindow: window,
    learnerProfile: profile ? {
      goal: profile.goal,
      skillLevel: profile.skillLevel,
      preferredLanguage: profile.preferredLanguage,
      dailyStudyMinutes: profile.dailyStudyMinutes,
      explanationStyle: profile.explanationStyle,
    } : null,
    learningMemory: memory && memory.consentGiven ? {
      topicsStudied: memory.topicsStudied,
      weakAreas: memory.weakAreas,
      strongAreas: memory.strongAreas,
      currentRoadmap: memory.currentRoadmap,
    } : null,
    knowledgeResults: knowledge,
  };
};

module.exports = { buildContext };
