
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { asItems } from "../../utils/data.js";
import * as notificationService from "../../services/notificationService.js";

// Bell with unread notification count
export default function NotificationBell({ to, onDark = false }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let alive = true;

    notificationService
      .listNotifications({ page: 1, limit: 50 })
      .then((data) => {
        if (alive) {
          const notifications = asItems(data);

          const unreadCount = notifications.filter(
            (notification) => !notification.isRead
          ).length;

          setUnread(unreadCount);
        }
      })
      .catch(() => {
        if (alive) {
          setUnread(0);
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  return (
    <Link
      to={to}
      className={
        onDark
          ? "chrome-btn relative"
          : "btn-icon relative"
      }
      aria-label={
        unread > 0
          ? `Notifications, ${unread} unread`
          : "Notifications"
      }
    >
      <Bell size={20} aria-hidden="true" />

      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger-solid px-1 text-[10px] font-bold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
