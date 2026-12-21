import { NotificationList, PageHeader } from "../../components/common";

// OWNER: Noziya
// Route: /coordinator/notifications
// Uses the shared list (GET /notifications, PATCH /notifications/:id/read, PATCH /notifications/read-all):
// unread items are bold with a blue dot, clicking one marks it read and opens its link.
export default function Notifications() {
  return (
    <>
      <PageHeader title="Notifications" subtitle="Stay updated on your OJT activities and portal alerts." />
      <NotificationList />
    </>
  );
}
