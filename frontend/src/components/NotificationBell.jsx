import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import useUnreadNotifications from "../hooks/useUnreadNotifications.js";

export default function NotificationBell({
  className = "",
  href = "/member/notifications",
}) {
  const navigate = useNavigate();
  const { unreadCount, markRead } = useUnreadNotifications();

  const openNotifications = () => {
    markRead();
    navigate(href);
  };

  return (
    <button
      type="button"
      onClick={openNotifications}
      className={`relative rounded-full p-2.5 text-slate-600 hover:bg-[#f0effa] dark:text-slate-300 dark:hover:bg-slate-800 ${className}`}
      aria-label={`${unreadCount} unread notifications`}
    >
      <Bell size={20} />
      {unreadCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-slate-950">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}
