import { PageHeader, NotificationList } from "../../components/common";

// OWNER: Noziya
// Route: /coordinator/notifications   GET /notifications, PATCH /notifications/:id/read, PATCH /notifications/read-all (all inside NotificationList)
export default function Notifications() {
  return (
    <>
      <PageHeader title="Notifications" subtitle="Updates about your OJT" />
      <NotificationList />
    </>
  );
}
