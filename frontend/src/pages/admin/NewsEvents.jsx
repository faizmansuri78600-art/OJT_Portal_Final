// import PagePlaceholder from "../../../components/common/PagePlaceholder.jsx";

// // OWNER: Ayesha
// // Route: /admin/website/news
// export default function NewsEvents() {
//   return <PagePlaceholder title="Admin / Website / News and Events" owner="Ayesha" />;
// }




import { useState } from "react";
import usePublicContent from "../../../hooks/usePublicContent.js";
import {
  getAdminNews,
  createAdminNews,
  updateAdminNews,
  updateAdminNewsStatus,
  deleteAdminNews,
} from "../../../services/adminService.js";
import { errorMessage } from "../../../utils/apiError.js";
import { formatDateIST, formatDateOnly } from "../../../utils/formatDate.js";
import { WEB, NEWS_CATEGORY, STATUS_TONE } from "../../../constants/statuses.js";

import Loader from "../../../components/common/Loader.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";
import Notice from "../../../components/common/Notice.jsx";
import Modal from "../../../components/common/Modal.jsx";
import ConfirmDialog from "../../../components/common/ConfirmDialog.jsx";
import StatusBadge from "../../../components/common/StatusBadge.jsx";

// OWNER: Ayesha
// Route: /admin/website/news

const EMPTY_FORM = {
  title: "",
  summary: "",
  body: "",
  category: NEWS_CATEGORY.NEWS,
  eventDate: "",
  coverMediaId: "",
  expiresOn: "",
};

export default function NewsEvents() {
  const [filters, setFilters] = useState({ status: "", category: "" });

  const { data, loading, error, reload } = usePublicContent(
    () => getAdminNews({
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.category ? { category: filters.category } : {}),
    }),
    [filters.status, filters.category]
  );

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState({ type: "", text: "" });
  const [confirmItem, setConfirmItem] = useState(null);
  const [busyId, setBusyId] = useState("");

  const items = Array.isArray(data)
    ? data
    : data?.items || [];

  const changeField = (e) => {
    const { name, value } = e.target;
    setForm((old) => ({ ...old, [name]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setMessage({ type: "", text: "" });
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || "",
      summary: item.summary || "",
      body: item.body || "",
      category: item.category || NEWS_CATEGORY.NEWS,
      eventDate: item.eventDate || "",
      coverMediaId: item.coverMediaId || "",
      expiresOn: item.expiresOn || "",
    });
    setShowForm(true);
    setMessage({ type: "", text: "" });
  };

  const save = async (e) => {
    e.preventDefault();

    if (form.category === NEWS_CATEGORY.EVENT && !form.eventDate) {
      setMessage({
        type: "error",
        text: "Event date is required.",
      });
      return;
    }

    const payload = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      body: form.body.trim(),
      category: form.category,
      eventDate: form.category === NEWS_CATEGORY.EVENT ? form.eventDate : null,
      coverMediaId: form.coverMediaId.trim() || null,
      expiresOn: form.expiresOn || null,
    };

    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      if (editing) {
        await updateAdminNews(editing._id, payload);
      } else {
        await createAdminNews(payload);
      }

      setShowForm(false);
      setMessage({
        type: "success",
        text: editing ? "News updated successfully." : "News created as Draft.",
      });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (item, action) => {
    setBusyId(item._id);
    setMessage({ type: "", text: "" });

    try {
      await updateAdminNewsStatus(item._id, action);
      setMessage({
        type: "success",
        text: action === "publish" ? "News published." : "News archived.",
      });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setBusyId("");
    }
  };

  const remove = async () => {
    if (!confirmItem) return;

    setBusyId(confirmItem._id);

    try {
      await deleteAdminNews(confirmItem._id);
      setMessage({ type: "success", text: "Draft deleted successfully." });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setBusyId("");
      setConfirmItem(null);
    }
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1>News & Events</h1>
          <p className="muted">
            Manage website news, events and announcements.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreate}
        >
          + Add News / Event
        </button>
      </div>

      <Notice type={message.type || "info"}>
        {message.text}
      </Notice>

      <div className="card">
        <h3>Filters</h3>

        <div className="row">
          <div className="field">
            <label htmlFor="news-status">Status</label>
            <select
              id="news-status"
              value={filters.status}
              onChange={(e) =>
                setFilters((old) => ({
                  ...old,
                  status: e.target.value,
                }))
              }
            >
              <option value="">All statuses</option>
              <option value={WEB.DRAFT}>Draft</option>
              <option value={WEB.PUBLISHED}>Published</option>
              <option value={WEB.ARCHIVED}>Archived</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="news-category">Category</label>
            <select
              id="news-category"
              value={filters.category}
              onChange={(e) =>
                setFilters((old) => ({
                  ...old,
                  category: e.target.value,
                }))
              }
            >
              <option value="">All categories</option>
              <option value={NEWS_CATEGORY.NEWS}>News</option>
              <option value={NEWS_CATEGORY.EVENT}>Event</option>
              <option value={NEWS_CATEGORY.NOTICE}>Notice</option>
            </select>
          </div>
        </div>
      </div>

      {loading && <Loader />}

      {error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState text="No news or events found. Add your first item." />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="card">
          <h3>All News & Events ({items.length})</h3>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Event Date</th>
                  <th>Published On</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.title}</strong>
                      <div className="muted">{item._id}</div>
                    </td>

                    <td>{item.category}</td>

                    <td>
                      <StatusBadge status={item.status} />
                    </td>

                    <td>{formatDateOnly(item.eventDate)}</td>

                    <td>{formatDateIST(item.publishedOn)}</td>

                    <td>
                      <div className="row">
                        <button
                          type="button"
                          className="btn btn-small"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </button>

                        {item.status !== WEB.PUBLISHED && (
                          <button
                            type="button"
                            className="btn btn-small btn-primary"
                            disabled={busyId === item._id}
                            onClick={() => changeStatus(item, "publish")}
                          >
                            Publish
                          </button>
                        )}

                        {item.status === WEB.PUBLISHED && (
                          <button
                            type="button"
                            className="btn btn-small"
                            disabled={busyId === item._id}
                            onClick={() => changeStatus(item, "archive")}
                          >
                            Archive
                          </button>
                        )}

                        {item.status === WEB.DRAFT && (
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => setConfirmItem(item)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <Modal
          title={editing ? "Edit News / Event" : "Add News / Event"}
          onClose={() => !saving && setShowForm(false)}
        >
          <form className="stack" onSubmit={save}>
            <div className="field">
              <label htmlFor="news-title">Title *</label>
              <input
                id="news-title"
                name="title"
                value={form.title}
                onChange={changeField}
                maxLength={150}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="news-category-form">Category *</label>
              <select
                id="news-category-form"
                name="category"
                value={form.category}
                onChange={changeField}
                required
              >
                <option value={NEWS_CATEGORY.NEWS}>News</option>
                <option value={NEWS_CATEGORY.EVENT}>Event</option>
                <option value={NEWS_CATEGORY.NOTICE}>Notice</option>
              </select>
            </div>

            {form.category === NEWS_CATEGORY.EVENT && (
              <div className="field">
                <label htmlFor="news-event-date">Event Date *</label>
                <input
                  id="news-event-date"
                  type="date"
                  name="eventDate"
                  value={form.eventDate}
                  onChange={changeField}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="news-summary">Summary *</label>
              <textarea
                id="news-summary"
                name="summary"
                value={form.summary}
                onChange={changeField}
                maxLength={300}
                rows={3}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="news-body">Full Content *</label>
              <textarea
                id="news-body"
                name="body"
                value={form.body}
                onChange={changeField}
                maxLength={10000}
                rows={7}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="news-cover">Cover Media ID</label>
              <input
                id="news-cover"
                name="coverMediaId"
                value={form.coverMediaId}
                onChange={changeField}
                placeholder="Example: MF001"
              />
              <small className="hint">
                Enter an existing Media ID from the Media Library.
              </small>
            </div>

            <div className="field">
              <label htmlFor="news-expiry">Expiry Date (optional)</label>
              <input
                id="news-expiry"
                type="date"
                name="expiresOn"
                value={form.expiresOn}
                onChange={changeField}
              />
            </div>

            <div className="row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? "Saving..." : editing ? "Update" : "Create Draft"}
              </button>

              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}

      {confirmItem && (
        <ConfirmDialog
          title="Delete Draft?"
          message={`${confirmItem.title} will be permanently deleted.`}
          confirmLabel="Delete"
          danger
          busy={busyId === confirmItem._id}
          onConfirm={remove}
          onCancel={() => setConfirmItem(null)}
        />
      )}
    </div>
  );
}
