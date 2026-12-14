import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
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

// ONE notification list for every role page (student, company, mentor, coordinator Notifications pages):
//   export default function Notifications() { return (<><PageHeader title="Notifications" /><NotificationList /></>); }
// Backend list shape: { items:[{ id or _id, message, type, link, isRead, sentOn }], page, limit, total }
export default function NotificationList() {
  const navigate = useNavigate();
  const toast = useToast();
  const pg = usePagination(15);
  const { data, loading, error, reload } = useFetch(() => notificationService.listNotifications({ page: pg.page, limit: pg.limit }), [pg.page]);

  const open = async (n) => {
    try {
      if (!n.isRead) await notificationService.markNotificationRead(idOf(n));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    if (n.link) navigate(n.link); else reload();
  };
  const markAll = async () => {
    try { await notificationService.markAllNotificationsRead(); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <Card title="Your notifications" actions={<Button size="sm" variant="secondary" icon={CheckCheck} onClick={markAll}>Mark all read</Button>}>
      <DataState loading={loading} error={error} onRetry={reload} empty={asItems(data).length === 0} emptyTitle="No notifications yet" emptyText="You will see updates about your OJT here.">
        <ul className="m-0 list-none p-0">
          {asItems(data).map((n) => (
            <li key={idOf(n)} className="border-b border-line last:border-b-0">
              <button type="button" onClick={() => open(n)} className="flex w-full items-start gap-3 px-1 py-3 text-left hover:bg-surface-alt">
                <span className={cn("mt-0.5 grid h-9 w-9 flex-none place-items-center rounded-md", n.isRead ? "bg-neutral-bg text-neutral-text" : "bg-portal-card text-white")}><Bell size={18} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm text-heading", !n.isRead && "font-bold")}>{n.message}</span>
                  <span className="block text-caption text-muted">{formatTimestampIST(n.sentOn)}</span>
                </span>
                {!n.isRead && <span className="mt-2 h-2.5 w-2.5 flex-none rounded-full bg-brand-500" aria-label="Unread" />}
              </button>
            </li>
          ))}
        </ul>
        <Pagination page={data?.page} limit={data?.limit} total={data?.total} onChange={pg.setPage} />
      </DataState>
    </Card>
  );
}
