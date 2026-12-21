const mongoose = require('mongoose');
const crypto = require('crypto');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const { signCredential, buildCertificateFields } = require('../utils/passport');

const ensureHash = async (cert) => {
  if (!cert) return null;
  if (cert.credentialHash) return cert;
  const hash = signCredential(buildCertificateFields(cert));
  cert.credentialHash = hash;
  try {
    await cert.save();
  } catch (error) {
    if (error && error.code === 11000) {
      const existing = await Certificate.findOne({ credentialHash: hash });
      if (existing) return existing;
    }
    throw error;
  }
  return cert;
};

const formatPublicCertificate = (cert) => {
  const shishya = cert.shishya && typeof cert.shishya === 'object' ? cert.shishya : null;
  const guru = cert.guru && typeof cert.guru === 'object' ? cert.guru : null;
  const skill = cert.skill && typeof cert.skill === 'object' ? cert.skill : null;
  return {
    credentialHash: cert.credentialHash,
    verificationCode: cert.verificationCode,
    score: cert.score ?? 100,
    issueDate: cert.issueDate,
    skill: skill ? { _id: skill._id, title: skill.title } : null,
    shishya: shishya ? { _id: shishya._id, name: shishya.name } : null,
    guru: guru ? { _id: guru._id, name: guru.name } : null,
    certificateUrl: cert.certificateUrl,
  };
};

exports.issueCertificate = async (req, res, next) => {
  try {
    const { shishya, skill, workshop, score } = req.body;

    if (!shishya || !mongoose.isValidObjectId(shishya)) {
      return res.status(400).json({ message: 'Valid shishya is required' });
    }
    const learner = await User.findById(shishya);
    if (!learner) {
      return res.status(404).json({ message: 'Learner not found' });
    }
    if (skill && !mongoose.isValidObjectId(skill)) {
      return res.status(400).json({ message: 'Valid skill is required' });
    }
    const numericScore = score === undefined || score === null || score === '' ? 100 : Number(score);
    if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
      return res.status(400).json({ message: 'Score must be a number from 0 to 100' });
    }

    const mockUrl = 'https://res.cloudinary.com/demo/image/upload/sample.pdf';
    const verificationCode = crypto.randomBytes(16).toString('hex');
    const issueDate = new Date();
    const credentialHash = signCredential({
      userId: shishya,
      skillId: skill || '',
      score: Math.round(numericScore),
      issuedAt: issueDate,
    });

    const certificate = await Certificate.create({
      shishya,
      guru: req.user.id,
      skill,
      workshop,
      score: Math.round(numericScore),
      issueDate,
      certificateUrl: mockUrl,
      verificationCode,
      credentialHash,
    });

    res.status(201).json(certificate);
  } catch (error) {
    next(error);
  }
};

exports.verifyCertificate = async (req, res, next) => {
  try {
    const raw = String(req.params.hash || '').trim().toLowerCase();
    if (!raw || raw.length < 16) {
      return res.status(404).json({ valid: false, message: 'Certificate not found' });
    }

    let cert = await Certificate.findOne({ credentialHash: raw })
      .populate('shishya', 'name')
      .populate('guru', 'name')
      .populate('skill', 'title');

    if (!cert) {
      const legacy = await Certificate.findOne({ verificationCode: raw });
      if (legacy) {
        await ensureHash(legacy);
        cert = await Certificate.findById(legacy._id)
          .populate('shishya', 'name')
          .populate('guru', 'name')
          .populate('skill', 'title');
      }
    }

    if (!cert) {
      return res.status(404).json({ valid: false, message: 'Certificate not found' });
    }

    return res.json({ valid: true, certificate: formatPublicCertificate(cert) });
  } catch (error) {
    next(error);
  }
};

exports.downloadCertificate = async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ message: 'Certificate id is required' });

    const query = mongoose.isValidObjectId(id)
      ? { _id: id }
      : { $or: [{ credentialHash: id.toLowerCase() }, { verificationCode: id }] };

    const cert = await Certificate.findOne(query)
      .populate('shishya', 'name')
      .populate('guru', 'name')
      .populate('skill', 'title');
    if (!cert) return res.status(404).json({ message: 'Certificate not found' });

    const ownerId = cert.shishya && (cert.shishya._id || cert.shishya);
    const isOwner = String(ownerId) === String(req.user._id);
    if (!isOwner) {
      return res.status(403).json({ message: 'You are not allowed to download this certificate', code: 'FORBIDDEN' });
    }

    const { assertPremiumAccess } = require('../services/premiumAccess');
    await assertPremiumAccess(req.user._id);

    await ensureHash(cert);
    return res.json({
      certificate: formatPublicCertificate(cert),
      downloadUrl: cert.certificateUrl,
      premium: true,
    });
  } catch (error) {
    if (error && error.code === 'PREMIUM_REQUIRED') {
      return res.status(403).json({
        message: 'Premium membership is required to download certificates',
        code: 'PREMIUM_REQUIRED',
      });
    }
    next(error);
  }
};

exports.previewCertificate = async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ message: 'Certificate id is required' });

    const query = mongoose.isValidObjectId(id)
      ? { _id: id }
      : { $or: [{ credentialHash: id.toLowerCase() }, { verificationCode: id }] };

    const cert = await Certificate.findOne(query)
      .populate('shishya', 'name')
      .populate('guru', 'name')
      .populate('skill', 'title');
    if (!cert) return res.status(404).json({ message: 'Certificate not found' });

    const ownerId = cert.shishya && (cert.shishya._id || cert.shishya);
    if (String(ownerId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You are not allowed to preview this certificate', code: 'FORBIDDEN' });
    }

    const { isPremiumActive } = require('../services/premiumAccess');
    const premium = await isPremiumActive(req.user._id);
    await ensureHash(cert);

    return res.json({
      certificate: formatPublicCertificate(cert),
      premium,
      canDownload: premium,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyCertificates = async (req, res, next) => {
  try {
    const certs = await Certificate.find({ shishya: req.user._id })
      .sort({ issueDate: -1 })
      .populate('skill', 'title')
      .populate('guru', 'name');

    const items = [];
    for (const cert of certs) {
      const ensured = await ensureHash(cert);
      items.push(formatPublicCertificate(ensured));
    }

    return res.json({ items });
  } catch (error) {
    next(error);
  }
};
