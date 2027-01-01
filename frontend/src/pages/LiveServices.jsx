import { useCallback, useEffect, useRef, useState } from "react";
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
import useAuth from "../context/useAuth.js";
import {
  createLiveService,
  endLiveService,
  getLiveServiceAccess,
  getLiveServiceInteractions,
  getLiveServices,
  openLiveService,
  sendLiveServiceComment,
  setLiveServiceHand,
} from "../lib/authApi.js";

const liveKitScript = "https://cdn.jsdelivr.net/npm/livekit-client@2.17.1/dist/livekit-client.umd.js";
const creators = new Set([
  "secretary",
  "church-admin",
  "superadmin",
  "department-director",
  "program-coordinator",
  "cell-admin",
  "chair",
  "vice-chair",
  "vice-secretary",
  "cell-director",
  "media-director",
  "prayer-director",
  "chief-usher",
  "treasurer",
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
  const [sessions, setSessions] = useState([]);
  const [configured, setConfigured] = useState(false);
  const [title, setTitle] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [interactions, setInteractions] = useState({ comments: [], hands: [] });
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadSessions = useCallback(async () => {
    try {
      const response = await getLiveServices();
      setSessions(Array.isArray(response?.sessions) ? response.sessions : []);
      setConfigured(Boolean(response?.liveKitConfigured));
    } catch (loadError) {
      setError(loadError.message || "Live services could not be loaded.");
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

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
    },
    [],
  );

  const createSession = async (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError("");
    try {
      const session = await createLiveService({ title: title.trim() });
      setSessions((current) => [session, ...current]);
      setSelectedId(session.id);
      setTitle("");
    } catch (createError) {
      setError(createError.message || "The live service could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const launchSession = async (session) => {
    setBusy(true);
    setError("");
    try {
      await openLiveService(session.id);
      await loadSessions();
      setSelectedId(session.id);
    } catch (openError) {
      setError(openError.message || "The live service could not be opened.");
    } finally {
      setBusy(false);
    }
  };

  const joinSession = async (session) => {
    setBusy(true);
    setError("");
    try {
      const LiveKit = await loadLiveKit();
      const access = await getLiveServiceAccess(session.id);
      const room = new LiveKit.Room({
        adaptiveStream: true,
        dynacast: true,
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
      setSelectedId(session.id);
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
    try {
      await room.localParticipant.setScreenShareEnabled(!sharing);
      setSharing((enabled) => !enabled);
      if (!sharing) setError("");
    } catch (shareError) {
      setError(shareError.message || "Screen sharing could not be started.");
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

  const finishSession = async (session) => {
    try {
      await endLiveService(session.id);
      await roomRef.current?.disconnect();
      roomRef.current = null;
      setConnected(false);
      await loadSessions();
    } catch (endError) {
      setError(endError.message || "The live service could not be ended.");
    }
  };

  const leaveSession = async () => {
    await roomRef.current?.disconnect();
    roomRef.current = null;
    setConnected(false);
    setMicEnabled(false);
    setSharing(false);
    setHandRaised(false);
    setSelectedId("");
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
                Create the room, then assign or keep yourself as facilitator.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={160}
                  required
                  placeholder="Live service title"
                  className="ui-input min-w-0 flex-1 px-4 py-3"
                />
                <button disabled={busy} className="h-12 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-50">
                  Create service
                </button>
              </div>
            </form>
          )}

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="ui-card overflow-hidden rounded-[24px] border">
              <div
                ref={stageRef}
                className="min-h-64 bg-slate-950 p-5 text-white"
              >
                {connected ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                        <Radio size={16} /> Live
                      </div>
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
                    </div>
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
                        <p className="text-xs text-slate-500">Facilitator: {session.facilitatorName}</p>
                      </div>
                      {session.status === "scheduled" && String(session.facilitatorId) === String(user?.id) && (
                        <button type="button" onClick={() => void launchSession(session)} disabled={busy} className="rounded-full bg-indigo-700 px-4 py-2 text-xs font-bold text-white">
                          Open live
                        </button>
                      )}
                      {session.status === "live" && (
                        <button type="button" onClick={() => void joinSession(session)} disabled={busy} className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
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
    </div>
  );
}
