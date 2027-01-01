import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import {
  Heart,
  MessageCircle,
  Pencil,
  Send,
  Share2,
  Trash2,
} from "lucide-react";
import {
  createBirthdayRecordComment,
  createBirthdayPostComment,
  getBirthdayRecordComments,
  getBirthdayRecordEngagement,
  getBirthdayPostComments,
  setBirthdayRecordLike,
} from "../lib/authApi.js";

export default function BirthdayPostCard({
  birthday,
  likePending,
  onLike,
  onCommentCountChange,
  canManage = false,
  canEdit = false,
  onEdit,
  onRemove,
  legacyRecord = false,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [engagement, setEngagement] = useState({
    liked: false,
    likeCount: 0,
    commentCount: 0,
  });
  const [recordLikePending, setRecordLikePending] = useState(false);
  const memberName = birthday.memberName || birthday.title;
  const caption = birthday.caption || birthday.body || "";
  const photo = birthday.photo || birthday.poster;
  const liked = legacyRecord ? engagement.liked : birthday.liked;
  const likeCount = legacyRecord ? engagement.likeCount : birthday.likeCount;
  const commentCount = legacyRecord
    ? engagement.commentCount
    : birthday.commentCount;
  const shareUrl = new URL(window.location.pathname, window.location.origin);
  shareUrl.searchParams.set(legacyRecord ? "birthdayRecord" : "birthday", birthday.id);
  const encodedUrl = encodeURIComponent(shareUrl.toString());
  const encodedText = encodeURIComponent(
    `${memberName}'s birthday: ${caption}`,
  );

  useEffect(() => {
    if (!legacyRecord) return undefined;
    let active = true;
    getBirthdayRecordEngagement([birthday.id])
      .then((items) => {
        if (active && items[0]) setEngagement(items[0]);
      })
      .catch((error) => {
        if (active) setFeedback(error.message);
      });
    return () => {
      active = false;
    };
  }, [birthday.id, legacyRecord]);

  useEffect(() => {
    if (!commentsOpen) return undefined;
    let active = true;
    const loadComments = legacyRecord
      ? getBirthdayRecordComments(birthday.id)
      : getBirthdayPostComments(birthday.id);
    loadComments
      .then((items) => {
        if (active) setComments(Array.isArray(items) ? items : []);
      })
      .catch((error) => {
        if (active) setFeedback(error.message);
      })
      .finally(() => {
        if (active) setLoadingComments(false);
      });
    return () => {
      active = false;
    };
  }, [birthday.id, commentsOpen, legacyRecord]);

  const toggleLike = async () => {
    if (!legacyRecord) {
      onLike(birthday);
      return;
    }
    if (recordLikePending) return;
    setRecordLikePending(true);
    try {
      const summary = await setBirthdayRecordLike(birthday.id, !liked);
      setEngagement((current) => ({ ...current, ...summary }));
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setRecordLikePending(false);
    }
  };

  const postComment = async (event) => {
    event.preventDefault();
    const body = comment.trim();
    if (!body || submittingComment) return;
    setSubmittingComment(true);
    setFeedback("");
    try {
      const created = legacyRecord
        ? await createBirthdayRecordComment(birthday.id, body)
        : await createBirthdayPostComment(birthday.id, body);
      setComments((current) => [created, ...current]);
      setComment("");
      if (legacyRecord) {
        setEngagement((current) => ({
          ...current,
          commentCount: current.commentCount + 1,
        }));
      } else {
        onCommentCountChange(birthday.id, birthday.commentCount + 1);
      }
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setSubmittingComment(false);
    }
  };

  const toggleComments = () => {
    const opening = !commentsOpen;
    setCommentsOpen(opening);
    if (opening) setLoadingComments(true);
  };

  const shareNatively = async () => {
    try {
      const shareData = {
        title: `Birthday: ${memberName}`,
        text: caption,
        url: shareUrl.toString(),
        dialogTitle: `Celebrate ${memberName}`,
      };
      if (photo) {
        const response = await fetch(photo);
        if (!response.ok) throw new Error("The birthday poster could not be loaded.");
        const blob = await response.blob();
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = () => reject(new Error("The birthday poster could not be prepared."));
          reader.readAsDataURL(blob);
        });
        const extension = blob.type.split("/")[1]?.split(";")[0] || "jpg";
        const path = `birthday-${birthday.id}.${extension}`;
        const saved = await Filesystem.writeFile({
          path,
          data: base64,
          directory: Directory.Cache,
        });
        shareData.files = [saved.uri];
      }
      await Share.share(shareData);
    } catch (error) {
      setFeedback(error.message || "Could not open the share sheet.");
    }
  };

  const shareMore = async () => {
    const link = shareUrl.toString();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Birthday: ${memberName}`,
          text: caption,
          url: link,
        });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    await copyLink();
  };

  const openPosterNetwork = (label, url) => {
    setFeedback(
      photo
        ? `Opening ${label}. Download the photo to attach it to your post.`
        : `Opening ${label} to share this birthday message.`,
    );
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const copyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl.toString());
      } else {
        const input = document.createElement("textarea");
        input.value = shareUrl.toString();
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard access is unavailable.");
      }
      setFeedback("Birthday link copied.");
    } catch (error) {
      setFeedback(error.message);
    }
  };

  return (
    <article
      id={`birthday-${birthday.id}`}
      className="overflow-hidden ui-card rounded-[26px] border"
    >
      {photo && (
        <img
          src={photo}
          alt={`${memberName}'s birthday`}
          className="max-h-[420px] w-full object-cover"
        />
      )}
      <div className="p-5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          Birthday celebration
        </p>
        <h3 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
          {memberName}
        </h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {caption}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={toggleLike}
            disabled={legacyRecord ? recordLikePending : likePending}
            aria-pressed={liked}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold disabled:opacity-50 ${
              liked
                ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            }`}
          >
            <Heart size={16} fill={liked ? "currentColor" : "none"} />
            {likeCount}
          </button>
          <button
            type="button"
            onClick={toggleComments}
            aria-expanded={commentsOpen}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <MessageCircle size={16} />
            {commentCount}
          </button>
          {Capacitor.isNativePlatform() ? (
            <button
              type="button"
              onClick={shareNatively}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <Share2 size={16} />
              Share
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShareOpen((open) => !open)}
              aria-expanded={shareOpen}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <Share2 size={16} />
              Share
            </button>
          )}
          {(canManage || (canEdit && !legacyRecord)) && (
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(birthday)}
                aria-label={`Edit ${memberName}'s birthday post`}
                className="flex h-9 w-9 items-center justify-center rounded-full text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
              >
                <Pencil size={16} />
              </button>
              {canManage && (
                <button
                  type="button"
                  onClick={() => onRemove(birthday)}
                  aria-label={`Remove ${memberName}'s birthday post`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )}
        </div>

        {shareOpen && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-900/70">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${memberName}'s birthday: ${caption}\n${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-bold dark:border-white/10"
            >
              WhatsApp
            </a>
            <a
              href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-bold dark:border-white/10"
            >
              Telegram
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-bold dark:border-white/10"
            >
              Facebook
            </a>
            <button
              type="button"
              onClick={() => openPosterNetwork("Instagram", "https://www.instagram.com/")}
              className="rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-bold dark:border-white/10"
            >
              Instagram
            </button>
            <button
              type="button"
              onClick={() => openPosterNetwork("TikTok", "https://www.tiktok.com/")}
              className="rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-bold dark:border-white/10"
            >
              TikTok
            </button>
            <button
              type="button"
              onClick={() => void shareMore()}
              className="rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-bold dark:border-white/10"
            >
              More
            </button>
            <button
              type="button"
              onClick={copyLink}
              className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold dark:border-white/10"
            >
              Copy link
            </button>
            {photo && (
              <a
                href={photo}
                download={`${memberName}-birthday`}
                className="col-span-2 rounded-full border border-indigo-200 px-3 py-2 text-center text-xs font-bold text-indigo-700 dark:border-indigo-800 dark:text-indigo-300"
              >
                Download photo to attach in an app
              </a>
            )}
          </div>
        )}

        {commentsOpen && (
          <section className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <form onSubmit={postComment} className="flex items-end gap-2">
              <label className="sr-only" htmlFor={`birthday-comment-${birthday.id}`}>
                Add a birthday comment
              </label>
              <textarea
                id={`birthday-comment-${birthday.id}`}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={1000}
                rows={2}
                placeholder="Write a birthday message..."
                className="ui-input min-w-0 flex-1 resize-y px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                aria-label="Post birthday comment"
                disabled={!comment.trim() || submittingComment}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-white disabled:opacity-50"
              >
                <Send size={16} />
              </button>
            </form>
            {feedback && (
              <p role="status" className="mt-2 text-xs text-slate-500">
                {feedback}
              </p>
            )}
            <div className="mt-3 space-y-2">
              {loadingComments ? (
                <p className="text-xs text-slate-500">Loading comments...</p>
              ) : comments.map((item) => (
                <div key={item.id} className="rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-slate-900/70">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {item.memberName}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                    {item.body}
                  </p>
                </div>
              ))}
              {!loadingComments && comments.length === 0 && (
                <p className="text-xs text-slate-500">No comments yet.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
