const mongoose = require('mongoose');
const Skill = require('../models/Skill');

const toNumber = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value).split(',').map((item) => item.trim()).filter(Boolean);
};

const buildQuery = (query) => {
  const {
    search, q, mode, minPrice, maxPrice, minRating, tag,
  } = query;
  const term = String(q || search || '').trim();
  const filter = { status: { $ne: 'flagged' } };

  if (term) {
    const regex = new RegExp(escapeRegex(term), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
  }

  const modes = parseList(mode);
  if (modes.length > 0) {
    filter.mode = {
      $in: modes.map((item) => (item.toLowerCase() === 'online' ? 'Online' : 'Offline')),
    };
  }

  const minP = toNumber(minPrice);
  const maxP = toNumber(maxPrice);
  if (minP !== null || maxP !== null) {
    filter.hourlyRate = {};
    if (minP !== null) filter.hourlyRate.$gte = minP;
    if (maxP !== null) filter.hourlyRate.$lte = maxP;
  }

  const minR = toNumber(minRating);
  if (minR !== null) filter.averageRating = { $gte: minR };

  const tags = parseList(tag);
  if (tags.length > 0) {
    filter.tags = { $in: tags.map((item) => new RegExp(`^${escapeRegex(item)}$`, 'i')) };
  }

  return { filter, term };
};

const listSkills = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
    const sortKey = String(req.query.sort || 'relevance');
    const lat = toNumber(req.query.lat);
    const lng = toNumber(req.query.lng);
    const hasGeo = lat !== null && lng !== null;
    const radiusKm = toNumber(req.query.radiusKm ?? req.query.radius);
    const { filter, term } = buildQuery(req.query);

    const docs = await Skill.find(filter).populate('guru', 'name avatar').lean();

    let items = docs.map((skill) => {
      let distanceKm = null;
      const coords = skill.location?.coordinates;
      if (hasGeo && Array.isArray(coords) && coords.length === 2) {
        distanceKm = Number(haversineKm(lat, lng, coords[1], coords[0]).toFixed(2));
      } else if (hasGeo && skill.mode === 'Offline' && skill.guru?.location?.coordinates?.length === 2) {
        distanceKm = null;
      }
      return { ...skill, distanceKm };
    });

    if (hasGeo && radiusKm !== null) {
      items = items.filter((item) => item.distanceKm !== null && item.distanceKm <= radiusKm);
    }

    if (term) {
      const lower = term.toLowerCase();
      items.forEach((item) => {
        let score = 0;
        if (item.title?.toLowerCase().includes(lower)) score += 3;
        if ((item.tags || []).some((tag) => tag.toLowerCase().includes(lower))) score += 2;
        if (item.description?.toLowerCase().includes(lower)) score += 1;
        if (item.featured) score += 0.5;
        item._relevance = score;
      });
    }

    const timeValue = (item) => new Date(item.createdAt || 0).getTime();
    const sorters = {
      distance: (a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) return timeValue(b) - timeValue(a);
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      },
      rating: (a, b) => (b.averageRating || 0) - (a.averageRating || 0) || timeValue(b) - timeValue(a),
      price_asc: (a, b) => (a.hourlyRate || 0) - (b.hourlyRate || 0),
      price_desc: (a, b) => (b.hourlyRate || 0) - (a.hourlyRate || 0),
      newest: (a, b) => timeValue(b) - timeValue(a),
      relevance: (a, b) => {
        if (term) {
          const diff = (b._relevance || 0) - (a._relevance || 0);
          if (diff !== 0) return diff;
        } else {
          const boost = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
          if (boost !== 0) return boost;
        }
        return (b.averageRating || 0) - (a.averageRating || 0) || timeValue(b) - timeValue(a);
      },
    };

    items.sort(sorters[sortKey] || sorters.relevance);
    items.forEach((item) => { delete item._relevance; });

    const total = items.length;
    const paged = items.slice((page - 1) * limit, page * limit);

    const allDocs = await Skill.find({ status: { $ne: 'flagged' } })
      .select('mode tags hourlyRate averageRating')
      .lean();

    const tagSet = new Set();
    const modeSet = new Set();
    let priceMin = Infinity;
    let priceMax = 0;
    let ratingMin = Infinity;
    let ratingMax = 0;

    allDocs.forEach((doc) => {
      if (doc.mode) modeSet.add(doc.mode);
      (doc.tags || []).forEach((tag) => tagSet.add(tag));
      const price = Number(doc.hourlyRate) || 0;
      priceMin = Math.min(priceMin, price);
      priceMax = Math.max(priceMax, price);
      const rating = Number(doc.averageRating) || 0;
      ratingMin = Math.min(ratingMin, rating);
      ratingMax = Math.max(ratingMax, rating);
    });

    const facets = {
      modes: Array.from(modeSet),
      tags: Array.from(tagSet).slice(0, 30),
      priceRange: {
        min: Number.isFinite(priceMin) ? priceMin : 0,
        max: priceMax,
      },
      rating: {
        min: Number.isFinite(ratingMin) ? ratingMin : 0,
        max: ratingMax,
      },
    };

    res.status(200).json({
      items: paged,
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      facets,
    });
  } catch (error) {
    next(error);
  }
};

const getNearbySkills = async (req, res, next) => {
  const lat = toNumber(req.query.lat);
  const lng = toNumber(req.query.lng);
  if (lat === null || lng === null) {
    return res.status(400).json({ message: 'lat and lng are required' });
  }
  if (!req.query.radiusKm && !req.query.radius) {
    req.query.radiusKm = '25';
  }
  if (!req.query.sort) {
    req.query.sort = 'distance';
  }
  return listSkills(req, res, next);
};

const getSuggestions = async (req, res, next) => {
  try {
    const term = String(req.query.q || '').trim();
    if (!term) return res.status(200).json({ suggestions: [] });
    const regex = new RegExp(escapeRegex(term), 'i');
    const docs = await Skill.find({
      status: { $ne: 'flagged' },
      $or: [{ title: regex }, { tags: regex }],
    }).select('title tags').limit(40).lean();

    const seen = new Set();
    const suggestions = [];
    docs.forEach((doc) => {
      const candidates = [doc.title, ...(doc.tags || [])];
      candidates.forEach((candidate) => {
        if (!candidate) return;
        const key = candidate.toLowerCase();
        if (key.includes(term.toLowerCase()) && !seen.has(key)) {
          seen.add(key);
          suggestions.push(candidate);
        }
      });
    });

    return res.status(200).json({ suggestions: suggestions.slice(0, 6) });
  } catch (error) {
    return next(error);
  }
};

const scopedSort = (sort) => {
  if (sort === 'price_asc') return { hourlyRate: 1 };
  if (sort === 'price_desc') return { hourlyRate: -1 };
  if (sort === 'rating') return { averageRating: -1 };
  if (sort === 'newest') return { createdAt: -1 };
  return { featured: -1, averageRating: -1, createdAt: -1 };
};

exports.getAllSkills = listSkills;
exports.getNearbySkills = getNearbySkills;
exports.getSuggestions = getSuggestions;

exports.createSkill = async (req, res, next) => {
  try {
    const {
      title, description, tags, hourlyRate, mode, coordinates, address,
      language, sessionTypes, featured,
    } = req.body;

    if (!title || !description || hourlyRate === undefined) {
      return res.status(400).json({ message: 'Title, description and hourlyRate are required' });
    }

    const skillData = {
      guru: req.user._id,
      title,
      description,
      tags: Array.isArray(tags) ? tags : parseList(tags),
      hourlyRate: Number(hourlyRate),
      mode: mode === 'Offline' ? 'Offline' : 'Online',
      media: req.files ? req.files.map((file) => file.path) : (Array.isArray(req.body.media) ? req.body.media : []),
      language: language || 'English',
      sessionTypes: Array.isArray(sessionTypes) ? sessionTypes : parseList(sessionTypes),
    };
    if (featured !== undefined && req.user.role === 'Admin') {
      skillData.featured = Boolean(featured);
    }

    if (skillData.mode === 'Offline' && coordinates) {
      const coords = Array.isArray(coordinates)
        ? coordinates.map(Number)
        : String(coordinates).split(',').map((coord) => Number(coord.trim()));
      if (coords.length === 2 && coords.every(Number.isFinite)) {
        skillData.location = { type: 'Point', coordinates: coords, address };
      }
    }

    const skill = await Skill.create(skillData);
    await skill.populate('guru', 'name avatar');
    return res.status(201).json({ skill });
  } catch (error) {
    return next(error);
  }
};

exports.getSkillById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Skill not found' });
    }
    const skill = await Skill.findById(req.params.id).populate('guru', 'name avatar bio location');
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    return res.status(200).json({ skill });
  } catch (error) {
    return next(error);
  }
};

exports.getMySkills = async (req, res, next) => {
  try {
    const items = await Skill.find({ guru: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ items });
  } catch (error) {
    return next(error);
  }
};

exports.updateSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    if (skill.guru.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'User not authorized' });
    }

    const allowed = ['title', 'description', 'tags', 'hourlyRate', 'mode', 'language', 'sessionTypes', 'status', 'featured', 'address'];
    const updateData = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    });

    if (updateData.tags !== undefined && typeof updateData.tags === 'string') {
      updateData.tags = parseList(updateData.tags);
    }
    if (updateData.sessionTypes !== undefined && typeof updateData.sessionTypes === 'string') {
      updateData.sessionTypes = parseList(updateData.sessionTypes);
    }
    if (updateData.hourlyRate !== undefined) updateData.hourlyRate = Number(updateData.hourlyRate);
    if (updateData.status && !['active', 'flagged'].includes(updateData.status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    if (req.user.role !== 'Admin') {
      delete updateData.featured;
      delete updateData.status;
    }

    if (req.files && req.files.length > 0) {
      updateData.media = req.files.map((file) => file.path);
    }

    const mode = updateData.mode || skill.mode;
    if (mode === 'Offline' && req.body.coordinates) {
      const coords = Array.isArray(req.body.coordinates)
        ? req.body.coordinates.map(Number)
        : String(req.body.coordinates).split(',').map((coord) => Number(coord.trim()));
      if (coords.length === 2 && coords.every(Number.isFinite)) {
        updateData.location = { type: 'Point', coordinates: coords, address: req.body.address };
      }
    } else if (mode === 'Online') {
      updateData.location = undefined;
    }

    const update = { $set: updateData };
    if (updateData.location === undefined) {
      update.$unset = { location: '' };
      delete updateData.location;
      update.$set = updateData;
    }

    const updatedSkill = await Skill.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).populate('guru', 'name avatar');
    return res.status(200).json({ skill: updatedSkill });
  } catch (error) {
    return next(error);
  }
};

exports.deleteSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    if (skill.guru.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'User not authorized' });
    }
    await skill.deleteOne();
    return res.status(200).json({ message: 'Skill removed' });
  } catch (error) {
    return next(error);
  }
};
