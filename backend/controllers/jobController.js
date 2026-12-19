const mongoose = require('mongoose');
const Job = require('../models/Job');
const JobApplication = require('../models/JobApplication');
const Certificate = require('../models/Certificate');

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeSkills = (raw) => {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const tag = String(item || '').trim().toLowerCase().slice(0, 40);
    if (tag.length < 2 || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
    if (out.length >= 10) break;
  }
  return out;
};

const isJobOwner = (job, user) => {
  if (!job || !user) return false;
  if (user.role === 'Admin') return true;
  const posterId = job.poster && job.poster._id ? job.poster._id : job.poster;
  return String(posterId) === String(user._id);
};

const listJobs = async (req, res) => {
  try {
    const filter = { status: 'open' };
    const q = String(req.query.q || '').trim();
    const skill = String(req.query.skill || '').trim().toLowerCase();
    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: pattern }, { company: pattern }, { description: pattern }];
    }
    if (skill) filter.skills = skill;

    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('poster', 'name role avatar');

    return res.json({ items: jobs });
  } catch (error) {
    console.error('listJobs failed:', error);
    return res.status(500).json({ message: 'Could not load jobs' });
  }
};

const getJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found' });
    }
    const job = await Job.findById(req.params.id).populate('poster', 'name role avatar');
    if (!job) return res.status(404).json({ message: 'Job not found' });
    return res.json({ job });
  } catch (error) {
    console.error('getJob failed:', error);
    return res.status(500).json({ message: 'Could not load the job' });
  }
};

const createJob = async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const skills = normalizeSkills(req.body.skills);
    const type = String(req.body.type || 'Full-time');
    const company = String(req.body.company || '').trim().slice(0, 120);
    const location = String(req.body.location || '').trim().slice(0, 120);
    const salaryRange = String(req.body.salaryRange || '').trim().slice(0, 80);

    if (title.length < 3) {
      return res.status(400).json({ message: 'Title must be at least 3 characters' });
    }
    if (description.length < 20) {
      return res.status(400).json({ message: 'Description must be at least 20 characters' });
    }
    if (skills.length === 0) {
      return res.status(400).json({ message: 'Add at least one skill' });
    }
    if (!JOB_TYPES.includes(type)) {
      return res.status(400).json({ message: 'Invalid job type' });
    }

    const job = await Job.create({
      poster: req.user._id,
      title,
      company,
      description,
      skills,
      location,
      type,
      salaryRange,
    });

    return res.status(201).json({ job });
  } catch (error) {
    console.error('createJob failed:', error);
    return res.status(500).json({ message: 'Could not post the job' });
  }
};

const closeJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (!isJobOwner(job, req.user)) {
      return res.status(403).json({ message: 'Only the poster or an admin can close this job' });
    }
    job.status = 'closed';
    await job.save();
    return res.json({ job });
  } catch (error) {
    console.error('closeJob failed:', error);
    return res.status(500).json({ message: 'Could not close the job' });
  }
};

const applyToJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.status !== 'open') {
      return res.status(400).json({ message: 'This job is closed' });
    }
    const note = String(req.body.note || '').trim().slice(0, 1000);
    const existing = await JobApplication.findOne({ job: job._id, applicant: req.user._id });
    if (existing) {
      return res.status(409).json({ message: 'You already applied to this job' });
    }
    try {
      const application = await JobApplication.create({
        job: job._id,
        applicant: req.user._id,
        note,
      });
      return res.status(201).json({ application });
    } catch (error) {
      if (error && error.code === 11000) {
        return res.status(409).json({ message: 'You already applied to this job' });
      }
      throw error;
    }
  } catch (error) {
    console.error('applyToJob failed:', error);
    return res.status(500).json({ message: 'Could not apply to the job' });
  }
};

const scoreApplicantPassport = async (applicantId, jobSkills) => {
  const certs = await Certificate.find({ shishya: applicantId }).populate('skill', 'title');
  const matched = new Set();
  let scoreTotal = 0;
  let matchingScores = 0;
  let matchingCount = 0;

  for (const cert of certs) {
    const title = String(cert.skill?.title || '').trim().toLowerCase();
    const score = Number(cert.score ?? 100);
    scoreTotal += score;
    let didMatch = false;
    for (const skill of jobSkills) {
      if (title && (title === skill || title.includes(skill) || skill.includes(title))) {
        matched.add(skill);
        didMatch = true;
      }
    }
    if (didMatch) {
      matchingScores += score;
      matchingCount += 1;
    }
  }

  const avgScore = matchingCount > 0 ? matchingScores / matchingCount : (certs.length ? scoreTotal / certs.length : 0);
  const passportScore = certs.length === 0
    ? 0
    : Math.round(Math.min(100, matched.size * 25 + avgScore * 0.25));

  return {
    matchedSkills: Array.from(matched),
    certificateCount: certs.length,
    passportScore,
  };
};

const getJobApplicants = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (!isJobOwner(job, req.user)) {
      return res.status(403).json({ message: 'Only the poster or an admin can see applicants' });
    }

    const applications = await JobApplication.find({ job: job._id })
      .populate('applicant', 'name email avatar role kyc_status')
      .sort({ createdAt: 1 });

    const ranked = [];
    for (const application of applications) {
      const passport = await scoreApplicantPassport(application.applicant?._id, job.skills);
      ranked.push({ application, ...passport });
    }

    ranked.sort((a, b) => (
      b.passportScore - a.passportScore
      || b.matchedSkills.length - a.matchedSkills.length
      || new Date(a.application.createdAt) - new Date(b.application.createdAt)
    ));

    return res.json({
      job: { _id: job._id, title: job.title, skills: job.skills, status: job.status },
      applicants: ranked.map((item, index) => ({
        rank: index + 1,
        applicationId: item.application._id,
        status: item.application.status,
        note: item.application.note,
        createdAt: item.application.createdAt,
        applicant: item.application.applicant,
        matchedSkills: item.matchedSkills,
        passportScore: item.passportScore,
        certificateCount: item.certificateCount,
      })),
    });
  } catch (error) {
    console.error('getJobApplicants failed:', error);
    return res.status(500).json({ message: 'Could not load applicants' });
  }
};

const getMyApplications = async (req, res) => {
  try {
    const applications = await JobApplication.find({ applicant: req.user._id })
      .sort({ createdAt: -1 })
      .populate({ path: 'job', populate: { path: 'poster', select: 'name' } });
    return res.json({ items: applications });
  } catch (error) {
    console.error('getMyApplications failed:', error);
    return res.status(500).json({ message: 'Could not load your applications' });
  }
};

module.exports = {
  JOB_TYPES,
  listJobs,
  getJob,
  createJob,
  closeJob,
  applyToJob,
  getJobApplicants,
  getMyApplications,
};
