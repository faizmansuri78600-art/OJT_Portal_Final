
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  BriefcaseBusiness,
  Users,
  CalendarDays,
  Award,
  Info,
} from "lucide-react";

import Card from "./Card.jsx";
import Button from "./Button.jsx";
import DataState from "./StateBox.jsx";
import Pagination from "./Pagination.jsx";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import * as notificationService from "../../services/notificationService.js";
import { formatTimestampIST } from "../../utils/formatDate.js";
import { cn } from "../../utils/cn.js";
import { idOf, asItems } from "../../utils/data.js";
import { useToast } from "./Toast.jsx";
import { getErrorMessage } from "../../services/api.js";

export default function NotificationList() {
  const navigate = useNavigate();
  const toast = useToast();
  const pg = usePagination(15);

  const [filter, setFilter] = useState("All");

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () =>
      notificationService.listNotifications({
        page: pg.page,
        limit: pg.limit,
      }),
    [pg.page]
  );

  const notifications = asItems(data);

  // Filter the notifications currently loaded from the backend.
  const filteredNotifications = notifications.filter((n) => {
    if (filter === "Unread") return !n.isRead;
    if (filter === "Read") return n.isRead;
    return true;
  });

  const open = async (n) => {
    try {
      if (!n.isRead) {
        await notificationService.markNotificationRead(idOf(n));
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }

    if (n.link) {
      navigate(n.link);
    } else {
      reload();
    }
  };

  const markAll = async () => {
    try {
      await notificationService.markAllNotificationsRead();
      toast.success("All notifications marked as read");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const getNotificationIcon = (type = "") => {
    const value = String(type).toLowerCase();

    if (value.includes("application")) return BriefcaseBusiness;
    if (value.includes("student")) return Users;
    if (value.includes("attendance")) return CalendarDays;
    if (value.includes("certificate")) return Award;
    if (value.includes("approval")) return CheckCheck;

    return Info;
  };

  const tabs = ["All", "Unread", "Read"];

  return (
    <Card>
      {/* FILTERS AND MARK ALL */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={cn(
                "rounded-lg border px-6 py-2.5 text-sm font-semibold transition-colors",
                filter === tab
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-line bg-surface text-body hover:bg-surface-alt"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <Button
          size="sm"
          variant="secondary"
          icon={CheckCheck}
          onClick={markAll}
          disabled={!notifications.some((n) => !n.isRead)}
        >
          Mark all as read
        </Button>
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={notifications.length === 0}
        emptyTitle="No notifications yet"
        emptyText="You will see updates about your OJT here."
      >
        {/* NOTIFICATION LIST */}
        <div className="space-y-2">
          {filteredNotifications.length === 0 ? (
            <div className="rounded-xl border border-line p-8 text-center">
              <Bell size={28} className="mx-auto mb-2 text-muted" />
              <p className="m-0 text-sm text-muted">
                No {filter.toLowerCase()} notifications.
              </p>
            </div>
          ) : (
            filteredNotifications.map((n) => {
              const Icon = getNotificationIcon(n.type);

              return (
                <button
                  key={idOf(n)}
                  type="button"
                  onClick={() => open(n)}
                  className={cn(
                    "flex w-full items-center gap-4 rounded-xl border border-line px-4 py-4 text-left transition-colors hover:bg-surface-alt",
                    !n.isRead && "bg-surface-alt"
                  )}
                >
                  {/* ICON */}
                  <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-surface text-link">
                    <Icon size={23} />
                  </span>

                  {/* MESSAGE */}
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-sm text-heading",
                        !n.isRead && "font-bold"
                      )}
                    >
                      {n.message}
                    </span>
                  </span>

                  {/* TIME AND UNREAD INDICATOR */}
                  <span className="flex flex-none items-center gap-4">
                    <span className="text-xs text-muted">
                      {formatTimestampIST(n.sentOn)}
                    </span>

                    {!n.isRead && (
                      <span
                        className="h-2.5 w-2.5 rounded-full bg-primary"
                        aria-label="Unread"
                      />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-4">
          <Pagination
            page={data?.page}
            limit={data?.limit}
            total={data?.total}
            onChange={pg.setPage}
          />
        </div>
      </DataState>
    </Card>
  );
}
