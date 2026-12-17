import React, { useEffect, useRef } from 'react';
import {
  Mic, MicOff, Phone, PhoneOff, Video, VideoOff, Volume2,
} from 'lucide-react';
import useCallStore from '@/store/callStore';
import { formatDuration } from '@/store/callStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const IconButton = ({ label, onClick, tone = 'default', children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={`flex h-14 w-14 items-center justify-center rounded-full transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
      tone === 'danger'
        ? 'bg-red-500 text-white hover:bg-red-600'
        : tone === 'accept'
          ? 'bg-emerald-500 text-white hover:bg-emerald-600'
          : 'bg-white/15 text-white hover:bg-white/25'
    }`}
  >
    {children}
  </button>
);

const CallOverlay = () => {
  const incomingCall = useCallStore((state) => state.incomingCall);
  const activeCall = useCallStore((state) => state.activeCall);
  const callStatus = useCallStore((state) => state.callStatus);
  const localStream = useCallStore((state) => state.localStream);
  const remoteStream = useCallStore((state) => state.remoteStream);
  const muted = useCallStore((state) => state.muted);
  const cameraOff = useCallStore((state) => state.cameraOff);
  const durationSeconds = useCallStore((state) => state.durationSeconds);
  const acceptCall = useCallStore((state) => state.acceptCall);
  const rejectCall = useCallStore((state) => state.rejectCall);
  const endCall = useCallStore((state) => state.endCall);
  const toggleMute = useCallStore((state) => state.toggleMute);
  const toggleCamera = useCallStore((state) => state.toggleCamera);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null;
    }
  }, [localStream, activeCall]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream || null;
    }
  }, [remoteStream, activeCall]);

  if (!incomingCall && !activeCall) return null;

  if (incomingCall && !activeCall) {
    const caller = incomingCall.caller || {};
    return (
      <div className="fixed inset-0 z-[120] flex flex-col items-center justify-between bg-gradient-to-b from-zinc-900 via-zinc-950 to-black px-6 py-16 text-white">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
            Incoming {incomingCall.type === 'video' ? 'video' : 'voice'} call
          </p>
          <div className="relative">
            <span className="absolute inset-0 -m-3 animate-ping rounded-full bg-primary/30" />
            <Avatar className="h-28 w-28 border-4 border-white/15">
              <AvatarImage src={caller.avatar} alt={caller.name} />
              <AvatarFallback className="text-3xl">{initials(caller.name)}</AvatarFallback>
            </Avatar>
          </div>
          <h2 className="font-display text-3xl font-semibold">{caller.name || 'Someone'}</h2>
          <p className="text-sm text-white/60">wants to talk with you</p>
        </div>
        <div className="flex w-full max-w-xs items-center justify-around">
          <div className="flex flex-col items-center gap-2">
            <IconButton label="Decline call" tone="danger" onClick={rejectCall}>
              <PhoneOff className="h-6 w-6" />
            </IconButton>
            <span className="text-xs text-white/70">Decline</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <IconButton label="Accept call" tone="accept" onClick={acceptCall}>
              <Phone className="h-6 w-6" />
            </IconButton>
            <span className="text-xs text-white/70">Accept</span>
          </div>
        </div>
      </div>
    );
  }

  const peerInfo = activeCall?.peer || {};
  const isVideo = activeCall?.type === 'video';
  const statusText = callStatus === 'ringing'
    ? 'Ringing...'
    : callStatus === 'connecting'
      ? 'Connecting...'
      : formatDuration(durationSeconds);

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-zinc-950 text-white">
      <div className="relative flex-1 overflow-hidden">
        {isVideo && remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black px-6 text-center">
            <div className="relative">
              {callStatus !== 'active' && (
                <span className="absolute inset-0 -m-3 animate-ping rounded-full bg-primary/30" />
              )}
              <Avatar className="h-32 w-32 border-4 border-white/15">
                <AvatarImage src={peerInfo.avatar} alt={peerInfo.name} />
                <AvatarFallback className="text-4xl">{initials(peerInfo.name)}</AvatarFallback>
              </Avatar>
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold">{peerInfo.name || 'Call'}</h2>
              <p className="text-sm text-white/60">{activeCall?.bookingLabel || ''}</p>
            </div>
          </div>
        )}

        {isVideo && remoteStream && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent p-4 pt-[calc(1rem+env(safe-area-inset-top))]">
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold">{peerInfo.name || 'Call'}</p>
              <p className="text-xs text-white/70">{statusText}</p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">10 pts/min</span>
          </div>
        )}

        {!isVideo && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4 pt-[calc(1rem+env(safe-area-inset-top))]">
            <div className="flex items-center gap-2 text-sm text-white/80">
              <Volume2 className="h-4 w-4" />
              <span>{statusText}</span>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">10 pts/min</span>
          </div>
        )}

        {isVideo && localStream && (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="absolute bottom-4 right-4 h-36 w-24 rounded-2xl border border-white/20 object-cover shadow-lg sm:h-44 sm:w-32"
          />
        )}
      </div>

      <div className="flex items-center justify-around bg-black/60 px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 backdrop-blur">
        <IconButton label={muted ? 'Unmute microphone' : 'Mute microphone'} onClick={toggleMute}>
          {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
        </IconButton>
        {isVideo && (
          <IconButton label={cameraOff ? 'Turn camera on' : 'Turn camera off'} onClick={toggleCamera}>
            {cameraOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
          </IconButton>
        )}
        <IconButton label="End call" tone="danger" onClick={endCall}>
          <PhoneOff className="h-6 w-6" />
        </IconButton>
      </div>
    </div>
  );
};

export default CallOverlay;
