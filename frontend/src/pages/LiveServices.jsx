import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { KeepAwake } from "@capacitor-community/keep-awake";
import {
  Expand,
  Hand,
  MessageCircle,
  Mic,
  MicOff,
  MonitorUp,
  Radio,
  Send,
  LogOut,
} from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import PageHeading from "../components/PageHeading.jsx";
import Modal from "../components/Modal.jsx";
import SelectField from "../components/SelectField.jsx";
import useAuth from "../context/useAuth.js";
import {
  createLiveService,
  endLiveService,
  getLiveServiceAccess,
  getLiveServiceInteractions,
  getLiveServices,
  getLiveServiceAudits,
  getGameMembers,
  leaveLiveService,
  allowLiveServiceScreenShare,
  updateLiveServiceBreak,
  updateLiveServiceSchedule,
  disableLiveService,
  enableLiveService,
  deleteLiveService,
  openLiveService,
  sendLiveServiceComment,
  setLiveServiceHand,
} from "../lib/authApi.js";

const liveKitScript = "https://cdn.jsdelivr.net/npm/livekit-client@2.17.1/dist/livekit-client.umd.js";
const creators = new Set([
  "secretary",
  "vice-secretary",
  "church-admin",
  "superadmin",
]);

function loadLiveKit() {
  if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${liveKitScript}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.LivekitClient), { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = liveKitScript;
    script.async = true;
    script.onload = () => resolve(window.LivekitClient);
    script.onerror = () => reject(new Error("LiveKit could not be loaded."));
    document.head.appendChild(script);
  });
}

export default function LiveServices() {
  const { user } = useAuth();
  const roomRef = useRef(null);
  const audioContainerRef = useRef(null);
  const materialContainerRef = useRef(null);
  const stageRef = useRef(null);
  const selectedIdRef = useRef("");
  const wakeLockRef = useRef(null);
  const breakPromptRef = useRef("");
  const [sessions, setSessions] = useState([]);
  const [audits, setAudits] = useState([]);
  const [configured, setConfigured] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [facilitatorId, setFacilitatorId] = useState("");
  const [schedulePickerSession, setSchedulePickerSession] = useState(null);
  const [schedulePickerValue, setSchedulePickerValue] = useState("");
  const [members, setMembers] = useState([]);
  const [systemMessages, setSystemMessages] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [interactions, setInteractions] = useState({ comments: [], hands: [] });
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [canShareMaterial, setCanShareMaterial] = useState(false);
  const [shareParticipantId, setShareParticipantId] = useState("");
  const [handRaised, setHandRaised] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [earlyStartSession, setEarlyStartSession] = useState(null);
  const [breakResumeSession, setBreakResumeSession] = useState(null);
  const [breakEnd, setBreakEnd] = useState("");
  const [wakeLockStatus, setWakeLockStatus] = useState("idle");

  const loadSessions = useCallback(async () => {
    try {
      const response = await getLiveServices();
      const nextSessions = Array.isArray(response?.sessions)
        ? response.sessions
        : [];
      setSessions(nextSessions);
      const elapsedBreak = nextSessions.find(
        (session) =>
          session.status === "break" &&
          String(session.facilitatorId) === String(user?.id) &&
          session.breakEndsAt &&
          new Date(session.breakEndsAt).getTime() <= Date.now(),
      );
      if (
        elapsedBreak &&
        breakPromptRef.current !== elapsedBreak.id
      ) {
        breakPromptRef.current = elapsedBreak.id;
        setBreakResumeSession(elapsedBreak);
      }
      const activeId = selectedIdRef.current;
      if (activeId && !nextSessions.some((session) => session.id === activeId)) {
        setSystemMessages((current) => [
          ...current,
          "This live service has ended.",
        ]);
        await roomRef.current?.disconnect();
        roomRef.current = null;
        setConnected(false);
        setSelectedId("");
        selectedIdRef.current = "";
      }
      setConfigured(Boolean(response?.liveKitConfigured));
    } catch (loadError) {
      setError(loadError.message || "Live services could not be loaded.");
    }
  }, [user?.id]);

  useEffect(() => {
    void loadSessions();
    const timer = window.setInterval(() => void loadSessions(), 5000);
    return () => window.clearInterval(timer);
  }, [loadSessions]);

  useEffect(() => {
    if (!creators.has(user?.role)) return;
    getLiveServiceAudits()
      .then((items) => setAudits(Array.isArray(items) ? items : []))
      .catch(() => {});
  }, [user?.role]);

  useEffect(() => {
    if (!creators.has(user?.role)) return;
    getGameMembers()
      .then((items) => setMembers(Array.isArray(items) ? items : []))
      .catch(() => {});
  }, [user?.role]);

  useEffect(() => {
    if (!selectedId) return undefined;
    let active = true;
    const load = async () => {
      try {
        const result = await getLiveServiceInteractions(selectedId);
        if (active) setInteractions(result);
      } catch {
        // Interaction polling will retry.
      }
    };
    void load();
    const timer = window.setInterval(load, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedId]);

  useEffect(
    () => () => {
      void roomRef.current?.disconnect();
      if (wakeLockRef.current?.native) {
        void KeepAwake.allowSleep();
      } else {
        void wakeLockRef.current?.release();
      }
    },
    [],
  );

  useEffect(() => {
    if (!connected) return undefined;
    let active = true;
    const requestWakeLock = async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          await KeepAwake.keepAwake();
          wakeLockRef.current = { native: true };
          return;
        }
        if ("wakeLock" in navigator) {
          const wakeLock = await navigator.wakeLock.request("screen");
          if (!active) {
            await wakeLock.release();
            return;
          }
          wakeLockRef.current = wakeLock;
          setWakeLockStatus("active");
          wakeLock.addEventListener("release", () => {
            if (wakeLockRef.current === wakeLock) {
              wakeLockRef.current = null;
              setWakeLockStatus("released");
            }
          });
          return;
        }
        setWakeLockStatus("unsupported");
      } catch {
        setWakeLockStatus("failed");
      }
    };
    void requestWakeLock();
    const onVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        (!wakeLockRef.current || !wakeLockRef.current.native)
      ) {
        void requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (wakeLockRef.current?.native) {
        void KeepAwake.allowSleep();
      } else {
        void wakeLockRef.current?.release();
      }
      wakeLockRef.current = null;
      setWakeLockStatus("inactive");
    };
  }, [connected]);

  const createSession = async (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError("");
    try {
      const details = {
        title: title.trim(),
        description: description.trim(),
        scheduledFor,
        facilitatorId: facilitatorId || undefined,
      };
      const session = await createLiveService(details);
      setSessions((current) => [session, ...current]);
      setSelectedId(session.id);
      selectedIdRef.current = session.id;
      setTitle("");
      setDescription("");
      setScheduledFor("");
      setFacilitatorId("");
    } catch (createError) {
      setError(createError.message || "The live service could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const formatScheduledFor = (value) =>
    value
      ? new Intl.DateTimeFormat(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Africa/Blantyre",
        }).format(new Date(value))
      : "Date not set";

  const launchSession = async (session) => {
    setBusy(true);
    setError("");
    try {
      await openLiveService(session.id);
      await loadSessions();
      setSelectedId(session.id);
      selectedIdRef.current = session.id;
    } catch (openError) {
      if (openError?.code === "EARLY_START_CONFIRMATION") {
        setEarlyStartSession(session);
        return;
      }
      setError(openError.message || "The live service could not be opened.");
    } finally {
      setBusy(false);
    }
  };

  const confirmEarlyStart = async () => {
    if (!earlyStartSession) return;
    setBusy(true);
    setError("");
    try {
      await openLiveService(earlyStartSession.id, true);
      setEarlyStartSession(null);
      await loadSessions();
    } catch (openError) {
      setError(
        openError?.message ||
          "The live service could not be opened. Verify the LiveKit credentials and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const resumeAfterBreak = async () => {
    if (!breakResumeSession) return;
    setBusy(true);
    setError("");
    try {
      await updateLiveServiceBreak(breakResumeSession.id, {
        onBreak: false,
        breakEndsAt: null,
      });
      breakPromptRef.current = "";
      setBreakResumeSession(null);
      await loadSessions();
    } catch (resumeError) {
      setError(resumeError.message || "The service could not be resumed.");
    } finally {
      setBusy(false);
    }
  };

  const keepBreakPaused = () => {
    if (breakResumeSession) {
      breakPromptRef.current = breakResumeSession.id;
    }
    setBreakResumeSession(null);
  };

  const openSchedulePicker = (session) => {
    setSchedulePickerSession(session);
    setSchedulePickerValue(
      session.scheduledFor
        ? String(session.scheduledFor).slice(0, 16)
        : "",
    );
  };

  const saveSchedulePicker = async () => {
    if (!schedulePickerSession || !schedulePickerValue) return;
    setBusy(true);
    setError("");
    try {
      await updateLiveServiceSchedule(schedulePickerSession.id, {
        scheduledFor: schedulePickerValue,
        description: schedulePickerSession.description || "",
      });
      setSchedulePickerSession(null);
      await loadSessions();
    } catch (scheduleError) {
      setError(scheduleError.message || "The service time could not be changed.");
    } finally {
      setBusy(false);
    }
  };

  const joinSession = async (session) => {
    if (connected || roomRef.current) {
      setError("Leave the current live service before joining another.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const LiveKit = await loadLiveKit();
      const access = await getLiveServiceAccess(session.id);
      setCanShareMaterial(Boolean(access.canShareScreen));
      const room = new LiveKit.Room({
        adaptiveStream: true,
        dynacast: true,
      });
      room.on(LiveKit.RoomEvent.ParticipantConnected, (participant) => {
        setSystemMessages((current) => [
          ...current,
          `${participant.name || "A member"} joined`,
        ]);
      });
      room.on(LiveKit.RoomEvent.ParticipantDisconnected, (participant) => {
        setSystemMessages((current) => [
          ...current,
          `${participant.name || "A member"} left`,
        ]);
      });
      room.on(LiveKit.RoomEvent.Disconnected, () => {
        setConnected(false);
        setMicEnabled(false);
      });
      room.on(LiveKit.RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === "audio" && audioContainerRef.current) {
          const element = track.attach();
          element.autoplay = true;
          element.playsInline = true;
          audioContainerRef.current.append(element);
          void element.play().catch(() => {
            setError("Tap once on the page to allow live audio playback.");
          });
        }
        if (track.kind === "video" && materialContainerRef.current) {
          materialContainerRef.current.replaceChildren(track.attach());
        }
      });
      room.on(LiveKit.RoomEvent.TrackUnsubscribed, (track) => track.detach());
      room.on(LiveKit.RoomEvent.LocalTrackPublished, (publication) => {
        if (
          publication.kind === "video" &&
          publication.track &&
          materialContainerRef.current
        ) {
          materialContainerRef.current.replaceChildren(publication.track.attach());
        }
      });
      room.on(LiveKit.RoomEvent.PermissionChanged, (permission) => {
        const allowed =
          Array.isArray(permission?.canPublishSources) &&
          permission.canPublishSources.some(
            (source) =>
              source === "screen_share" ||
              source === 3 ||
              String(source).toLowerCase().includes("screen"),
          );
        setCanShareMaterial(allowed);
        if (allowed) {
          setSystemMessages((current) => [
            ...current,
            "Material sharing permission was granted.",
          ]);
        }
      });
      room.on(LiveKit.RoomEvent.LocalTrackUnpublished, (publication) => {
        if (
          publication.kind === "video" &&
          materialContainerRef.current
        ) {
          publication.track?.detach();
          materialContainerRef.current.replaceChildren();
        }
      });
      await room.connect(access.url, access.token);
      roomRef.current = room;
      setConnected(true);
      setCanShareMaterial(Boolean(access.canShareScreen));
      setSelectedId(session.id);
      selectedIdRef.current = session.id;
      setSystemMessages([`You joined ${session.title}`]);
      if (typeof room.startAudio === "function") {
        await room.startAudio();
      }
      window.setTimeout(() => {
        room.remoteParticipants.forEach((participant) => {
          participant.getTrackPublications().forEach((publication) => {
            if (!publication.isSubscribed || !publication.track) return;
            if (
              publication.track.kind === "audio" &&
              audioContainerRef.current
            ) {
              const element = publication.track.attach();
              element.autoplay = true;
              element.playsInline = true;
              audioContainerRef.current.append(element);
              void element.play().catch(() => {
                setError("Tap once on the page to allow live audio playback.");
              });
            }
            if (
              publication.track.kind === "video" &&
              materialContainerRef.current
            ) {
              materialContainerRef.current.replaceChildren(
                publication.track.attach(),
              );
            }
          });
        });
      }, 50);
    } catch (joinError) {
      setError(joinError.message || "Could not join the live service.");
    } finally {
      setBusy(false);
    }
  };

  const joinAsFacilitator = async (session) => {
    await joinSession(session);
  };

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room) return;
    if (!micEnabled) {
      if (!window.isSecureContext) {
        setError(
          "Microphone access requires HTTPS or localhost. Open MustAG over a secure URL and try again.",
        );
        return;
      }
      if (
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        setError(
          "This browser or app WebView does not expose microphone access. Use a supported browser and allow microphone permission.",
        );
        return;
      }
    }
    try {
      await room.localParticipant.setMicrophoneEnabled(!micEnabled);
      setMicEnabled((enabled) => !enabled);
      if (!micEnabled) {
        setError("");
      }
    } catch (micError) {
      setError(micError.message || "Microphone permission was not granted.");
    }
  };

  const toggleShare = async () => {
    const room = roomRef.current;
    if (!room) return;
    if (!sharing) {
      if (!window.isSecureContext) {
        setError(
          "Material sharing requires HTTPS or localhost. Open MustAG over a secure URL and try again.",
        );
        return;
      }
      if (
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getDisplayMedia !== "function"
      ) {
        setError(
          "This browser or app WebView does not support material sharing. Use a supported desktop browser.",
        );
        return;
      }
      try {
        const preflightStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });
        preflightStream.getTracks().forEach((track) => track.stop());
      } catch (preflightError) {
        if (preflightError?.name === "NotAllowedError") {
          setError("Material sharing was cancelled or permission was denied.");
        } else {
          setError(
            preflightError?.message ||
              "Material sharing could not be started in this browser.",
          );
        }
        return;
      }
    }
    try {
      await room.localParticipant.setScreenShareEnabled(!sharing);
      setSharing((enabled) => !enabled);
      if (!sharing) setError("");
    } catch (shareError) {
      setError(shareError.message || "Screen sharing could not be started.");
    }
  };

  const allowMaterialSharing = async () => {
    if (!selectedId || !shareParticipantId) return;
    setBusy(true);
    setError("");
    try {
      await allowLiveServiceScreenShare(selectedId, shareParticipantId);
      setSystemMessages((current) => [
        ...current,
        "Material sharing permission was granted.",
      ]);
    } catch (shareError) {
      setError(shareError.message || "Material sharing permission could not be granted.");
    } finally {
      setBusy(false);
    }
  };

  const postComment = async (event) => {
    event.preventDefault();
    if (!selectedId || !message.trim()) return;
    try {
      await sendLiveServiceComment(selectedId, message.trim());
      setMessage("");
      const result = await getLiveServiceInteractions(selectedId);
      setInteractions(result);
    } catch (commentError) {
      setError(commentError.message || "The message could not be sent.");
    }
  };

  const toggleHand = async () => {
    if (!selectedId) return;
    try {
      await setLiveServiceHand(selectedId, !handRaised);
      setHandRaised((raised) => !raised);
      const result = await getLiveServiceInteractions(selectedId);
      setInteractions(result);
    } catch (handError) {
      setError(handError.message || "Your hand could not be raised.");
    }
  };

  const toggleBreak = async (onBreak) => {
    if (!selectedId) return;
    if (onBreak && !breakEnd) {
      setError("Choose when the break should end.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updateLiveServiceBreak(selectedId, {
        onBreak,
        breakEndsAt: onBreak ? breakEnd : null,
      });
      await loadSessions();
    } catch (breakError) {
      setError(breakError.message || "The break could not be updated.");
    } finally {
      setBusy(false);
    }
  };

  const disableCurrentService = async (liveServiceId = selectedId) => {
    if (!liveServiceId || !window.confirm("Disable this live service?")) return;
    setBusy(true);
    try {
      await disableLiveService(liveServiceId);
      await loadSessions();
      if (selectedIdRef.current === liveServiceId) {
        setSelectedId("");
        selectedIdRef.current = "";
      }
    } catch (disableError) {
      setError(disableError.message || "The live service could not be disabled.");
    } finally {
      setBusy(false);
    }
  };

  const enableCurrentService = async (liveServiceId = selectedId) => {
    if (!liveServiceId) return;
    setBusy(true);
    setError("");
    try {
      await enableLiveService(liveServiceId);
      await loadSessions();
    } catch (enableError) {
      setError(enableError.message || "The live service could not be enabled.");
    } finally {
      setBusy(false);
    }
  };

  const deleteCurrentService = async (liveServiceId = selectedId) => {
    if (!liveServiceId || !window.confirm("Delete this live service permanently?")) return;
    setBusy(true);
    try {
      await deleteLiveService(liveServiceId);
      await loadSessions();
      if (selectedIdRef.current === liveServiceId) {
        setSelectedId("");
        selectedIdRef.current = "";
      }
    } catch (deleteError) {
      setError(deleteError.message || "The live service could not be deleted.");
    } finally {
      setBusy(false);
    }
  };

  const finishSession = async (session) => {
    try {
      await endLiveService(session.id);
      await roomRef.current?.disconnect();
      roomRef.current = null;
      setConnected(false);
      setSelectedId("");
      selectedIdRef.current = "";
      await loadSessions();
    } catch (endError) {
      setError(endError.message || "The live service could not be ended.");
    }
  };

  const leaveSession = async () => {
    if (selectedId) {
      await leaveLiveService(selectedId).catch(() => {});
    }
    await roomRef.current?.disconnect();
    roomRef.current = null;
    setConnected(false);
    setMicEnabled(false);
    setSharing(false);
    setHandRaised(false);
    setSelectedId("");
    selectedIdRef.current = "";
  };

  const enterFullscreen = async () => {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await stage.requestFullscreen();
      }
    } catch {
      setError("Fullscreen could not be opened in this browser.");
    }
  };

  const canCreate = creators.has(user?.role);
  const selected = sessions.find((session) => session.id === selectedId);
  const facilitator = selected && String(selected.facilitatorId) === String(user?.id);

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 dark:bg-[#0c0d12]">
      <div className="mx-auto min-h-screen max-w-6xl">
        <Header title="Live services" backPath="/more" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Community"
            title="Live services"
            description="Join a live service, follow the facilitator, share comments, and raise your hand."
          />

          {!configured && (
            <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              LiveKit is not configured on the server yet. Live-room controls appear once credentials are added.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
              {error}
            </p>
          )}

          {canCreate && (
            <form onSubmit={createSession} className="ui-card rounded-[24px] border p-5">
              <h2 className="font-extrabold">Create a live service</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Schedule the room, choose a facilitator, and let that facilitator open and end it.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={160}
                  required
                  placeholder="Live service title"
                  className="ui-input px-4 py-3"
                />
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Start date & time
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(event) => setScheduledFor(event.target.value)}
                    required
                    className="ui-input mt-1.5 w-full px-4 py-3"
                  />
                </label>
                <SelectField
                  value={facilitatorId}
                  onValueChange={setFacilitatorId}
                  searchable
                  options={members.map((member) => ({
                    value: member.id,
                    label: member.fullName,
                    description: member.email || member.cellGroup || "",
                  }))}
                  placeholder="Choose a facilitator"
                  searchPlaceholder="Type a member name"
                  emptyMessage="No active member found."
                  wrapperClassName="min-w-0"
                  size="large"
                />
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={1000}
                  rows={2}
                  placeholder="Optional service description"
                  className="ui-input px-4 py-3 sm:col-span-2"
                />
                <button disabled={busy} className="h-12 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-50 sm:col-span-2">
                  Create service
                </button>
              </div>
            </form>
          )}

          {canCreate && audits.length > 0 && (
            <section className="ui-card rounded-[24px] border p-5">
              <h2 className="font-extrabold">Live service audit log</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Facilitator, scheduled/start/end times, and participant joins.
              </p>
              <div className="mt-4 space-y-3">
                {audits.slice(0, 20).map((audit) => (
                  <article
                    key={audit.id}
                    className="rounded-2xl border border-slate-200 p-4 dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-extrabold">{audit.title}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Facilitator: {audit.facilitatorName}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold dark:bg-white/10">
                        {audit.status}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2 dark:text-slate-300">
                      <p>Scheduled: {formatScheduledFor(audit.scheduledFor)}</p>
                      <p>Started: {formatScheduledFor(audit.startedAt)}</p>
                      <p>Ended: {formatScheduledFor(audit.endedAt)}</p>
                      <p>
                        Participants: {audit.uniqueParticipantCount} unique ·{" "}
                        {audit.participantCount} join records
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="ui-card overflow-hidden rounded-[24px] border">
              <div
                ref={stageRef}
                className="min-h-64 bg-slate-950 p-5 text-white"
              >
                {connected ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                        <Radio size={16} /> Live
                      </div>
                      {wakeLockStatus === "failed" || wakeLockStatus === "unsupported" ? (
                        <span className="rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-amber-200">
                          Keep this tab visible
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
                          Screen awake
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void enterFullscreen()}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-bold"
                      >
                        <Expand size={15} /> Full screen
                      </button>
                    </div>
                    <p className="mt-3 text-xl font-extrabold">{selected?.title}</p>
                    <div
                      ref={materialContainerRef}
                      className="mt-4 min-h-48 overflow-hidden rounded-2xl bg-black [&_video]:h-full [&_video]:max-h-[28rem] [&_video]:w-full [&_video]:object-contain"
                    />
                    <div ref={audioContainerRef} className="mt-4" />
                    {systemMessages.length > 0 && (
                      <div
                        aria-live="polite"
                        className="mt-4 space-y-1 rounded-2xl bg-white/[0.06] px-3 py-2 text-xs text-slate-300"
                      >
                        {systemMessages.slice(-6).map((item, index) => (
                          <p key={`${item}-${index}`}>{item}</p>
                        ))}
                      </div>
                    )}
                    <div className="mt-6 flex flex-wrap gap-2">
                      {facilitator && (
                        <>
                          <button type="button" onClick={toggleMic} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold">
                            {micEnabled ? <MicOff size={16} /> : <Mic size={16} />}
                            {micEnabled ? "Mute" : "Mic"}
                          </button>
                          <button type="button" onClick={toggleShare} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold">
                            <MonitorUp size={16} /> {sharing ? "Stop material" : "Share material"}
                          </button>
                          {selected?.status === "break" ? (
                            <button type="button" onClick={() => void toggleBreak(false)} disabled={busy} className="h-11 rounded-full bg-emerald-600 px-4 text-sm font-bold">
                              Resume
                            </button>
                          ) : (
                            <>
                              <label className="w-full text-[11px] font-bold text-slate-300 sm:w-auto">
                                Break ends
                                <input
                                  type="datetime-local"
                                  value={breakEnd}
                                  onChange={(event) => setBreakEnd(event.target.value)}
                                  className="ui-input mt-1 h-11 w-full min-w-0 px-3 text-xs sm:w-[15.5rem]"
                                />
                              </label>
                              <button type="button" onClick={() => void toggleBreak(true)} disabled={busy} className="h-11 rounded-full bg-amber-500 px-4 text-sm font-bold text-slate-950">
                                Take break
                              </button>
                            </>
                          )}
                          <button type="button" onClick={() => void finishSession(selected)} className="h-11 rounded-full bg-rose-600 px-4 text-sm font-bold">
                            End service
                          </button>
                        </>
                      )}
                      {!facilitator && (
                        <>
                          <button
                            type="button"
                            onClick={toggleMic}
                            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold"
                          >
                            {micEnabled ? <MicOff size={16} /> : <Mic size={16} />}
                            {micEnabled ? "Mute" : "Mic"}
                          </button>
                          <button
                            type="button"
                            onClick={toggleHand}
                            aria-pressed={handRaised}
                            className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold ${
                              handRaised
                                ? "bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20"
                                : "bg-white/10"
                            }`}
                          >
                            <Hand
                              size={16}
                              fill={handRaised ? "currentColor" : "none"}
                              className={handRaised ? "animate-bounce" : ""}
                            />
                            {handRaised ? "Hand raised" : "Raise hand"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void leaveSession()}
                            className="inline-flex h-11 items-center gap-2 rounded-full bg-rose-600 px-4 text-sm font-bold"
                          >
                            <LogOut size={16} /> Leave
                          </button>
                        </>
                      )}
                      {!facilitator && (
                        <button
                          type="button"
                          onClick={toggleShare}
                          disabled={!canShareMaterial}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <MonitorUp size={16} />
                          {sharing ? "Stop material" : "Share material"}
                        </button>
                      )}
                    </div>
                    {selected?.status === "break" && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="mt-5 rounded-2xl border border-amber-300/40 bg-amber-400/15 px-4 py-3 text-center"
                      >
                        <p className="font-extrabold text-amber-200">
                          Live service paused for a break
                        </p>
                        <p className="mt-1 text-xs text-amber-100/80">
                          {selected.breakEndsAt
                            ? `Expected to resume at ${formatScheduledFor(selected.breakEndsAt)}`
                            : "The facilitator will resume the service shortly."}
                        </p>
                      </div>
                    )}
                    {!facilitator && selected?.status === "break" && (
                      <p className="mt-3 text-center text-xs font-bold text-amber-200">
                        Audio and material sharing are paused until the facilitator resumes.
                      </p>
                    )}
                    {facilitator && interactions.participants?.length > 0 && (
                      <div className="mt-4 flex flex-wrap items-end gap-2 rounded-2xl bg-white/[0.06] p-3">
                        <label className="min-w-0 flex-1 text-xs font-bold">
                          Joined member
                          <SelectField
                            wrapperClassName="mt-1"
                            value={shareParticipantId}
                            onValueChange={setShareParticipantId}
                            searchable
                            options={interactions.participants
                              .filter((participant) => participant.id !== String(user?.id))
                              .map((participant) => ({
                                value: participant.id,
                                label: participant.fullName,
                              }))}
                            placeholder="Choose a joined member"
                            searchPlaceholder="Type a joined member"
                            emptyMessage="No joined member found."
                            size="compact"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void allowMaterialSharing()}
                          disabled={busy || !shareParticipantId}
                          className="h-10 rounded-full bg-indigo-600 px-4 text-xs font-bold disabled:opacity-50"
                        >
                          Allow material
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex min-h-64 flex-col items-center justify-center text-center">
                    <Radio size={32} className="text-indigo-300" />
                    <p className="mt-3 font-extrabold">Choose a service to join</p>
                    <p className="mt-1 text-sm text-slate-400">Camera stays disabled for every participant.</p>
                  </div>
                )}
              </div>
              <div className="p-4">
                {sessions.length === 0 ? (
                  <p className="text-sm text-slate-500">No live services are available.</p>
                ) : (
                  sessions.map((session) => (
                    <div key={session.id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-3 last:border-0 dark:border-white/10">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{session.title}</p>
                        <p className="text-xs text-slate-500">
                          {formatScheduledFor(session.scheduledFor)} · Facilitator: {session.facilitatorName}
                        </p>
                        {session.status === "live" && (
                          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-extrabold text-rose-600 dark:text-rose-300">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                            LIVE NOW
                          </span>
                        )}
                      </div>
                      {session.status === "scheduled" && String(session.facilitatorId) === String(user?.id) && (
                        <button type="button" onClick={() => void launchSession(session)} disabled={busy} className="rounded-full bg-indigo-700 px-4 py-2 text-xs font-bold text-white">
                          Open live
                        </button>
                      )}
                      {session.status === "live" && String(session.facilitatorId) === String(user?.id) && (
                        <button type="button" onClick={() => void joinAsFacilitator(session)} disabled={busy || connected} className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">
                          Join as facilitator
                        </button>
                      )}
                      {session.status === "disabled" && String(session.facilitatorId) === String(user?.id) && (
                        <button type="button" onClick={() => void enableCurrentService(session.id)} disabled={busy} className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                          Enable
                        </button>
                      )}
                      {canCreate && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => openSchedulePicker(session)}
                            className="rounded-full border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-700"
                          >
                            Change time
                          </button>
                          {session.status === "disabled" ? (
                            <button
                              type="button"
                              onClick={() => enableCurrentService(session.id)}
                              className="rounded-full border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-700"
                            >
                              Enable
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => disableCurrentService(session.id)}
                              className="rounded-full border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-700"
                            >
                              Disable
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              deleteCurrentService(session.id);
                            }}
                            className="rounded-full border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-700"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                      {session.status === "scheduled" && (
                        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                          Upcoming
                        </span>
                      )}
                      {session.status === "disabled" && (
                        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                          Disabled
                        </span>
                      )}
                      {session.status === "live" && String(session.facilitatorId) !== String(user?.id) && (
                        <button type="button" onClick={() => void joinSession(session)} disabled={busy || connected} className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">
                          Join
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <aside className="ui-card rounded-[24px] border p-4">
              <h2 className="flex items-center gap-2 font-extrabold">
                <MessageCircle size={18} /> Live comments
              </h2>
              <div className="mt-4 max-h-72 space-y-3 overflow-y-auto">
                {interactions.comments.length === 0 ? (
                  <p className="text-sm text-slate-500">No comments yet.</p>
                ) : (
                  interactions.comments.map((comment) => (
                    <div key={comment.id} className="rounded-2xl bg-slate-50 p-3 text-sm dark:bg-white/[0.05]">
                      <p className="font-bold">{comment.fullName}</p>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">{comment.message}</p>
                    </div>
                  ))
                )}
              </div>
              {interactions.hands.length > 0 && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/10">
                  <p className="flex items-center gap-2 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                    <Hand size={15} fill="currentColor" />
                    {interactions.hands.length} raised hand
                    {interactions.hands.length === 1 ? "" : "s"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {interactions.hands.map((raisedHand) => (
                      <span
                        key={raisedHand.userId}
                        className="rounded-full bg-amber-200/70 px-2.5 py-1 text-[11px] font-bold text-amber-950 dark:bg-amber-400/15 dark:text-amber-100"
                      >
                        {raisedHand.fullName}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <form onSubmit={postComment} className="mt-4 flex gap-2">
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={1000}
                  disabled={!selectedId}
                  placeholder="Write a message"
                  className="ui-input min-w-0 flex-1 px-3 py-2.5 text-sm"
                />
                <button type="submit" disabled={!selectedId || !message.trim()} aria-label="Send comment" className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-700 text-white disabled:opacity-50">
                  <Send size={16} />
                </button>
              </form>
            </aside>
          </section>
        </main>
      </div>
      <Navibar />
      <Modal
        isOpen={Boolean(breakResumeSession)}
        onClose={keepBreakPaused}
        title="Your break time has ended"
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <strong>{breakResumeSession?.title}</strong> is still paused.
          Resume it now to return the service to live status.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={keepBreakPaused}
            className="h-11 flex-1 rounded-full border border-slate-200 text-sm font-bold dark:border-white/10"
          >
            Keep paused
          </button>
          <button
            type="button"
            onClick={() => void resumeAfterBreak()}
            disabled={busy}
            className="h-11 flex-1 rounded-full bg-emerald-600 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? "Resuming…" : "Resume service"}
          </button>
        </div>
      </Modal>
      <Modal
        isOpen={Boolean(schedulePickerSession)}
        onClose={() => setSchedulePickerSession(null)}
        title="Change live service time"
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Choose the new start date and time for{" "}
          <strong>{schedulePickerSession?.title}</strong>.
        </p>
        <label className="mt-4 block text-sm font-bold text-slate-700 dark:text-slate-200">
          Start date & time
          <input
            type="datetime-local"
            value={schedulePickerValue}
            onChange={(event) => setSchedulePickerValue(event.target.value)}
            className="ui-input mt-1.5 w-full px-4 py-3"
          />
        </label>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setSchedulePickerSession(null)}
            className="h-11 flex-1 rounded-full border border-slate-200 text-sm font-bold dark:border-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void saveSchedulePicker()}
            disabled={busy || !schedulePickerValue}
            className="h-11 flex-1 rounded-full bg-indigo-700 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save time"}
          </button>
        </div>
      </Modal>
      <Modal
        isOpen={Boolean(earlyStartSession)}
        onClose={() => setEarlyStartSession(null)}
        title="Open this service early?"
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          This service is scheduled for{" "}
          <strong>{formatScheduledFor(earlyStartSession?.scheduledFor)}</strong>.
          Opening it now makes it live before its scheduled time.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setEarlyStartSession(null)}
            className="h-11 flex-1 rounded-full border border-slate-200 text-sm font-bold dark:border-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmEarlyStart()}
            disabled={busy}
            className="h-11 flex-1 rounded-full bg-amber-500 text-sm font-bold text-slate-950 disabled:opacity-50"
          >
            Open early
          </button>
        </div>
      </Modal>
    </div>
  );
}
