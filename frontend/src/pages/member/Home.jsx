import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import logo from "../../assets/logo.jpeg";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Heart,
  MapPin,
  Megaphone,
  MessageCircle,
  Plus,
  Quote,
  Radio,
  Send,
  Share2,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import timeBasedGreeting from "../../utils/greeting.js";
import Navibar from "../../components/Navibar.jsx";
import useUnreadNotifications from "../../hooks/useUnreadNotifications.js";
import useDailyDevotionUnread from "../../hooks/useDailyDevotionUnread.js";
import BirthdayModal from "../../components/BirthdayModal.jsx";
import BirthdayPostCard from "../../components/BirthdayPostCard.jsx";
import useAuth from "../../context/useAuth.js";
import {
  cancelActivityRegistration,
  createRecord,
  deleteBirthdayPost,
  deleteRecord,
  getActiveBirthdays,
  setBirthdayPostLike,
  createServiceComment,
  getConvenerActivityRegistrations,
  getMyActivityRegistrations,
  getMyServiceAttendance,
  getUsers,
  checkInToService,
  getArchivedRecords,
  getRecords,
  getServiceComments,
  getServiceEngagementSummaries,
  registerForActivity,
  setServiceLike,
  updateBirthdayPost,
  updateRecord,
} from "../../lib/authApi.js";
import SectionHeading from "../../components/SectionHeading.jsx";
import Shortcut from "../../components/Shortcut.jsx";
import ServiceCard from "../../components/ServiceCard.jsx";
import { formatDate } from "../../lib/formatDate.js";
import Header from "../../components/Header.jsx";
import OnboardingCoachmark from "../../components/OnboardingCoachmark.jsx";
import {
  clearOnboardingTour,
  completeOnboardingStep,
  isOnboardingSuppressed,
  requestOnboardingStep,
  setOnboardingSuppressed,
  subscribeToOnboardingTour,
} from "../../lib/onboardingTour.js";
import Modal from "../../components/Modal.jsx";
import ServiceArchive from "../../components/ServiceArchive.jsx";
import HomeBelowSections from "../../components/HomeBelowSections.jsx";
import {
  MAX_PHOTO_UPLOAD_BYTES,
  MAX_PHOTO_UPLOAD_LABEL,
} from "../../lib/uploadLimits.js";
import { getFirstIncompleteProfileField, getProfileProgress } from "../../lib/profileStatus.js";

const homeBasePathsByRole = {
  member: "/member",
  "cell-admin": "/cell-admin",
  "church-admin": "/church-admin",
  "department-director": "/department-director",
  superadmin: "/superadmin",
  "program-coordinator": "/program-coordinator",
  secretary: "/secretary",
  treasurer: "/treasurer",
  chair: "/chair",
  "vice-chair": "/vice-chair",
  "vice-secretary": "/vice-secretary",
  "cell-director": "/cell-director",
  "media-director": "/media-director",
  "chief-usher": "/chief-usher",
  "prayer-director": "/prayer-director",
};

const communityContentManagers = new Set([
  "cell-admin",
  "church-admin",
  "department-director",
  "superadmin",
  "program-coordinator",
  "secretary",
]);

function todaysDevotionIndex() {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const today = new Date();
  const day = Math.floor((today - start) / 86400000);
  return ((day % dailyDevotions.length) + dailyDevotions.length) % dailyDevotions.length;
}

const dailyDevotions = [
  {
    reference: "Psalm 119:105",
    title: "Light for the next step",
    theme: "Guidance",
    excerpt:
      "Your word is a lamp for my feet, a light on my path.",
    reflection:
      "God rarely hands out the full semester map at once—He lights the next faithful step. Pause between classes today and bring one decision before Him in quiet trust.",
    prayer:
      "Lord, steady my thoughts today and give me clarity for the step right in front of me. Amen.",
  },
  {
    reference: "Hebrews 10:24–25",
    title: "Stronger together",
    theme: "Fellowship",
    excerpt:
      "Let us consider how we may spur one another on toward love and good deeds, not giving up meeting together.",
    reflection:
      "Campus life moves fast and isolation creeps in quietly. Reach out to one cell member or friend this week—check in honestly and pray together.",
    prayer:
      "Father, help me show up with encouragement and grace for the people You placed around me. Amen.",
  },
  {
    reference: "Colossians 3:23",
    title: "Purpose in your study",
    theme: "Excellence",
    excerpt:
      "Whatever you do, work at it with all your heart, as working for the Lord, not for human masters.",
    reflection:
      "Lectures, labs, and late-night assignments can be acts of worship when offered with integrity and diligence. Bring excellence to ordinary hours today.",
    prayer:
      "Jesus, renew my focus and remind me that my work matters when I do it for You. Amen.",
  },
];

async function fileToBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return window.btoa(binary);
}

async function posterAsPng(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  if (!context) {
    image.close();
    throw new Error("This browser cannot prepare the poster image.");
  }
  context.drawImage(image, 0, 0);
  image.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("This browser could not prepare the poster image."));
    }, "image/png");
  });
}

export default function Home({ initialTab = "Home" }) {
  const shouldReduceMotion = useReducedMotion();
  const routeTo = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user: authenticatedUser, applyActivityStats } = useAuth();
  const currentRole = authenticatedUser?.role || "member";
  const basePath = homeBasePathsByRole[currentRole] || homeBasePathsByRole.member;
  const canManageContent = communityContentManagers.has(currentRole);
  const canViewFullServiceArchive = ["secretary", "church-admin", "superadmin"].includes(
    currentRole,
  );
  const canManageAnnouncements = currentRole === "secretary";

  const routeTab = (() => {
    if (initialTab !== "Home") return initialTab;
    const requestedTab = searchParams.get("tab")?.toLowerCase();
    return requestedTab === "services"
      ? "Services"
      : requestedTab === "announcements"
        ? "Announcements"
        : initialTab;
  })();
  const navigationKey = `${location.key}:${location.pathname}:${location.search}:${initialTab}`;
  const [tabSelection, setTabSelection] = useState(() => ({
    navigationKey,
    tab: routeTab,
  }));
  const activeTab =
    tabSelection.navigationKey === navigationKey ? tabSelection.tab : routeTab;
  const setActiveTab = (tab) => setTabSelection({ navigationKey, tab });
  const [serviceArchiveView, setServiceArchiveView] = useState(false);
  const [archivedServices, setArchivedServices] = useState([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState("");
  const [selectedService, setSelectedService] = useState(null);
  const [sharingService, setSharingService] = useState(null);
  const [sharePosterFile, setSharePosterFile] = useState(null);
  const [sharePosterError, setSharePosterError] = useState("");
  const [sharePreparing, setSharePreparing] = useState(false);
  const [registrationService, setRegistrationService] = useState(null);
  const [registrationUsername, setRegistrationUsername] = useState("");
  const [registrationActivity, setRegistrationActivity] = useState("");
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [serviceEditorOpen, setServiceEditorOpen] = useState(false);
  const [serviceEditingId, setServiceEditingId] = useState(null);
  const [serviceSaving, setServiceSaving] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    description: "",
    poster: "",
    category: "",
    convenerId: "",
    convenerName: "",
  });
  const [birthdayEditor, setBirthdayEditor] = useState(null);
  const [birthdaySaving, setBirthdaySaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [convenerUsers, setConvenerUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [services, setServices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [birthdays, setBirthdays] = useState([]);
  const [activeBirthdays, setActiveBirthdays] = useState([]);
  const [pendingBirthdayLikes, setPendingBirthdayLikes] = useState(new Set());
  const [convenerRegistrations, setConvenerRegistrations] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serviceEngagements, setServiceEngagements] = useState({});
  const [pendingLikes, setPendingLikes] = useState(new Set());
  const [serviceComments, setServiceComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [activeDevotion, setActiveDevotion] = useState(() => todaysDevotionIndex());
  const [settingsPromptOpen, setSettingsPromptOpen] = useState(false);
  const [tourStep, setTourStep] = useState(null);
  const { markRead, unreadCount } = useUnreadNotifications();
  const {
    unreadCount: devotionUnreadCount,
    markRead: markDevotionRead,
  } = useDailyDevotionUnread();

  const [registered, setRegistered] = useState(new Set());
  const [attendedServices, setAttendedServices] = useState(new Set());
  const [pendingAttendance, setPendingAttendance] = useState(new Set());
  const user = {
    firstName: authenticatedUser?.fullName?.split(" ")[0] || "Member",
    fullName: authenticatedUser?.fullName || "Member",
  };
  const sharingUrl = sharingService
    ? new URL(window.location.href)
    : null;
  if (sharingUrl && sharingService) {
    sharingUrl.searchParams.set("service", String(sharingService.id));
  }
  const sharingText = sharingService
    ? sharingService.description || `Join us for ${sharingService.title}.`
    : "";
  const encodedSharingUrl = sharingUrl
    ? encodeURIComponent(sharingUrl.toString())
    : "";
  const encodedSharingText = encodeURIComponent(sharingText);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!selectedService && !registrationService) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedService(null);
        setRegistrationService(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [registrationService, selectedService]);

  useEffect(() => {
    if (!sharingService?.poster) {
      setSharePosterFile(null);
      setSharePosterError("");
      setSharePreparing(false);
      return undefined;
    }

    let active = true;
    setSharePosterFile(null);
    setSharePosterError("");
    setSharePreparing(true);
    fetch(sharingService.poster)
      .then((response) => {
        if (!response.ok) throw new Error("The poster could not be loaded.");
        return response.blob();
      })
      .then((image) => {
        if (!active) return;
        const extension = image.type.split("/")[1]?.split(";")[0] || "jpg";
        const filename = `${sharingService.title || "service"}.${extension}`
          .replace(/[^\w.-]/g, "_");
        setSharePosterFile(
          new File([image], filename, {
            type: image.type || "image/jpeg",
          }),
        );
      })
      .catch((error) => {
        if (active) setSharePosterError(error.message);
      })
      .finally(() => {
        if (active) setSharePreparing(false);
      });

    return () => {
      active = false;
    };
  }, [sharingService]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getRecords("services"),
      getRecords("announcements"),
      getRecords("birthdays"),
    ])
      .then(([servicesRecords, announcementRecords, birthdayRecords]) => {
        if (!active) return;
        const loadedServices = Array.isArray(servicesRecords) ? servicesRecords : [];
        setServices(loadedServices);
        setAnnouncements(Array.isArray(announcementRecords) ? announcementRecords : []);
        setBirthdays(Array.isArray(birthdayRecords) ? birthdayRecords : []);
        const sharedServiceId = new URLSearchParams(window.location.search).get("service");
        const sharedService = loadedServices.find(
          (service) => String(service.id) === sharedServiceId,
        );
        if (sharedService) setSelectedService(sharedService);
      })
      .catch(() => {
        if (active) {
          setServices([]);
          setAnnouncements([]);
          setBirthdays([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      getActiveBirthdays()
        .then((items) => {
          if (active) setActiveBirthdays(Array.isArray(items) ? items : []);
        })
        .catch((error) => {
          if (active) {
            setFeedback({
              type: "error",
              message: error.message || "Could not load active birthdays.",
            });
          }
        });
    };
    refresh();
    const timer = window.setInterval(refresh, 5 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const birthdayId = new URLSearchParams(window.location.search).get("birthday");
    if (!birthdayId || !activeBirthdays.some((post) => post.id === birthdayId)) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      document.getElementById(`birthday-${birthdayId}`)?.scrollIntoView({
        behavior: "auto",
        block: "center",
      });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [activeBirthdays, shouldReduceMotion]);

  useEffect(() => {
    if (services.length === 0) return undefined;
    let active = true;
    const serviceIds = services.map((service) => String(service.id));
    const batches = [];
    for (let index = 0; index < serviceIds.length; index += 100) {
      batches.push(serviceIds.slice(index, index + 100));
    }
    Promise.all(batches.map(getServiceEngagementSummaries))
      .then((summaryBatches) => {
        if (!active) return;
        setServiceEngagements(
          Object.fromEntries(
            summaryBatches
              .flat()
              .map((summary) => [String(summary.serviceId), summary]),
          ),
        );
      })
      .catch((error) => {
        if (active) {
          setFeedback({
            type: "error",
            message: error.message || "Could not load service likes and comments.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [services]);

  useEffect(() => {
    if (
      activeTab !== "Services" ||
      !serviceArchiveView ||
      canViewFullServiceArchive
    ) {
      return undefined;
    }

    let active = true;
    setArchiveLoading(true);
    getArchivedRecords("services")
      .then(async (items) => {
        if (!active) return;
        const openServices = (Array.isArray(items) ? items : []).filter(
          (service) => service.checkInOpen,
        );
        setArchivedServices(openServices);
        const attendedIds = await getMyServiceAttendance(
          openServices.map((service) => String(service.id)),
        );
        if (active) {
          setAttendedServices((current) => new Set([...current, ...attendedIds]));
        }
      })
      .catch((error) => {
        if (active) {
          setArchiveError(error.message || "Could not load recently archived services.");
        }
      })
      .finally(() => {
        if (active) setArchiveLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    activeTab,
    serviceArchiveView,
    canViewFullServiceArchive,
  ]);

  useEffect(() => {
    if (services.length === 0) return undefined;
    let active = true;
    getMyServiceAttendance(services.map((service) => String(service.id)))
      .then((serviceIds) => {
        if (active) setAttendedServices(new Set(serviceIds));
      })
      .catch((error) => {
        if (active) {
          setFeedback({
            type: "error",
            message: error.message || "Could not load service attendance.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [services]);

  useEffect(() => {
    if (!selectedService) {
      setServiceComments([]);
      setCommentDraft("");
      return undefined;
    }
    let active = true;
    setCommentsLoading(true);
    getServiceComments(String(selectedService.id))
      .then((comments) => {
        if (!active) return;
        const loadedComments = Array.isArray(comments) ? comments : [];
        setServiceComments(loadedComments);
        setServiceEngagements((current) => ({
          ...current,
          [String(selectedService.id)]: {
            ...current[String(selectedService.id)],
            commentCount: loadedComments.length,
          },
        }));
      })
      .catch((error) => {
        if (active) {
          setFeedback({
            type: "error",
            message: error.message || "Could not load comments.",
          });
        }
      })
      .finally(() => {
        if (active) setCommentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedService]);

  useEffect(() => {
    let active = true;
    getMyActivityRegistrations()
      .then((registrations) => {
        if (!active) return;
        setRegistered(
          new Set(
            (Array.isArray(registrations) ? registrations : []).map(
              (registration) => registration.serviceId
            )
          )
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getConvenerActivityRegistrations()
      .then((registrations) => {
        if (active) {
          setConvenerRegistrations(Array.isArray(registrations) ? registrations : []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const query = search.trim().toLowerCase();
  const filteredServices = services.filter((service) => {
    if (!query) return true;
    return [service.title, service.description, service.category, service.location, service.venue]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });

  const toggleRegistration = async (id) => {
    const isRegistered = registered.has(id);
    if (!isRegistered) {
      const service = services.find((item) => String(item.id) === String(id));
      if (!service?.convenerId) {
        setFeedback({
          type: "error",
          message: "This activity does not have a convener assigned yet.",
        });
        return;
      }
      setRegistrationService(service);
      setRegistrationUsername(user.fullName);
      setRegistrationActivity("");
      setSelectedService(null);
      return;
    }

    try {
      await cancelActivityRegistration(id);
      setFeedback({ type: "info", message: "Registration cancelled." });
      setRegistered((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const submitActivityRegistration = async (event) => {
    event.preventDefault();
    if (!registrationService || registrationSubmitting) return;

    const memberName = registrationUsername.trim();
    const activityName = registrationActivity.trim();
    if (!memberName || !activityName) {
      setFeedback({
        type: "error",
        message: "Enter your username and the activity you will showcase.",
      });
      return;
    }

    setRegistrationSubmitting(true);
    try {
      await registerForActivity({
        serviceId: String(registrationService.id),
        memberName,
        activityName,
        convenerId: registrationService.convenerId,
        convenerName: registrationService.convenerName,
      });
      setRegistered((current) => new Set(current).add(String(registrationService.id)));
      setFeedback({
        type: "success",
        message: `Your ${activityName} showcase is registered for ${registrationService.title}.`,
      });
      setRegistrationService(null);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const toggleLike = async (id) => {
    const serviceId = String(id);
    if (pendingLikes.has(serviceId)) return;
    const currentlyLiked = serviceEngagements[serviceId]?.liked ?? false;
    setPendingLikes((current) => new Set(current).add(serviceId));
    try {
      const summary = await setServiceLike(serviceId, !currentlyLiked);
      setServiceEngagements((current) => ({
        ...current,
        [serviceId]: {
          ...current[serviceId],
          ...summary,
        },
      }));
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setPendingLikes((current) => {
        const next = new Set(current);
        next.delete(serviceId);
        return next;
      });
    }
  };

  const checkIn = async (id) => {
    const serviceId = String(id);
    if (attendedServices.has(serviceId) || pendingAttendance.has(serviceId)) return;
    setPendingAttendance((current) => new Set(current).add(serviceId));
    try {
      const result = await checkInToService(serviceId);
      setAttendedServices((current) => new Set(current).add(serviceId));
      if (result.stats) applyActivityStats(result.stats);
      setFeedback({ type: "success", message: "Attendance recorded. You earned 5 XP." });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message || "Could not record attendance.",
      });
    } finally {
      setPendingAttendance((current) => {
        const next = new Set(current);
        next.delete(serviceId);
        return next;
      });
    }
  };

  const toggleBirthdayLike = async (birthday) => {
    const postId = String(birthday.id);
    if (pendingBirthdayLikes.has(postId)) return;
    setPendingBirthdayLikes((current) => new Set(current).add(postId));
    try {
      const summary = await setBirthdayPostLike(postId, !birthday.liked);
      setActiveBirthdays((current) =>
        current.map((post) =>
          post.id === postId ? { ...post, ...summary } : post,
        ),
      );
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setPendingBirthdayLikes((current) => {
        const next = new Set(current);
        next.delete(postId);
        return next;
      });
    }
  };

  const updateBirthdayCommentCount = (postId, commentCount) => {
    setActiveBirthdays((current) =>
      current.map((post) =>
        post.id === String(postId) ? { ...post, commentCount } : post,
      ),
    );
  };

  const submitServiceComment = async (event) => {
    event.preventDefault();
    if (!selectedService || commentSubmitting) return;
    const body = commentDraft.trim();
    if (!body) return;

    setCommentSubmitting(true);
    try {
      const comment = await createServiceComment(
        String(selectedService.id),
        body,
      );
      setServiceComments((current) => [comment, ...current]);
      setServiceEngagements((current) => {
        const serviceId = String(selectedService.id);
        return {
          ...current,
          [serviceId]: {
            ...current[serviceId],
            commentCount: (current[serviceId]?.commentCount ?? 0) + 1,
          },
        };
      });
      setCommentDraft("");
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setCommentSubmitting(false);
    }
  };

  const openServiceEditor = (service = null) => {
    if (convenerUsers.length === 0) {
      getUsers("")
        .then((users) => setConvenerUsers(Array.isArray(users) ? users : []))
        .catch((error) =>
          setFeedback({
            type: "error",
            message: error.message || "Could not load conveners.",
          }),
        );
    }
    setServiceEditingId(service?.id ?? null);
    setServiceForm({
      title: service?.title || "",
      date: service?.date ? String(service.date).slice(0, 10) : "",
      time: service?.time || "",
      location: service?.location || service?.venue || "",
      description: service?.description || "",
      poster: service?.poster || "",
      category: service?.category || "",
      convenerId: service?.convenerId || "",
      convenerName: service?.convenerName || "",
    });
    setServiceEditorOpen(true);
  };

  const saveService = async (event) => {
    event.preventDefault();
    const title = serviceForm.title.trim();
    if (!title || !serviceForm.date) {
      setFeedback({ type: "error", message: "Add a service title and date." });
      return;
    }
    if (!serviceForm.convenerId || !serviceForm.convenerName) {
      setFeedback({
        type: "error",
        message: "Select a convener before publishing the service.",
      });
      return;
    }

    setServiceSaving(true);
    const payload = {
      ...serviceForm,
      title,
      description: serviceForm.description.trim(),
      location: serviceForm.location.trim(),
      convenerId: serviceForm.convenerId,
      convenerName: serviceForm.convenerName,
    };
    try {
      const saved = serviceEditingId
        ? await updateRecord("services", serviceEditingId, payload)
        : await createRecord("services", payload);
      setServices((current) =>
        serviceEditingId
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current],
      );
      setServiceEditorOpen(false);
      setFeedback({
        type: "success",
        message: serviceEditingId ? "Service updated." : "Service created.",
      });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setServiceSaving(false);
    }
  };

  const removeService = async (service) => {
    setDeleteTarget({ kind: "service", item: service });
  };

  const removeBirthday = (birthday, kind) => {
    setDeleteTarget({ kind, item: birthday });
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleteSaving) return;
    setDeleteSaving(true);
    try {
      if (deleteTarget.kind === "service") {
        const service = deleteTarget.item;
        await deleteRecord("services", service.id);
        setServices((current) => current.filter((item) => item.id !== service.id));
        if (String(selectedService?.id) === String(service.id)) {
          setSelectedService(null);
        }
        setFeedback({ type: "success", message: "Service removed." });
      } else if (deleteTarget.kind === "post") {
        const post = deleteTarget.item;
        await deleteBirthdayPost(post.id);
        setActiveBirthdays((current) =>
          current.filter((item) => item.id !== post.id),
        );
        setFeedback({ type: "success", message: "Birthday post removed." });
      } else if (deleteTarget.kind === "announcement") {
        const announcement = deleteTarget.item;
        await deleteRecord("announcements", announcement.id);
        setAnnouncements((current) =>
          current.filter((item) => item.id !== announcement.id),
        );
        setFeedback({ type: "success", message: "Notification deleted." });
      } else {
        const birthday = deleteTarget.item;
        await deleteRecord("birthdays", birthday.id);
        setBirthdays((current) =>
          current.filter((item) => item.id !== birthday.id),
        );
        setFeedback({ type: "success", message: "Birthday post removed." });
      }
      setDeleteTarget(null);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setDeleteSaving(false);
    }
  };

  const openBirthdayEditor = (birthday = null, kind = "record") => {
    if (kind === "post") {
      setBirthdayEditor({
        kind,
        id: birthday.id,
        title: birthday.memberName || "",
        body: birthday.caption || "",
        poster: birthday.photo || "",
      });
      return;
    }
    setBirthdayEditor({
      kind,
      id: birthday?.id ?? null,
      title: birthday?.title || "",
      body: birthday?.body || "",
      poster: birthday?.poster || "",
      birthdayDate:
        birthday?.birthdayDate || new Date().toISOString().slice(0, 10),
    });
  };

  const saveBirthday = async (event) => {
    event.preventDefault();
    const title = birthdayEditor?.title.trim();
    const body = birthdayEditor?.body.trim();
    if (!title || !body) {
      setFeedback({ type: "error", message: "Add a name and birthday message." });
      return;
    }

    setBirthdaySaving(true);
    try {
      if (birthdayEditor.kind === "post") {
        const updated = await updateBirthdayPost(birthdayEditor.id, {
          caption: body,
          photo: birthdayEditor.poster || null,
        });
        setActiveBirthdays((current) =>
          current.map((post) =>
            post.id === updated.id ? { ...post, ...updated } : post,
          ),
        );
      } else {
        const payload = {
          title,
          body,
          poster: birthdayEditor.poster,
          birthdayDate: birthdayEditor.birthdayDate,
        };
        const saved = birthdayEditor.id
          ? await updateRecord("birthdays", birthdayEditor.id, payload)
          : await createRecord("birthdays", payload);
        setBirthdays((current) =>
          birthdayEditor.id
            ? current.map((item) => (item.id === saved.id ? saved : item))
            : [saved, ...current],
        );
      }
      setBirthdayEditor(null);
      setFeedback({ type: "success", message: "Birthday details saved." });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setBirthdaySaving(false);
    }
  };

  const uploadBirthdayPoster = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_UPLOAD_BYTES) {
      setFeedback({
        type: "error",
        message: `Select an image smaller than ${MAX_PHOTO_UPLOAD_LABEL}.`,
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setBirthdayEditor((current) => ({
        ...current,
        poster: String(reader.result || ""),
      }));
    };
    reader.onerror = () => {
      setFeedback({ type: "error", message: "Could not read the selected image." });
    };
    reader.readAsDataURL(file);
  };

  const uploadServicePoster = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_UPLOAD_BYTES) {
      setFeedback({
        type: "error",
        message: `Select an image smaller than ${MAX_PHOTO_UPLOAD_LABEL}.`,
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      setServiceForm((current) => ({
        ...current,
        poster: String(reader.result || ""),
      }));
    reader.onerror = () =>
      setFeedback({ type: "error", message: "Could not read the selected image." });
    reader.readAsDataURL(file);
  };

  const shareService = (service) => {
    setSharingService(service);
  };

  const shareServiceNatively = async (service) => {
    const serviceUrl = new URL(window.location.href);
    serviceUrl.searchParams.set("service", String(service.id));
    const shareUrl = serviceUrl.toString();
    const shareData = {
      title: service.title,
      text: service.description || `Join us for ${service.title}.`,
      url: shareUrl,
    };

    if (Capacitor.isNativePlatform()) {
      let posterPath;
      let posterCachePath;
      try {
        if (sharePosterFile) {
          const extension =
            sharePosterFile.type.split("/")[1]?.split(";")[0] || "jpg";
          const filename = `${String(service.id)}-${Date.now()}.${extension}`;
          const savedPoster = await Filesystem.writeFile({
            path: filename,
            directory: Directory.Cache,
            data: await fileToBase64(sharePosterFile),
          });
          posterCachePath = filename;
          posterPath = savedPoster.uri;
        }

        await Share.share({
          ...shareData,
          ...(posterPath ? { files: [posterPath] } : {}),
          dialogTitle: `Share ${service.title}`,
        });
        setFeedback({
          type: "success",
          message: posterPath ? "Service poster shared." : "Service link shared.",
        });
        setSharingService(null);
      } catch (error) {
        setFeedback({
          type: "error",
          message: error.message || "The system share sheet could not be opened.",
        });
      } finally {
        if (posterCachePath) {
          try {
            await Filesystem.deleteFile({
              path: posterCachePath,
              directory: Directory.Cache,
            });
          } catch (error) {
            console.error("Could not remove temporary shared poster.", error);
          }
        }
      }
      return;
    }
  };

  const downloadPoster = () => {
    if (!sharingService?.poster) return;

    const url = sharePosterFile
      ? URL.createObjectURL(sharePosterFile)
      : sharingService.poster;
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${sharingService.title || "service"}-poster`;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    if (sharePosterFile) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback({
      type: "info",
      message: "Poster downloaded. Attach it in the app where you want to share it.",
    });
  };

  const copyPoster = async () => {
    if (!sharePosterFile) {
      downloadPoster();
      return;
    }

    try {
      if (
        !navigator.clipboard?.write ||
        typeof ClipboardItem === "undefined"
      ) {
        downloadPoster();
        return;
      }

      const png = await posterAsPng(sharePosterFile);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": png }),
      ]);
      setFeedback({
        type: "success",
        message: "Poster copied. Open a supported app and paste it into your message.",
      });
    } catch (error) {
      downloadPoster();
      setFeedback({
        type: "info",
        message: `Poster could not be copied (${error.message}). It was downloaded instead.`,
      });
    }
  };

  const copyServiceLink = async () => {
    try {
      const value = sharingUrl?.toString();
      if (!value) return;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const input = document.createElement("textarea");
        input.value = value;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard access is unavailable.");
      }
      setFeedback({ type: "success", message: "Service link copied." });
    } catch (error) {
        setFeedback({
          type: "error",
          message: error.message || "Could not copy the service link.",
        });
    }
  };

  const shareToPosterNetwork = async (url) => {
    if (sharingService?.poster) {
      try {
        if (
          sharePosterFile &&
          navigator.clipboard?.write &&
          typeof ClipboardItem !== "undefined"
        ) {
          const png = await posterAsPng(sharePosterFile);
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": png }),
          ]);
          setFeedback({
            type: "success",
            message: "Poster copied. Paste it into your post, then attach the link if needed.",
          });
        } else {
          downloadPoster();
        }
      } catch {
        downloadPoster();
      }
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const shareServiceMore = async () => {
    const url = sharingUrl?.toString();
    if (!url) return;
    const data = {
      title: sharingService?.title || "MustAG service",
      text: sharingText || `Join us for ${sharingService?.title || "this service"}.`,
      url,
    };
    if (navigator.share) {
      try {
        if (
          sharePosterFile &&
          navigator.canShare?.({ files: [sharePosterFile] })
        ) {
          await navigator.share({ ...data, files: [sharePosterFile] });
          return;
        }
        await navigator.share(data);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    await copyServiceLink();
  };

  const navigate = (tab) => {
    if (tab === "Profile") {
      routeTo(`${basePath}/profile`);
      return;
    }

    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  useEffect(() => {
    if (activeTab === "Announcements") markRead();
  }, [activeTab, markRead]);

  const profileProgress = getProfileProgress(authenticatedUser);
  const profilePendingCount = authenticatedUser
    ? profileProgress.totalSteps - profileProgress.completedSteps
    : 0;

  useEffect(() => {
    if (!authenticatedUser?.id) return;
    let suppressed = false;
    try {
      suppressed =
        window.localStorage.getItem(
          `must-aog-tour-suppressed:${authenticatedUser.id}`,
        ) === "true";
    } catch {
      suppressed = isOnboardingSuppressed();
    }
    setOnboardingSuppressed(suppressed);
    if (suppressed) return;

    const sessionKey = `must-aog-tour-started:${authenticatedUser.id}`;
    let startedThisSession = false;
    try {
      startedThisSession =
        window.sessionStorage.getItem(sessionKey) === "true";
    } catch {
      startedThisSession = false;
    }
    if (startedThisSession) return;
    try {
      window.sessionStorage.setItem(sessionKey, "true");
    } catch {
      // The in-memory tour still runs for this mount.
    }

    if (!authenticatedUser.profilePhoto) requestOnboardingStep("profile-photo");
    if (profilePendingCount > 0) requestOnboardingStep("settings");
    requestOnboardingStep("devotions");
    requestOnboardingStep("more");
  }, [
    authenticatedUser?.id,
    authenticatedUser?.profilePhoto,
    profilePendingCount,
  ]);

  useEffect(
    () => () => clearOnboardingTour(),
    [],
  );

  const dontRemindAgain = () => {
    try {
      window.localStorage.setItem(
        `must-aog-tour-suppressed:${authenticatedUser?.id || "guest"}`,
        "true",
      );
    } catch {
      // Ignore storage failures and suppress for this session.
    }
    setOnboardingSuppressed(true);
  };

  useEffect(
    () =>
      subscribeToOnboardingTour((activeStep) => {
        setTourStep(activeStep);
        setSettingsPromptOpen(activeStep === "settings");
      }),
    [],
  );
  const shortcuts = [
    {
      label: "Services",
      icon: CalendarDays,
      badge: services.length,
      color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
      action: () => navigate("Services"),
    },
    {
      label: "Updates",
      icon: Megaphone,
      badge: unreadCount,
      badgeLabel: "unread",
      color: "bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200",
      action: () =>
        currentRole === "secretary"
          ? routeTo("/secretary/notices")
          : navigate("Announcements"),
    },
    {
      label: "Devotions",
      icon: BookOpen,
      badge: devotionUnreadCount,
      color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
      action: () => {
        markDevotionRead();
        setActiveDevotion(todaysDevotionIndex());
        navigate("Devotions");
      },
    },
    {
      label: "Settings",
      icon: Settings,
      badge: profilePendingCount,
      badgeLabel: "to complete",
      color: "bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-200",
      action: () => {
        if (profilePendingCount > 0) {
          setSettingsPromptOpen(true);
          return;
        }
        routeTo(`${basePath}/settings`);
      },
    },
  ];

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  const currentDevotion = dailyDevotions[activeDevotion];

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 transition-colors duration-300 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header />

        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="status"
              className="fixed left-4 right-4 top-4 z-[100] sm:left-6 sm:right-6 lg:left-10 lg:right-10"
            >
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm ${
                  feedback.type === "error"
                    ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-200"
                    : "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-200"
                }`}
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="shrink-0" />
                  {feedback.message}
                </span>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="rounded-full p-1 opacity-75 hover:opacity-100"
                  aria-label="Dismiss message"
                >
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <AnimatePresence mode="wait">
            {/* HOME */}
            {activeTab === "Home" && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
                transition={pageTransition}
                className="space-y-8"
              >
                {/* PERSONAL GREETING */}
                <section className="ui-card rounded-[28px] border p-5 sm:p-6">
                  <div className="flex items-center gap-4">
                    <img
                      src={logo}
                      alt="MustAG Logo"
                      className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover shadow-sm dark:border-white/15 sm:h-14 sm:w-14"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
                        MustAG · On fire for Jesus
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                        {timeBasedGreeting()},
                      </p>
                      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                        {user.firstName}!
                      </h1>
                      <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                        Grow in faith, stay connected, and be part of what God is
                        doing in our community.
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <SectionHeading
                    title="Quick access"
                    subtitle="Services, updates, devotions, and settings"
                  />
                  <div className="grid grid-cols-4 gap-3 sm:flex sm:flex-wrap sm:items-start sm:gap-10 lg:gap-14">
                    {shortcuts.map((item) => (
                      <Shortcut
                        id={
                          item.label === "Settings"
                            ? "quick-settings"
                            : item.label === "Devotions"
                              ? "quick-devotions"
                              : item.label === "More"
                                ? "quick-more"
                                : undefined
                        }
                        key={item.label}
                        icon={item.icon}
                        label={item.label}
                        badge={item.badge}
                        badgeLabel={item.badgeLabel}
                        onClick={item.action}
                      />
                    ))}
                  </div>
                </section>

                <section>
                  <SectionHeading
                    title="Birthday celebrations"
                    subtitle="Celebrate members and prepare your own birthday post ahead of time"
                  />
                  <div className="mb-4 flex flex-wrap gap-2">
                    {authenticatedUser?.dateOfBirth && (
                      <button
                        type="button"
                        onClick={() =>
                          window.dispatchEvent(
                            new Event("mustag:open-birthday-modal"),
                          )
                        }
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-indigo-200 bg-white px-4 text-sm font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-transparent dark:text-indigo-200 dark:hover:bg-indigo-950/40"
                      >
                        Prepare birthday post
                      </button>
                    )}
                    {canManageContent && (
                      <button
                        type="button"
                        onClick={() => openBirthdayEditor()}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800"
                      >
                        <Plus size={16} />
                        Add birthday
                      </button>
                    )}
                  </div>
                  {activeBirthdays.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {activeBirthdays.map((birthday) => (
                        <BirthdayPostCard
                          key={birthday.id}
                          birthday={birthday}
                          likePending={pendingBirthdayLikes.has(birthday.id)}
                          onLike={toggleBirthdayLike}
                          onCommentCountChange={updateBirthdayCommentCount}
                          canManage={canManageContent}
                          canEdit={
                            String(birthday.memberId) ===
                            String(authenticatedUser?.id)
                          }
                          onEdit={(post) => openBirthdayEditor(post, "post")}
                          onRemove={(post) => removeBirthday(post, "post")}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="ui-card rounded-[24px] border p-5 text-sm text-slate-500 dark:text-slate-400">
                      No birthday celebrations are active today. Add your date of birth in Settings to take part.
                    </div>
                  )}
                  {birthdays.length > 0 && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {birthdays.map((birthday) => (
                        <BirthdayPostCard
                          key={birthday.id}
                          birthday={birthday}
                          legacyRecord
                          canManage={canManageContent}
                          onEdit={(post) => openBirthdayEditor(post, "record")}
                          onRemove={(post) => removeBirthday(post, "record")}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* UPCOMING SERVICES */}
                <section>
                  <SectionHeading
                    title="Coming up"
                    subtitle="Don't miss what is happening"
                  />
                  {loading ? (
                    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
                      {[0, 1, 2].map((item) => (
                        <div
                          key={item}
                          className="ui-card w-[min(78vw,280px)] shrink-0 overflow-hidden rounded-[26px] border p-4"
                        >
                          <div className="skeleton h-36 rounded-2xl" />
                          <div className="skeleton mt-4 h-4 w-2/3 rounded-md" />
                          <div className="skeleton mt-2 h-3.5 w-full rounded-md" />
                        </div>
                      ))}
                    </div>
                  ) : services.length > 0 ? (
                    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
                      {services.slice(0, 6).map((service) => (
                        <ServiceCard
                          key={service.id}
                          service={service}
                          registered={registered.has(service.id)}
                          checkInOpen={service.checkInOpen}
                          attended={attendedServices.has(String(service.id))}
                          attendancePending={pendingAttendance.has(String(service.id))}
                          onCheckIn={() => checkIn(service.id)}
                          liked={serviceEngagements[String(service.id)]?.liked ?? false}
                          likePending={pendingLikes.has(String(service.id))}
                          likeCount={serviceEngagements[String(service.id)]?.likeCount ?? 0}
                          commentCount={serviceEngagements[String(service.id)]?.commentCount ?? 0}
                          onRegister={() => toggleRegistration(service.id)}
                          onLike={() => toggleLike(service.id)}
                          onComments={() => setSelectedService(service)}
                          onShare={() => shareService(service)}
                          onOpen={() => setSelectedService(service)}
                          canManage={canManageContent}
                          onEdit={() => openServiceEditor(service)}
                          onDelete={() => removeService(service)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="ui-card rounded-[26px] border p-8 text-center">
                      <CalendarDays size={30} className="mx-auto text-indigo-400" />
                      <p className="mt-3 font-bold text-slate-900 dark:text-white">
                        No upcoming services yet
                      </p>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Check back later for new gatherings and events.
                      </p>
                    </div>
                  )}
                </section>
                <HomeBelowSections />
              </motion.div>
            )}

            {/* SERVICES */}
            {activeTab === "Services" && (
              <motion.section
                key="services"
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={pageTransition}
              >
                <SectionHeading
                  title="Church services"
                  subtitle={
                    query
                      ? `Showing ${filteredServices.length} result${filteredServices.length === 1 ? "" : "s"} for "${search}"`
                      : "Upcoming gatherings and events"
                  }
                  action={query ? "Clear search" : undefined}
                  onAction={query ? () => setSearch("") : undefined}
                />
                <label className="mb-4 block text-sm font-bold text-slate-700 dark:text-slate-200">
                  Search services
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search title, location, or details"
                    className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                  />
                </label>
                <div className="mb-4 flex gap-2">
                  {[
                    [false, "Upcoming"],
                    [true, "Archive"],
                  ].map(([isArchive, label]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setArchiveError("");
                        setServiceArchiveView(isArchive);
                      }}
                      aria-pressed={serviceArchiveView === isArchive}
                      className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                        serviceArchiveView === isArchive
                          ? "bg-indigo-700 text-white"
                          : "border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#14161f] dark:text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {serviceArchiveView ? (
                  canViewFullServiceArchive ? (
                    <ServiceArchive />
                  ) : (
                    <div className="space-y-4">
                      {archiveError && (
                        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                          {archiveError}
                        </p>
                      )}
                      {archiveLoading ? (
                        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                          Loading recent archived services…
                        </p>
                      ) : archivedServices.length === 0 ? (
                        <div className="ui-card rounded-[26px] border p-8 text-center">
                          <CalendarDays size={30} className="mx-auto text-indigo-400" />
                          <p className="mt-3 font-bold text-slate-900 dark:text-white">
                            No recent service check-ins
                          </p>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Archived services appear here while their five-day check-in window is open.
                          </p>
                        </div>
                      ) : (
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                          {archivedServices.map((service) => {
                            const attended = attendedServices.has(String(service.id));
                            const pending = pendingAttendance.has(String(service.id));
                            return (
                              <article
                                key={service.id}
                                className="ui-card rounded-[24px] border p-5"
                              >
                                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                  Archived service
                                </p>
                                <h3 className="mt-2 font-extrabold text-slate-900 dark:text-white">
                                  {service.title}
                                </h3>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                  {formatDate(service.date)}{service.time ? ` · ${service.time}` : ""}
                                </p>
                                <button
                                  type="button"
                                  disabled={attended || pending}
                                  onClick={() => checkIn(service.id)}
                                  className={`mt-4 w-full rounded-full px-4 py-2.5 text-sm font-bold disabled:cursor-default ${
                                    attended
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                      : "bg-indigo-700 text-white hover:bg-indigo-800"
                                  }`}
                                >
                                  {pending ? "Saving…" : attended ? "Attendance recorded" : "Check in"}
                                </button>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )
                ) : (
                  <>
                {canManageContent && (
                  <button
                    type="button"
                    onClick={() => openServiceEditor()}
                    className="mb-4 inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800"
                  >
                    <Plus size={16} />
                    Add service
                  </button>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredServices.map((service) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      registered={registered.has(service.id)}
                      checkInOpen={service.checkInOpen}
                      attended={attendedServices.has(String(service.id))}
                      attendancePending={pendingAttendance.has(String(service.id))}
                      onCheckIn={() => checkIn(service.id)}
                      liked={serviceEngagements[String(service.id)]?.liked ?? false}
                      likePending={pendingLikes.has(String(service.id))}
                      likeCount={serviceEngagements[String(service.id)]?.likeCount ?? 0}
                      commentCount={serviceEngagements[String(service.id)]?.commentCount ?? 0}
                      onRegister={() => toggleRegistration(service.id)}
                      onLike={() => toggleLike(service.id)}
                      onComments={() => setSelectedService(service)}
                      onShare={() => shareService(service)}
                      onOpen={() => setSelectedService(service)}
                      canManage={canManageContent}
                      onEdit={() => openServiceEditor(service)}
                      onDelete={() => removeService(service)}
                    />
                  ))}
                </div>

                {filteredServices.length === 0 && (
                  <div className="ui-card rounded-[28px] border p-10 text-center">
                    <CalendarDays size={32} className="mx-auto text-indigo-400" />
                    <p className="mt-3 font-bold text-slate-900 dark:text-white">
                      No matching services found
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Try another search term or check back soon.
                    </p>
                  </div>
                )}
                  </>
                )}
              </motion.section>
            )}

            {/* ANNOUNCEMENTS */}
            {activeTab === "Announcements" && (
              <motion.section
                key="announcements"
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={pageTransition}
                className="space-y-6"
              >
                <SectionHeading
                  title="Notifications"
                  subtitle="Announcements and updates from your church"
                />

                {convenerRegistrations.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
                      Activity registrations
                    </p>
                    {convenerRegistrations.map((registration) => (
                      <article
                        key={registration.id}
                        className="rounded-[24px] border border-indigo-100 bg-indigo-50/80 p-5 dark:border-indigo-800/50 dark:bg-indigo-950/40"
                      >
                        <p className="font-bold text-slate-900 dark:text-white">
                          {registration.memberName}
                        </p>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          Registered for{" "}
                          <span className="font-bold text-indigo-800 dark:text-indigo-200">
                            {registration.activityName}
                          </span>
                        </p>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          {new Date(registration.createdAt).toLocaleString()}
                        </p>
                      </article>
                    ))}
                  </div>
                )}

                {announcements.length > 0 && (
                  <div className="space-y-3">
                    {announcements.map((announcement) => (
                      <article
                        key={announcement.id}
                        className="ui-card rounded-[24px] border p-5"
                      >
                        <div className="flex items-start gap-3.5">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                            <Megaphone size={19} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 dark:text-white">
                              {announcement.title || "Church update"}
                            </h3>
                            {announcement.body && (
                              <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                {announcement.body}
                              </p>
                            )}
                            {announcement.createdAt && (
                              <p className="mt-2 text-xs text-slate-400">
                                {new Date(announcement.createdAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          {canManageAnnouncements && (
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  kind: "announcement",
                                  item: announcement,
                                })
                              }
                              aria-label={`Delete ${announcement.title || "announcement"}`}
                              className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </motion.section>
            )}

            {/* DEVOTIONS */}
            {activeTab === "Devotions" && (
              <motion.section
                key="devotions"
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={pageTransition}
                className="space-y-6"
              >
                <SectionHeading
                  title="Daily devotions"
                  subtitle="Pause, reflect, and pray with scripture"
                  action="Back home"
                  onAction={() => navigate("Home")}
                />

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {dailyDevotions.map((item, index) => (
                    <button
                      key={item.reference}
                      type="button"
                      onClick={() => setActiveDevotion(index)}
                      className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                        activeDevotion === index
                          ? "bg-indigo-700 text-white shadow-sm dark:bg-indigo-600"
                          : "border border-[#e5e7eb] bg-white text-slate-600 hover:bg-[#f3f4f6] dark:border-white/10 dark:bg-[#14161f] dark:text-slate-300 dark:hover:bg-white/10"
                      }`}
                    >
                      {item.theme}
                    </button>
                  ))}
                </div>

                <article className="ui-card overflow-hidden rounded-[28px] border">
                  <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white sm:p-8">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-100">
                      <BookOpen size={13} />
                      {currentDevotion.reference}
                    </span>
                    <h3 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                      {currentDevotion.title}
                    </h3>
                    <blockquote className="mt-4 flex gap-3 rounded-2xl bg-white/10 p-4 text-sm leading-relaxed text-indigo-50 backdrop-blur sm:text-base">
                      <Quote size={18} className="mt-0.5 shrink-0 text-indigo-200" />
                      <span>&ldquo;{currentDevotion.excerpt}&rdquo;</span>
                    </blockquote>
                  </div>

                  <div className="space-y-6 p-6 sm:p-8">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
                        Reflection
                      </p>
                      <p className="mt-2 max-w-[65ch] text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
                        {currentDevotion.reflection}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/10">
                      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">
                        <Heart size={14} />
                        Prayer focus
                      </p>
                      <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                        {currentDevotion.prayer}
                      </p>
                    </div>

                    <a
                      href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(currentDevotion.reference)}&version=KJV`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white transition hover:bg-indigo-800"
                    >
                      Read & reflect
                      <ArrowRight size={16} />
                    </a>
                  </div>
                </article>
              </motion.section>
            )}
          </AnimatePresence>
        </main>
      </div>

      <Navibar />
      <BirthdayModal />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteSaving) setDeleteTarget(null);
        }}
        title="Confirm removal"
      >
        {deleteTarget && (
          <div>
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100">
              <AlertTriangle size={20} className="mt-0.5 shrink-0" />
              <p className="text-sm leading-relaxed">
                Remove{" "}
                <strong>
                  {deleteTarget.kind === "service"
                    ? deleteTarget.item.title
                    : deleteTarget.kind === "post"
                      ? deleteTarget.item.memberName
                      : deleteTarget.kind === "announcement"
                        ? deleteTarget.item.title || "this notification"
                        : deleteTarget.item.title}
                </strong>
                ? This cannot be undone.
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleteSaving}
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSaving}
                onClick={confirmDelete}
                className="h-10 rounded-full bg-rose-600 px-4 text-sm font-bold text-white disabled:opacity-50"
              >
                {deleteSaving ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={serviceEditorOpen}
        onClose={() => setServiceEditorOpen(false)}
        title={serviceEditingId ? "Edit service" : "Create service"}
      >
        <form onSubmit={saveService} className="space-y-4">
          <label className="block text-sm font-semibold">
            Service title
            <input
              autoFocus
              data-autofocus
              required
              maxLength={160}
              value={serviceForm.title}
              onChange={(event) =>
                setServiceForm((current) => ({ ...current, title: event.target.value }))
              }
              className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">
              Date
              <input
                type="date"
                required
                value={serviceForm.date}
                onChange={(event) =>
                  setServiceForm((current) => ({ ...current, date: event.target.value }))
                }
                className="ui-input mt-1.5 w-full px-3 py-3 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold">
              Time
              <input
                type="time"
                value={serviceForm.time}
                onChange={(event) =>
                  setServiceForm((current) => ({ ...current, time: event.target.value }))
                }
                className="ui-input mt-1.5 w-full px-3 py-3 text-sm"
              />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Location
            <input
              maxLength={180}
              value={serviceForm.location}
              onChange={(event) =>
                setServiceForm((current) => ({ ...current, location: event.target.value }))
              }
              className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
            />
          </label>
          <label className="block text-sm font-semibold">
            Convener <span className="text-rose-600">*</span>
            <select
              required
              value={serviceForm.convenerId}
              onChange={(event) => {
                const selected = convenerUsers.find(
                  (person) => String(person.id) === event.target.value,
                );
                setServiceForm((current) => ({
                  ...current,
                  convenerId: event.target.value,
                  convenerName: selected?.fullName || "",
                }));
              }}
              className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
            >
              <option value="">Select a convener</option>
              {convenerUsers.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Description
            <textarea
              rows={3}
              maxLength={2000}
              value={serviceForm.description}
              onChange={(event) =>
                setServiceForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
            />
          </label>
          <label className="block text-sm font-semibold">
            Poster (optional, max {MAX_PHOTO_UPLOAD_LABEL})
            <input
              type="file"
              accept="image/*"
              onChange={uploadServicePoster}
              className="mt-1.5 block w-full text-sm"
            />
          </label>
          {serviceForm.poster && (
            <div className="flex items-center justify-between gap-3">
              <img
                src={serviceForm.poster}
                alt="Service poster preview"
                className="h-20 rounded-xl object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  setServiceForm((current) => ({ ...current, poster: "" }))
                }
                className="text-sm font-bold text-rose-600"
              >
                Remove poster
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={serviceSaving}
            className="h-11 w-full rounded-full bg-indigo-700 text-sm font-bold text-white disabled:opacity-50"
          >
            {serviceSaving ? "Saving..." : serviceEditingId ? "Save changes" : "Create service"}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(birthdayEditor)}
        onClose={() => setBirthdayEditor(null)}
        title={
          birthdayEditor?.kind === "post"
            ? "Edit birthday post"
            : birthdayEditor?.id
              ? "Edit birthday"
              : "Add birthday"
        }
      >
        {birthdayEditor && (
          <form onSubmit={saveBirthday} className="space-y-4">
            {birthdayEditor.kind !== "post" && (
              <label className="block text-sm font-semibold">
                Birthday person's name
                <input
                  autoFocus
                  data-autofocus
                  required
                  maxLength={160}
                  value={birthdayEditor.title}
                  onChange={(event) =>
                    setBirthdayEditor((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                />
              </label>
            )}
            <label className="block text-sm font-semibold">
              Birthday message
              <textarea
                autoFocus={birthdayEditor.kind === "post"}
                data-autofocus={birthdayEditor.kind === "post" ? "" : undefined}
                required
                rows={4}
                maxLength={birthdayEditor.kind === "post" ? 280 : 1000}
                value={birthdayEditor.body}
                onChange={(event) =>
                  setBirthdayEditor((current) => ({
                    ...current,
                    body: event.target.value,
                  }))
                }
                className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold">
              Birthday poster (optional, max {MAX_PHOTO_UPLOAD_LABEL})
              <input
                type="file"
                accept="image/*"
                onChange={uploadBirthdayPoster}
                className="mt-1.5 block w-full text-sm"
              />
            </label>
            {birthdayEditor.poster && (
              <div className="flex items-center justify-between gap-3">
                <img
                  src={birthdayEditor.poster}
                  alt="Birthday poster preview"
                  className="h-20 rounded-xl object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setBirthdayEditor((current) => ({ ...current, poster: "" }))
                  }
                  className="text-sm font-bold text-rose-600"
                >
                  Remove poster
                </button>
              </div>
            )}
            <button
              type="submit"
              disabled={birthdaySaving}
              className="h-11 w-full rounded-full bg-indigo-700 text-sm font-bold text-white disabled:opacity-50"
            >
              {birthdaySaving ? "Saving..." : "Save birthday"}
            </button>
          </form>
        )}
      </Modal>

      <OnboardingCoachmark
        open={settingsPromptOpen}
        targetId="quick-settings"
        title="Complete your profile"
        step={2}
        total={4}
        onDontRemind={dontRemindAgain}
        onDismiss={() => {
          setSettingsPromptOpen(false);
          completeOnboardingStep("settings");
        }}
      >
        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          Finish your profile so we can connect you to your department, cell, and
          community. You can update these details now or come back later.
        </p>
        <div className="mt-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
          <p className="font-bold">
            {profileProgress.completedSteps} of {profileProgress.totalSteps} profile
            steps complete
          </p>
          <p className="mt-1 text-xs opacity-80">
            Add your phone number, departments, cell, and other details from Settings.
          </p>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setSettingsPromptOpen(false);
              const firstField = getFirstIncompleteProfileField(authenticatedUser);
              routeTo(
                firstField
                  ? `${basePath}/settings?step=${encodeURIComponent(firstField)}`
                  : `${basePath}/settings`,
              );
            }}
            className="h-11 flex-1 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800"
          >
            Complete profile
          </button>
          <button
            type="button"
            onClick={() => setSettingsPromptOpen(false)}
            className="h-11 flex-1 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 dark:border-white/10 dark:text-slate-200"
          >
            Maybe later
          </button>
        </div>
      </OnboardingCoachmark>

      <OnboardingCoachmark
        open={tourStep === "devotions"}
        targetId="quick-devotions"
        title="Start with today’s devotion"
        step={3}
        total={4}
        onDontRemind={dontRemindAgain}
        onDismiss={() => completeOnboardingStep("devotions")}
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Tap Devotions to open today’s scripture, reflection, and prayer focus.
        </p>
      </OnboardingCoachmark>

      <OnboardingCoachmark
        open={tourStep === "more"}
        targetId="quick-more"
        title="Find your tools and support"
        step={4}
        total={4}
        onDontRemind={dontRemindAgain}
        onDismiss={() => completeOnboardingStep("more")}
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Open More for downloads, help, feedback, notebook, and community tools.
        </p>
      </OnboardingCoachmark>

      {/* SERVICE DETAILS MODAL */}
      <AnimatePresence>
        {selectedService && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0c0d12]/60 backdrop-blur-sm sm:items-center sm:p-5">
            <motion.button
              type="button"
              aria-label="Close service details"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedService(null)}
              className="absolute inset-0"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedService.title}
              initial={{ y: 80, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[30px] border border-[#e5e7eb] bg-white shadow-2xl dark:border-white/10 dark:bg-[#14161f] sm:rounded-[30px]"
            >
              <div className="relative h-52 bg-indigo-100 dark:bg-slate-800">
                {selectedService.poster ? (
                  <img
                    src={selectedService.poster}
                    alt={selectedService.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-800 to-indigo-950">
                    {selectedService.isLiveService ? (
                      <Radio size={45} className="text-white" />
                    ) : (
                      <CalendarDays size={45} className="text-white" />
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => shareService(selectedService)}
                  className="absolute right-16 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur transition hover:bg-white"
                  aria-label={`Share ${selectedService.title}`}
                >
                  <Share2 size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur transition hover:bg-white"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {selectedService.isLiveService
                    ? "Live service"
                    : selectedService.category || "Church event"}
                </span>

                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {selectedService.title}
                </h2>

                {selectedService.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {selectedService.description}
                  </p>
                )}

                <div className="mt-5 space-y-3 rounded-2xl border border-[#e5e7eb]/70 bg-[#f8f9fb] p-4 text-sm text-slate-700 dark:border-white/[0.08] dark:bg-slate-900/70 dark:text-slate-200">
                  <p className="flex items-center gap-3">
                    <CalendarDays size={17} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
                    {formatDate(selectedService.date)}
                  </p>

                  <p className="flex items-center gap-3">
                    <Clock3 size={17} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
                    {selectedService.time || "Time TBD"}
                  </p>

                  <p className="flex items-center gap-3">
                    <MapPin size={17} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
                    {selectedService.location || selectedService.venue || "Location TBD"}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => void toggleLike(selectedService.id)}
                    disabled={pendingLikes.has(String(selectedService.id))}
                    aria-pressed={serviceEngagements[String(selectedService.id)]?.liked ?? false}
                    className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition disabled:opacity-50 ${
                      serviceEngagements[String(selectedService.id)]?.liked
                        ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-300"
                    }`}
                  >
                    <Heart
                      size={17}
                      fill={
                        serviceEngagements[String(selectedService.id)]?.liked
                          ? "currentColor"
                          : "none"
                      }
                    />
                    {serviceEngagements[String(selectedService.id)]?.likeCount ?? 0} Like
                  </button>
                  <span className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-100 px-4 text-sm font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                    <MessageCircle size={17} />
                    {serviceEngagements[String(selectedService.id)]?.commentCount ?? 0} Comments
                  </span>
                </div>

                <section className="mt-6">
                  {!selectedService.isLiveService && (
                    <button
                      type="button"
                      onClick={() => void toggleRegistration(selectedService.id)}
                      className={`mb-4 h-12 w-full rounded-full text-sm font-extrabold transition ${
                        registered.has(selectedService.id)
                          ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-200"
                          : "bg-indigo-700 text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                      }`}
                    >
                      {registered.has(selectedService.id)
                        ? "Cancel registration"
                        : "Register for an activity"}
                    </button>
                  )}
                  <h3 className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
                    <MessageCircle size={18} />
                    Comments ({serviceEngagements[String(selectedService.id)]?.commentCount ?? 0})
                  </h3>

                  <form onSubmit={submitServiceComment} className="mt-3">
                    <label className="sr-only" htmlFor="service-comment">
                      Add a comment
                    </label>
                    <textarea
                      id="service-comment"
                      value={commentDraft}
                      onChange={(event) => setCommentDraft(event.target.value)}
                      maxLength={1000}
                      rows={3}
                      placeholder="Share a comment about this service..."
                      className="ui-input w-full resize-y px-4 py-3 text-sm"
                    />
                    <div className="mt-2 flex justify-end">
                      <button
                        type="submit"
                        disabled={!commentDraft.trim() || commentSubmitting}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Send size={15} />
                        {commentSubmitting ? "Posting..." : "Post comment"}
                      </button>
                    </div>
                  </form>

                  <div className="mt-4 space-y-3">
                    {commentsLoading ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Loading comments...
                      </p>
                    ) : serviceComments.length > 0 ? (
                      serviceComments.map((comment) => (
                        <article
                          key={comment.id}
                          className="rounded-2xl bg-[#f8f9fb] p-3.5 dark:bg-slate-900/70"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {comment.memberName}
                            </p>
                            <time className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </time>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {comment.body}
                          </p>
                        </article>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No comments yet. Start the conversation.
                      </p>
                    )}
                  </div>
                </section>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {registrationService && (
          <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#0c0d12]/60 p-0 backdrop-blur-sm sm:items-center sm:p-5">
            <motion.button
              type="button"
              aria-label="Close activity registration"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRegistrationService(null)}
              className="absolute inset-0"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="activity-registration-title"
              initial={{ y: 80, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[30px] border border-[#e5e7eb] bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#14161f] sm:rounded-[30px]"
            >
              <button
                type="button"
                onClick={() => setRegistrationService(null)}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                aria-label="Close"
              >
                <X size={20} />
              </button>

              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Activity showcase
              </p>
              <h2
                id="activity-registration-title"
                className="mt-2 pr-10 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
              >
                Register for {registrationService.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Enter the name you want displayed and the activity you plan to showcase during this service.
              </p>

              <form onSubmit={submitActivityRegistration} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="registration-username"
                    className="text-sm font-bold text-slate-700 dark:text-slate-200"
                  >
                    Username
                  </label>
                  <input
                    id="registration-username"
                    value={registrationUsername}
                    onChange={(event) => setRegistrationUsername(event.target.value)}
                    maxLength={120}
                    required
                    autoComplete="name"
                    className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="registration-activity"
                    className="text-sm font-bold text-slate-700 dark:text-slate-200"
                  >
                    Activity to showcase
                  </label>
                  <input
                    id="registration-activity"
                    value={registrationActivity}
                    onChange={(event) => setRegistrationActivity(event.target.value)}
                    maxLength={150}
                    required
                    placeholder="e.g. spoken word, dance, drama"
                    className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRegistrationService(null)}
                    className="h-12 flex-1 rounded-full border border-[#e5e7eb] text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={registrationSubmitting}
                    className="h-12 flex-1 rounded-full bg-indigo-700 text-sm font-extrabold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    {registrationSubmitting ? "Registering..." : "Confirm registration"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sharingService && (
          <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0c0d12]/60 p-0 backdrop-blur-sm sm:items-center sm:p-5">
            <motion.button
              type="button"
              aria-label="Close sharing options"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSharingService(null)}
              className="absolute inset-0"
            />
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-service-title"
              initial={{ y: 80, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[30px] border border-[#e5e7eb] bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#14161f] sm:rounded-[30px]"
            >
              <button
                type="button"
                onClick={() => setSharingService(null)}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                aria-label="Close"
              >
                <X size={20} />
              </button>
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Share service
              </p>
              <h2
                id="share-service-title"
                className="mt-2 pr-10 text-2xl font-extrabold text-slate-900 dark:text-white"
              >
                {sharingService.title}
              </h2>
              {sharingService.poster && (
                <div className="mt-4 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-900">
                  <img
                    src={sharingService.poster}
                    alt={`${sharingService.title} poster`}
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              )}
              {sharePreparing && (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Preparing poster...
                </p>
              )}
              {sharePosterError && (
                <p role="status" className="mt-3 text-sm text-rose-600 dark:text-rose-300">
                  Poster could not be prepared for direct sharing. You can still download it or share the service link.
                </p>
              )}

              {Capacitor.isNativePlatform() ? (
                <button
                  type="button"
                  onClick={() => shareServiceNatively(sharingService)}
                  disabled={sharePreparing}
                  className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                >
                  <Share2 size={17} />
                  {sharingService.poster ? "Share poster" : "Share service"}
                </button>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {sharingService.poster && (
                    <>
                      <button
                        type="button"
                        onClick={copyPoster}
                        disabled={sharePreparing}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-indigo-700 px-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                      >
                        <Share2 size={16} />
                        Copy poster
                      </button>
                      <button
                        type="button"
                        onClick={downloadPoster}
                        disabled={sharePreparing}
                        className="h-11 rounded-full border border-indigo-200 px-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                      >
                        Download poster
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={copyServiceLink}
                    className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#e5e7eb] px-3 text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    Copy service link
                  </button>
                </div>
              )}

              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Share poster directly
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${sharingText}\n${sharingUrl?.toString() || ""}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedSharingUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  Facebook
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodedSharingUrl}&text=${encodedSharingText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  Telegram
                </a>
                <button
                  type="button"
                  onClick={() => void shareToPosterNetwork("https://www.instagram.com/")}
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  Instagram
                </button>
                <button
                  type="button"
                  onClick={() => void shareToPosterNetwork("https://www.tiktok.com/")}
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  TikTok
                </button>
                <button
                  type="button"
                  onClick={() => void shareServiceMore()}
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  More
                </button>
                <a
                  href={`mailto:?subject=${encodeURIComponent(sharingService.title)}&body=${encodeURIComponent(`${sharingText}\n${sharingUrl?.toString() || ""}`)}`}
                  className="rounded-full border border-[#e5e7eb] px-4 py-2.5 text-center text-sm font-bold text-slate-700 hover:bg-[#f8f9fb] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  Email
                </a>
              </div>

            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
