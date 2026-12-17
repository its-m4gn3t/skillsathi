import { create } from 'zustand';
import toast from 'react-hot-toast';
import { getIceServers } from '@/services/calls';

let socketRef = null;
let peer = null;
let pendingCandidates = [];
let timer = null;
let timerStart = 0;
let boundSocket = null;

const formatDuration = (seconds) => {
  const total = Math.max(Math.floor(seconds || 0), 0);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

const startTimer = (set) => {
  if (timer) clearInterval(timer);
  timerStart = Date.now();
  timer = setInterval(() => {
    set({ durationSeconds: Math.floor((Date.now() - timerStart) / 1000) });
  }, 1000);
};

const stopTimer = () => {
  if (timer) clearInterval(timer);
  timer = null;
};

const useCallStore = create((set, get) => ({
  incomingCall: null,
  activeCall: null,
  callStatus: 'idle',
  localStream: null,
  remoteStream: null,
  muted: false,
  cameraOff: false,
  durationSeconds: 0,
  pointsCharged: 0,
  error: null,
  connected: false,

  bindSocket: (socket) => {
    if (!socket || boundSocket === socket) {
      socketRef = socket;
      return;
    }
    socketRef = socket;
    boundSocket = socket;

    socket.on('call:incoming', ({ call }) => {
      const state = get();
      if (state.activeCall || state.incomingCall) {
        socket.emit('call:reject', { callId: call?._id });
        return;
      }
      set({ incomingCall: call, callStatus: 'ringing', error: null });
    });

    socket.on('call:accepted', async ({ callId, roomId }) => {
      const state = get();
      if (!state.activeCall || state.activeCall.role !== 'caller') return;
      const actualCallId = callId || state.activeCall.callId;
      set({
        activeCall: { ...state.activeCall, callId: actualCallId, roomId: roomId || state.activeCall.roomId },
        callStatus: 'connecting',
      });
      try {
        if (!peer) createPeer(actualCallId, state.activeCall.type);
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socketRef.emit('call:offer', { callId: actualCallId, sdp: peer.localDescription });
      } catch {
        toast.error('Could not connect the call');
        get().reset();
      }
    });

    socket.on('call:offer', async ({ callId, sdp }) => {
      const state = get();
      if (!state.activeCall || !sdp) return;
      try {
        if (!peer) createPeer(callId || state.activeCall.callId, state.activeCall.type);
        await peer.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushCandidates();
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socketRef.emit('call:answer', { callId: callId || state.activeCall.callId, sdp: peer.localDescription });
        set({ callStatus: 'active' });
        startTimer(set);
      } catch {
        toast.error('Could not answer the call');
        get().reset();
      }
    });

    socket.on('call:answer', async ({ sdp }) => {
      if (!peer || !sdp) return;
      try {
        await peer.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushCandidates();
        set({ callStatus: 'active' });
        startTimer(set);
      } catch {
        toast.error('Could not establish the call');
        get().reset();
      }
    });

    socket.on('call:ice', async ({ candidate }) => {
      if (!candidate) return;
      if (peer && peer.remoteDescription && peer.remoteDescription.type) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Candidate may arrive too late; ignore safely.
        }
      } else {
        pendingCandidates.push(candidate);
      }
    });

    socket.on('call:rejected', () => {
      toast('Call declined');
      get().reset();
    });

    socket.on('call:ended', (payload = {}) => {
      const status = payload.status || 'ended';
      const seconds = payload.durationSeconds || 0;
      const points = payload.pointsCharged || 0;
      if (payload.reason === 'insufficient_balance') {
        toast.error('Call ended — insufficient points');
      } else if (payload.reason === 'peer_disconnected') {
        toast('Call ended — the other person disconnected');
      } else if (status === 'ended') {
        toast.success(`Call ended · ${formatDuration(seconds)} · ${points} pts`);
      } else if (status === 'missed') {
        toast('Missed call');
      } else if (status === 'rejected') {
        toast('Call declined');
      }
      get().reset();
    });
  },

  initiateCall: async ({ to, bookingId, type = 'video', peer: peerInfo, bookingLabel }) => {
    if (!socketRef?.connected) {
      toast.error('Not connected. Please refresh and try again.');
      return;
    }
    if (!to || !bookingId) {
      toast.error('Calls unlock after booking confirmation');
      return;
    }
    try {
      const localStream = await getLocalStream(type, get);
      set({
        activeCall: {
          callId: null,
          bookingId,
          roomId: null,
          type,
          peer: peerInfo,
          role: 'caller',
          bookingLabel: bookingLabel || 'Calling...',
        },
        localStream,
        callStatus: 'ringing',
        error: null,
        durationSeconds: 0,
        pointsCharged: 0,
        muted: false,
        cameraOff: false,
      });
    } catch {
      toast.error('Allow microphone or camera access to start a call');
      return;
    }

    socketRef.emit('call:start', { to, bookingId, type }, (ack) => {
      if (ack?.ok && ack.call) {
        set((state) => ({
          activeCall: state.activeCall
            ? { ...state.activeCall, callId: String(ack.call._id), roomId: ack.call.roomId }
            : state.activeCall,
        }));
      } else {
        toast.error(ack?.message || 'Could not start the call');
        get().reset();
      }
    });
  },

  acceptCall: async () => {
    const { incomingCall } = get();
    if (!incomingCall) return;
    if (!socketRef?.connected) {
      toast.error('Not connected');
      return;
    }
    try {
      const localStream = await getLocalStream(incomingCall.type, get);
      set({
        activeCall: {
          callId: String(incomingCall._id),
          bookingId: incomingCall.bookingId,
          roomId: incomingCall.roomId,
          type: incomingCall.type,
          peer: incomingCall.caller,
          role: 'callee',
          bookingLabel: incomingCall.type === 'video' ? 'Video call' : 'Voice call',
        },
        localStream,
        incomingCall: null,
        callStatus: 'connecting',
        error: null,
        durationSeconds: 0,
        pointsCharged: 0,
        muted: false,
        cameraOff: false,
      });
      createPeer(String(incomingCall._id), incomingCall.type);
    } catch {
      toast.error('Allow microphone or camera access to answer');
      get().rejectCall();
      return;
    }

    socketRef.emit('call:accept', { callId: incomingCall._id }, (ack) => {
      if (!ack?.ok) {
        toast.error(ack?.message || 'Could not answer the call');
        get().reset();
      }
    });
  },

  rejectCall: () => {
    const call = get().incomingCall || get().activeCall;
    if (call && socketRef?.connected) {
      const callId = call._id || call.callId;
      if (callId) socketRef.emit('call:reject', { callId });
    }
    get().reset();
  },

  endCall: () => {
    const { activeCall } = get();
    const callId = activeCall?.callId;
    if (callId && socketRef?.connected) {
      socketRef.emit('call:end', { callId }, () => {});
    }
    get().reset();
  },

  toggleMute: () => {
    const { localStream, muted } = get();
    localStream?.getAudioTracks().forEach((track) => { track.enabled = muted; });
    set({ muted: !muted });
  },

  toggleCamera: () => {
    const { localStream, cameraOff } = get();
    localStream?.getVideoTracks().forEach((track) => { track.enabled = cameraOff; });
    set({ cameraOff: !cameraOff });
  },

  reset: () => {
    stopTimer();
    const { localStream } = get();
    localStream?.getTracks().forEach((track) => track.stop());
    if (peer) {
      try { peer.close(); } catch { /* noop */ }
    }
    peer = null;
    pendingCandidates = [];
    set({
      incomingCall: null,
      activeCall: null,
      callStatus: 'idle',
      localStream: null,
      remoteStream: null,
      muted: false,
      cameraOff: false,
      durationSeconds: 0,
      pointsCharged: 0,
      error: null,
    });
  },
}));

const getLocalStream = async (type, get) => {
  const existing = get().localStream;
  if (existing) return existing;
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Media devices are not supported');
  }
  return navigator.mediaDevices.getUserMedia({
    audio: true,
    video: type === 'video',
  });
};

const createPeer = (callId, type) => {
  if (peer) {
    try { peer.close(); } catch { /* noop */ }
  }
  pendingCandidates = [];
  const state = useCallStore.getState();
  const stream = state.localStream;
  peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });

  stream?.getTracks().forEach((track) => peer.addTrack(track, stream));

  peer.onicecandidate = (event) => {
    if (event.candidate && socketRef?.connected) {
      socketRef.emit('call:ice', { callId, candidate: event.candidate });
    }
  };
  peer.ontrack = (event) => {
    const [remote] = event.streams || [];
    if (remote) {
      useCallStore.setState({ remoteStream: remote });
    } else if (event.track) {
      const current = useCallStore.getState().remoteStream;
      const nextStream = current || new MediaStream();
      nextStream.addTrack(event.track);
      useCallStore.setState({ remoteStream: nextStream });
    }
  };

  getIceServers()
    .then((data) => {
      if (data?.iceServers && peer) {
        try { peer.setConfiguration({ iceServers: data.iceServers }); } catch { /* noop */ }
      }
    })
    .catch(() => {});

  if (type === 'voice') {
    useCallStore.setState({ remoteStream: null });
  }
};

const flushCandidates = async () => {
  if (!peer || !pendingCandidates.length) return;
  const queued = [...pendingCandidates];
  pendingCandidates = [];
  for (const candidate of queued) {
    try {
      await peer.addIceCandidate(new RTCIceCandidate(candidate));
    } catch {
      // Ignore stale candidates.
    }
  }
};

export { formatDuration };
export default useCallStore;
