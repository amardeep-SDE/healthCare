// src/hooks/useWebRTC.js
import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

/**
 * Manage WebRTC peer connection, local camera/mic streams, screen sharing,
 * and Socket.io signaling for the Tele-Consultation Room.
 */
export const useWebRTC = ({ socket, room, callerName }) => {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const pendingOfferRef = useRef(null);

  const [callStatus, setCallStatus] = useState("idle"); // "idle" | "calling" | "incoming" | "connected"
  const [incomingCaller, setIncomingCaller] = useState("");
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [hasRemoteStream, setHasRemoteStream] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const attachStream = (videoEl, stream) => {
    if (videoEl && videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
  };

  const stopStream = (streamRef) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const closePeer = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }
    pendingCandidatesRef.current = [];
    pendingOfferRef.current = null;
    setHasRemoteStream(false);
    setCallStatus("idle");
    setIncomingCaller("");
  }, []);

  const ensureLocalMedia = useCallback(async () => {
    if (localStreamRef.current) {
      attachStream(localVideoRef.current, localStreamRef.current);
      return localStreamRef.current;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      return null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setHasLocalVideo(stream.getVideoTracks().length > 0);
      setIsVideoOn(true);
      setIsMicOn(true);
      attachStream(localVideoRef.current, stream);
      return stream;
    } catch {
      // Retry audio-only if camera is unavailable or busy in another tab
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        localStreamRef.current = audioOnly;
        setHasLocalVideo(false);
        setIsVideoOn(false);
        setIsMicOn(true);
        return audioOnly;
      } catch {
        setHasLocalVideo(false);
        return null;
      }
    }
  }, []);

  const createPeerConnection = useCallback(
    async (stream) => {
      closePeer();
      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerRef.current = pc;

      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (remoteStream) {
          setHasRemoteStream(true);
          attachStream(remoteVideoRef.current, remoteStream);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("ice_candidate", { room, candidate: event.candidate });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setCallStatus("connected");
        } else if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
          setHasRemoteStream(false);
        }
      };

      return pc;
    },
    [closePeer, room, socket]
  );

  const flushPendingCandidates = useCallback(async (pc) => {
    const queued = [...pendingCandidatesRef.current];
    pendingCandidatesRef.current = [];
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }, []);

  // Initiate outgoing WebRTC call
  const startVideoCall = useCallback(async () => {
    const stream = await ensureLocalMedia();
    if (!stream) {
      toast("Camera/Mic permission blocked — running in preview mode.", { icon: "🎥" });
    }

    const pc = await createPeerConnection(stream);
    setCallStatus("calling");
    const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
    await pc.setLocalDescription(offer);
    socket.emit("call_user", { room, offer, callerName });
    toast.success("Calling participant over encrypted WebRTC...");
  }, [callerName, createPeerConnection, ensureLocalMedia, room, socket]);

  // Accept incoming WebRTC call
  const acceptIncomingCall = useCallback(async () => {
    const offer = pendingOfferRef.current;
    if (!offer) return;

    const stream = await ensureLocalMedia();
    const pc = await createPeerConnection(stream);
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    await flushPendingCandidates(pc);

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit("answer_call", { room, answer });
    pendingOfferRef.current = null;
    setCallStatus("connected");
    toast.success("Connected live WebRTC video & audio!");
  }, [createPeerConnection, ensureLocalMedia, flushPendingCandidates, room, socket]);

  const declineIncomingCall = useCallback(() => {
    pendingOfferRef.current = null;
    setCallStatus("idle");
    setIncomingCaller("");
    socket.emit("end_call", { room });
  }, [room, socket]);

  const toggleMic = useCallback(() => {
    setIsMicOn((prev) => {
      const next = !prev;
      localStreamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = next;
      });
      return next;
    });
  }, []);

  const toggleVideo = useCallback(async () => {
    if (!localStreamRef.current && !isVideoOn) {
      await ensureLocalMedia();
      return;
    }

    setIsVideoOn((prev) => {
      const next = !prev;
      localStreamRef.current?.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
      return next;
    });
  }, [ensureLocalMedia, isVideoOn]);

  const stopScreenShare = useCallback(async () => {
    stopStream(screenStreamRef);
    setIsScreenSharing(false);

    const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
    const sender = peerRef.current?.getSenders().find((s) => s.track?.kind === "video");
    if (sender && cameraTrack) {
      await sender.replaceTrack(cameraTrack);
    }
    if (localStreamRef.current) {
      attachStream(localVideoRef.current, localStreamRef.current);
    }
  }, []);

  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      await stopScreenShare();
      toast("Screen sharing stopped", { icon: "🖥️" });
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error("Screen sharing is not supported in this browser.");
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = screenStream;
      const screenTrack = screenStream.getVideoTracks()[0];

      const sender = peerRef.current?.getSenders().find((s) => s.track?.kind === "video");
      if (sender && screenTrack) {
        await sender.replaceTrack(screenTrack);
      }

      attachStream(localVideoRef.current, screenStream);
      setIsScreenSharing(true);
      toast.success("Sharing screen with participant!", { icon: "🖥️" });

      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch {
      toast("Screen sharing cancelled.", { icon: "ℹ️" });
    }
  }, [isScreenSharing, stopScreenShare]);

  const endCallSession = useCallback(() => {
    socket.emit("end_call", { room });
    stopStream(screenStreamRef);
    stopStream(localStreamRef);
    setIsScreenSharing(false);
    setHasLocalVideo(false);
    closePeer();
  }, [closePeer, room, socket]);

  // Register Socket.io WebRTC signaling listeners
  useEffect(() => {
    const onIncomingCall = ({ offer, callerName: remoteName }) => {
      pendingOfferRef.current = offer;
      setIncomingCaller(remoteName || "Participant");
      setCallStatus("incoming");
    };

    const onCallAccepted = async ({ answer }) => {
      const pc = peerRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      await flushPendingCandidates(pc);
      setCallStatus("connected");
      toast.success("Participant joined the video call!");
    };

    const onIceCandidate = async ({ candidate }) => {
      if (!candidate) return;
      const pc = peerRef.current;
      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale candidate
        }
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const onCallEnded = () => {
      closePeer();
      toast("Participant ended the video call.", { icon: "📞" });
    };

    socket.on("incoming_call", onIncomingCall);
    socket.on("call_accepted", onCallAccepted);
    socket.on("ice_candidate", onIceCandidate);
    socket.on("call_ended", onCallEnded);

    return () => {
      socket.off("incoming_call", onIncomingCall);
      socket.off("call_accepted", onCallAccepted);
      socket.off("ice_candidate", onIceCandidate);
      socket.off("call_ended", onCallEnded);
      stopStream(screenStreamRef);
      stopStream(localStreamRef);
      closePeer();
    };
  }, [closePeer, flushPendingCandidates, socket]);

  return {
    localVideoRef,
    remoteVideoRef,
    callStatus,
    incomingCaller,
    hasLocalVideo,
    hasRemoteStream,
    isMicOn,
    isVideoOn,
    isScreenSharing,
    ensureLocalMedia,
    startVideoCall,
    acceptIncomingCall,
    declineIncomingCall,
    toggleMic,
    toggleVideo,
    toggleScreenShare,
    endCallSession,
  };
};
