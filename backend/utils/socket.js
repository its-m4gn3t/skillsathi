const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const User = require('../models/User');
const Booking = require('../models/Booking');
const CallSession = require('../models/CallSession');
const { getPlatformSettings } = require('./settings');
const { getOrCreateWallet, debitWallet, creditWallet } = require('./wallet');

let io = null;
const onlineUsers = new Map();
const activeCalls = new Map();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const respond = (ack, payload) => {
  if (typeof ack === 'function') ack(payload);
};

const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
};

const formatDuration = (seconds) => {
  const total = Math.max(Math.round(seconds || 0), 0);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

const clearCallTimer = (callId) => {
  const tracked = activeCalls.get(String(callId));
  if (tracked?.interval) clearInterval(tracked.interval);
  activeCalls.delete(String(callId));
};

const finalizeCall = async (call, endedBy, { finalStatus = 'ended', reason } = {}) => {
  const callId = String(call._id);
  const tracked = activeCalls.get(callId);
  clearCallTimer(callId);

  const fresh = await CallSession.findById(call._id);
  if (!fresh) return null;
  if (!['ringing', 'active'].includes(fresh.status)) return fresh;

  const now = new Date();
  const pointsPerMinute = Number(fresh.pointsPerMinute) || 0;
  const billedMinutes = tracked?.billedMinutes ?? (Number(fresh.billedMinutes) || 0);
  const durationSeconds = fresh.answeredAt
    ? Math.max(Math.round((now.getTime() - new Date(fresh.answeredAt).getTime()) / 1000), 0)
    : 0;
  const pointsCharged = billedMinutes * pointsPerMinute;

  fresh.status = finalStatus;
  fresh.endedAt = now;
  fresh.endedBy = endedBy;
  fresh.durationSeconds = durationSeconds;
  fresh.billedMinutes = billedMinutes;
  fresh.pointsCharged = pointsCharged;
  await fresh.save();

  if (finalStatus === 'ended' && pointsCharged > 0) {
    try {
      const settings = await getPlatformSettings();
      const share = Number(settings.callPlatformShare) || 0;
      const earning = Math.floor(pointsCharged * (1 - share));
      if (earning > 0) {
        await creditWallet({
          userId: fresh.callee,
          points: earning,
          type: 'call_earning',
          description: `Call earnings · ${formatDuration(durationSeconds)}`,
          refType: 'CallSession',
          refId: fresh._id,
          idempotencyKey: `call_earning:${callId}`,
        });
      }
    } catch (error) {
      console.error('Call earning credit failed:', error.message);
    }
  }

  if (finalStatus === 'ended' || finalStatus === 'rejected') {
    try {
      const label = fresh.type === 'video' ? 'Video' : 'Voice';
      await Message.create({
        sender: fresh.caller,
        receiver: fresh.callee,
        content: `${label} call · ${formatDuration(durationSeconds)} · ${pointsCharged} pts`,
        messageType: 'call',
        meta: {
          callId: fresh._id,
          durationSeconds,
          pointsCharged,
          status: finalStatus,
          callType: fresh.type,
        },
      });
    } catch (error) {
      console.error('Call message create failed:', error.message);
    }
  }

  const payload = {
    callId,
    durationSeconds,
    pointsCharged,
    status: finalStatus,
    ...(reason ? { reason } : {}),
  };
  io.to(`user:${fresh.caller}`).emit('call:ended', payload);
  io.to(`user:${fresh.callee}`).emit('call:ended', payload);
  return fresh;
};

const billNextMinute = async (callId) => {
  const tracked = activeCalls.get(callId);
  if (!tracked) return;
  const call = await CallSession.findById(callId);
  if (!call || call.status !== 'active') {
    clearCallTimer(callId);
    return;
  }

  const nextMinute = tracked.billedMinutes + 1;
  try {
    await debitWallet({
      userId: call.caller,
      points: tracked.pointsPerMinute,
      type: 'call_charge',
      description: `Call minute ${nextMinute}`,
      refType: 'CallSession',
      refId: call._id,
      idempotencyKey: `call_minute:${callId}:${nextMinute}`,
    });
    tracked.billedMinutes = nextMinute;
    call.billedMinutes = nextMinute;
    call.pointsCharged = nextMinute * tracked.pointsPerMinute;
    await call.save();
  } catch (error) {
    await finalizeCall(call, call.caller, {
      finalStatus: 'ended',
      reason: error.code === 'INSUFFICIENT_POINTS' ? 'insufficient_balance' : 'billing_error',
    });
  }
};

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const header = socket.handshake.headers?.authorization || '';
      const token = socket.handshake.auth?.token
        || (header.startsWith('Bearer ') ? header.slice(7).trim() : null);
      if (!token) return next(new Error('Unauthorized'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name avatar role status online');
      if (!user || user.status === 'suspended') return next(new Error('Unauthorized'));
      socket.userId = String(user._id);
      socket.user = user;
      return next();
    } catch (error) {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);
    socket.join(`user:${userId}`);
    io.emit('online_users', Array.from(onlineUsers.keys()));
    User.findByIdAndUpdate(userId, { online: true }).catch(() => {});

    socket.on('send_message', async (payload, ack) => {
      try {
        const receiver = String(payload?.receiver || '');
        const content = String(payload?.content || '').trim();
        if (!receiver) return respond(ack, { ok: false, message: 'Receiver is required' });
        if (!content) return respond(ack, { ok: false, message: 'Message cannot be empty' });
        if (content.length > 2000) return respond(ack, { ok: false, message: 'Message is too long' });

        const shared = await Booking.findOne({
          status: { $in: ['Pending', 'Confirmed', 'Completed'] },
          $or: [
            { shishya: userId, guru: receiver },
            { shishya: receiver, guru: userId },
          ],
        });
        if (!shared) return respond(ack, { ok: false, message: 'Chat unlocks after you share a booking' });

        const message = await Message.create({ sender: userId, receiver, content });
        emitToUser(receiver, 'new_message', message);
        emitToUser(userId, 'new_message', message);
        return respond(ack, { ok: true, message });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Failed to send message' });
      }
    });

    socket.on('typing', (payload) => {
      const receiver = String(payload?.receiver || '');
      if (!receiver) return;
      emitToUser(receiver, 'user_typing', { userId, isTyping: Boolean(payload?.isTyping) });
    });

    socket.on('mark_read', async (payload, ack) => {
      try {
        const otherId = String(payload?.userId || '');
        if (!otherId) return respond(ack, { ok: false, message: 'userId is required' });
        await Message.updateMany(
          { sender: otherId, receiver: userId, read: false },
          { $set: { read: true } }
        );
        emitToUser(otherId, 'messages_read', { by: userId });
        return respond(ack, { ok: true });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Failed to mark read' });
      }
    });

    socket.on('call:start', async (payload, ack) => {
      try {
        const { bookingId, type, to } = payload || {};
        const callType = type === 'voice' ? 'voice' : 'video';
        if (!bookingId || !to) return respond(ack, { ok: false, message: 'bookingId and to are required' });

        const booking = await Booking.findById(bookingId).catch(() => null);
        if (!booking) return respond(ack, { ok: false, message: 'Booking not found' });
        if (!['Confirmed', 'Completed'].includes(booking.status)) {
          return respond(ack, { ok: false, message: 'Calls unlock after booking confirmation' });
        }
        if (String(booking.shishya) !== userId || String(booking.guru) !== String(to)) {
          return respond(ack, { ok: false, message: 'Only the shishya can call the guru for this booking' });
        }

        const settings = await getPlatformSettings();
        const pointsPerMinute = Number(settings.callPointsPerMinute) || 10;
        const wallet = await getOrCreateWallet(userId);
        if (Number(wallet.balancePoints) < pointsPerMinute) {
          return respond(ack, {
            ok: false,
            code: 'INSUFFICIENT_POINTS',
            message: 'Add points to start a call',
          });
        }

        const callDoc = new CallSession({
          booking: booking._id,
          caller: userId,
          callee: String(to),
          type: callType,
          roomId: `pending_${Date.now()}`,
          status: 'ringing',
          pointsPerMinute,
        });

        const calleeSockets = onlineUsers.get(String(to));
        if (!calleeSockets || calleeSockets.size === 0) {
          callDoc.status = 'missed';
          callDoc.endedAt = new Date();
          callDoc.endedBy = userId;
          await callDoc.save();
          return respond(ack, { ok: false, code: 'CALLEE_OFFLINE', message: 'User is offline right now' });
        }

        callDoc.roomId = `call_${callDoc._id}`;
        await callDoc.save();
        socket.join(callDoc.roomId);

        emitToUser(String(to), 'call:incoming', {
          call: {
            _id: callDoc._id,
            bookingId: booking._id,
            roomId: callDoc.roomId,
            type: callType,
            caller: {
              _id: socket.user._id,
              name: socket.user.name,
              avatar: socket.user.avatar,
            },
          },
        });

        return respond(ack, { ok: true, call: callDoc });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Failed to start call' });
      }
    });

    socket.on('call:accept', async (payload, ack) => {
      try {
        const call = await CallSession.findById(payload?.callId).catch(() => null);
        if (!call) return respond(ack, { ok: false, message: 'Call not found' });
        if (String(call.callee) !== userId) return respond(ack, { ok: false, message: 'Not allowed' });
        if (call.status !== 'ringing') return respond(ack, { ok: false, message: 'Call is no longer ringing' });

        let billedMinutes = 1;
        try {
          await debitWallet({
            userId: call.caller,
            points: call.pointsPerMinute,
            type: 'call_charge',
            description: 'Call started',
            refType: 'CallSession',
            refId: call._id,
            idempotencyKey: `call_minute:${call._id}:1`,
          });
        } catch (error) {
          const finished = await finalizeCall(call, userId, {
            finalStatus: 'ended',
            reason: 'insufficient_balance',
          });
          return respond(ack, {
            ok: false,
            code: 'INSUFFICIENT_POINTS',
            message: 'Caller has insufficient points',
            call: finished,
          });
        }

        socket.join(call.roomId);
        call.status = 'active';
        call.answeredAt = new Date();
        call.billedMinutes = billedMinutes;
        call.pointsCharged = billedMinutes * call.pointsPerMinute;
        await call.save();

        const tracked = {
          billedMinutes,
          pointsPerMinute: call.pointsPerMinute,
          interval: null,
        };
        tracked.interval = setInterval(() => {
          billNextMinute(String(call._id)).catch((error) => {
            console.error('Call billing tick failed:', error.message);
          });
        }, 60 * 1000);
        activeCalls.set(String(call._id), tracked);

        emitToUser(String(call.caller), 'call:accepted', {
          callId: call._id,
          roomId: call.roomId,
        });

        return respond(ack, { ok: true, call });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Failed to accept call' });
      }
    });

    const relaySignal = (event, field) => async (payload, ack) => {
      try {
        const call = await CallSession.findById(payload?.callId).catch(() => null);
        if (!call) return respond(ack, { ok: false, message: 'Call not found' });
        if (![String(call.caller), String(call.callee)].includes(userId)) {
          return respond(ack, { ok: false, message: 'Not allowed' });
        }
        const otherId = String(call.caller) === userId ? String(call.callee) : String(call.caller);
        emitToUser(otherId, event, { callId: String(call._id), [field]: payload[field], from: userId });
        return respond(ack, { ok: true });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Relay failed' });
      }
    };

    socket.on('call:offer', relaySignal('call:offer', 'sdp'));
    socket.on('call:answer', relaySignal('call:answer', 'sdp'));
    socket.on('call:ice', relaySignal('call:ice', 'candidate'));

    socket.on('call:reject', async (payload, ack) => {
      try {
        const call = await CallSession.findById(payload?.callId).catch(() => null);
        if (!call) return respond(ack, { ok: false, message: 'Call not found' });
        if (String(call.callee) !== userId) return respond(ack, { ok: false, message: 'Not allowed' });
        if (call.status !== 'ringing') return respond(ack, { ok: false, message: 'Call already handled' });

        clearCallTimer(call._id);
        call.status = 'rejected';
        call.endedAt = new Date();
        call.endedBy = userId;
        await call.save();
        emitToUser(String(call.caller), 'call:rejected', { callId: String(call._id) });
        return respond(ack, { ok: true, call });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Failed to reject call' });
      }
    });

    socket.on('call:end', async (payload, ack) => {
      try {
        const call = await CallSession.findById(payload?.callId).catch(() => null);
        if (!call) return respond(ack, { ok: false, message: 'Call not found' });
        if (![String(call.caller), String(call.callee)].includes(userId)) {
          return respond(ack, { ok: false, message: 'Not allowed' });
        }
        if (!['ringing', 'active'].includes(call.status)) {
          return respond(ack, { ok: true, call });
        }
        const finished = await finalizeCall(call, userId, { finalStatus: 'ended' });
        return respond(ack, { ok: true, call: finished });
      } catch (error) {
        return respond(ack, { ok: false, message: error.message || 'Failed to end call' });
      }
    });

    socket.on('disconnect', async () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size > 0) return;
        onlineUsers.delete(userId);
        io.emit('online_users', Array.from(onlineUsers.keys()));
        User.findByIdAndUpdate(userId, { online: false, lastSeenAt: new Date() }).catch(() => {});
      }

      try {
        const calls = await CallSession.find({
          status: { $in: ['ringing', 'active'] },
          $or: [{ caller: userId }, { callee: userId }],
        });
        for (const call of calls) {
          if (call.status === 'ringing') {
            clearCallTimer(call._id);
            call.status = 'missed';
            call.endedAt = new Date();
            call.endedBy = userId;
            await call.save();
            const payload = {
              callId: String(call._id),
              durationSeconds: 0,
              pointsCharged: 0,
              status: 'missed',
              reason: 'peer_disconnected',
            };
            emitToUser(String(call.caller), 'call:ended', payload);
            emitToUser(String(call.callee), 'call:ended', payload);
          } else {
            await finalizeCall(call, userId, {
              finalStatus: 'ended',
              reason: 'peer_disconnected',
            });
          }
        }
      } catch (error) {
        console.error('Disconnect call cleanup failed:', error.message);
      }
    });
  });

  return io;
};

initializeSocket.getIO = () => io;
initializeSocket.emitToUser = emitToUser;

module.exports = initializeSocket;
