const Booking = require('../models/Booking');

const CHAT_STATUSES = ['Pending', 'Confirmed', 'Completed'];
const CALLABLE_STATUSES = ['Confirmed', 'Completed'];

const findSharedBooking = async (userA, userB, { callable = false } = {}) => {
  const statuses = callable ? CALLABLE_STATUSES : CHAT_STATUSES;
  return Booking.findOne({
    status: { $in: statuses },
    $or: [
      { shishya: userA, guru: userB },
      { shishya: userB, guru: userA },
    ],
  }).sort({ createdAt: -1 });
};

const hasSharedBooking = async (userA, userB, options) => Boolean(
  await findSharedBooking(userA, userB, options)
);

module.exports = {
  CHAT_STATUSES,
  CALLABLE_STATUSES,
  findSharedBooking,
  hasSharedBooking,
};
