import { NotificationList, PageHeader } from "../../components/common";

// OWNER: Hafsa | Route: /company/notifications
// Only the shared list: GET /notifications through notificationService (inside NotificationList).
export default function Notifications() {
  return (
    <div>
      <PageHeader title="Notifications" subtitle="Updates about your applications, students and approvals." />
      <NotificationList />
    </div>
  );
}
