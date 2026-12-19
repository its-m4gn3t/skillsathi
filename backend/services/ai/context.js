const { SYSTEM_POLICY_LAYER, MODE_PROMPTS, PROMPT_VERSIONS } = require('./constants');
const { redact } = require('./redact');

const WINDOW_SIZE = 6;

const getPartnerCurriculum = async (partnerId) => {
  if (!partnerId) return { skillCount: 0, skillTitles: [] };
  const Skill = require('../../models/Skill');
  const skills = await Skill.find({ guru: partnerId, status: 'active' }).select('title').lean();
  return { skillCount: skills.length, skillTitles: skills.map((skill) => skill.title) };
};

const buildContext = async ({ user, mode, messages, partnerId }) => {
  const safeMessages = redact(messages).map((message) => ({ role: message.role, content: message.content }));
  const window = safeMessages.slice(-WINDOW_SIZE);
  const curriculum = await getPartnerCurriculum(partnerId);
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
  };
};

module.exports = { buildContext };
