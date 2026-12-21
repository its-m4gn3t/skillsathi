const { SYSTEM_POLICY_LAYER, MODE_PROMPTS, PROMPT_VERSIONS } = require('./constants');
const { redact } = require('./redact');

const WINDOW_SIZE = 6;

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
    const KnowledgeDocument = require('../../models/KnowledgeDocument');
    if (!query) return [];
    const q = query.toLowerCase();
    const docs = await KnowledgeDocument.find({
      $or: [{ uploadedBy: userId }, { isPublic: true }],
    }).lean();
    const results = [];
    for (const doc of docs) {
      for (const chunk of doc.chunks || []) {
        if (chunk.toLowerCase().includes(q)) {
          results.push({ title: doc.title, snippet: chunk.slice(0, 150) });
        }
      }
    }
    return results.slice(0, 3);
  } catch (err) {
    return [];
  }
};

const buildContext = async ({ user, mode, messages, partnerId }) => {
  const safeMessages = redact(messages).map((message) => ({ role: message.role, content: message.content }));
  const window = safeMessages.slice(-WINDOW_SIZE);
  const curriculum = await getPartnerCurriculum(partnerId);
  const profile = await getLearningProfile(user._id);
  const memory = await getLearningMemory(user._id);
  const lastUserMsg = messages.filter((m) => m.role === 'user').pop();
  const knowledge = await searchKnowledge(user._id, lastUserMsg?.content || '');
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
