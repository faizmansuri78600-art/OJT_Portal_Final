
import {
  NotificationList,
  PageHeader,
} from "../../components/common/index.js";

export default function Notifications() {
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Notifications"
        subtitle="Stay updated with the latest OJT announcements, updates and activities."
      />

      <NotificationList role="student" />
    </div>
  );
}
