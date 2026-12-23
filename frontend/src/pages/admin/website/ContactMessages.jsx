import { useEffect, useState } from "react";
import usePublicContent from "../../../hooks/usePublicContent.js";
import { listMessages, openMessage, updateMessage } from "../../../services/websiteService.js";
import { errorMessage } from "../../../utils/apiError.js";
import { formatTimestampIST } from "../../../utils/formatDate.js";
import { MSG } from "../../../constants/statuses.js";
import Loader from "../../../components/common/Loader.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";
import Notice from "../../../components/common/Notice.jsx";
import Modal from "../../../components/common/Modal.jsx";
import Pagination from "../../../components/common/Pagination.jsx";
import PlainTextView from "../../../components/common/PlainTextView.jsx";
import StatusBadge from "../../../components/common/StatusBadge.jsx";

// OWNER: Faizan
// Route: /admin/website/messages   W26 to W28. Status only moves forward: New -> Read -> Replied -> Closed (S61).
// Opening a message marks it Read. No email is sent from here: reply from the college mailbox, then mark Replied (W4).
function MessageDetail({ id, onClose, onChanged }) {
  const { data, loading, error, reload } = usePublicContent(() => openMessage(id), [id]);
  const [msg, setMsg] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => { if (data) { setMsg(data); setNote(data.internalNote || ""); onChanged(); } }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (payload, okText) => {
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const after = await updateMessage(id, payload);
      setMsg(after);
      setNote(after.internalNote || "");
      setFeedback({ type: "success", text: okText });
      onChanged();
    } catch (err) {
      setFeedback({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title="Contact message" onClose={onClose}>
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {msg && (
        <div className="stack">
          <div className="row"><StatusBadge status={msg.status} /><span className="muted">Received {formatTimestampIST(msg.createdAt)}</span></div>
          <div>
            <strong>{msg.name}</strong> (<a href={`mailto:${msg.email}`}>{msg.email}</a>{msg.phone ? `, ${msg.phone}` : ""})
          </div>
          <h4 style={{ margin: 0 }}>{msg.subject}</h4>
          <div className="card"><PlainTextView text={msg.message} /></div>

          <div className="field">
            <label htmlFor="m-note">Internal note (not public)</label>
            <textarea id="m-note" style={{ minHeight: 80 }} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Notice type={feedback.type || "info"}>{feedback.text}</Notice>

          <div className="row">
            <button type="button" className="btn" disabled={busy || note === (msg.internalNote || "")} onClick={() => act({ internalNote: note }, "Note saved.")}>Save note</button>
            {(msg.status === MSG.NEW || msg.status === MSG.READ) && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act({ status: MSG.REPLIED, internalNote: note }, "Marked as Replied.")}>Mark Replied</button>
            )}
            {msg.status !== MSG.CLOSED && (
              <button type="button" className="btn" disabled={busy} onClick={() => act({ status: MSG.CLOSED, internalNote: note }, "Message closed.")}>Close message</button>
            )}
          </div>
          {msg.handledOn && <p className="hint">Last handled {formatTimestampIST(msg.handledOn)} by {msg.handledByUserId}.</p>}
        </div>
      )}
    </Modal>
  );
}

export default function ContactMessages() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = usePublicContent(
    () => listMessages({ page, limit: 15, ...(status ? { status } : {}) }),
    [status, page]
  );

  return (
    <div className="stack">
      <h1>Contact messages</h1>
      <div className="row" role="group" aria-label="Filter by status">
        {["", ...Object.values(MSG)].map((s) => (
          <button key={s || "all"} type="button" className={`btn btn-small${status === s ? " btn-primary" : ""}`} onClick={() => { setStatus(s); setPage(1); }}>
            {s || "All"}
          </button>
        ))}
      </div>

      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.items.length && <EmptyState text="No messages." />}
      {data && data.items.length > 0 && (
        <>
          <div className="scroll-x">
            <table className="table">
              <thead><tr><th>Status</th><th>From</th><th>Subject</th><th>Received (IST)</th><th /></tr></thead>
              <tbody>
                {data.items.map((m) => (
                  <tr key={m._id} className="clickable" onClick={() => setOpenId(m._id)}>
                    <td><StatusBadge status={m.status} /></td>
                    <td>{m.name}<div className="muted">{m.email}</div></td>
                    <td>{m.subject}</td>
                    <td>{formatTimestampIST(m.createdAt)}</td>
                    <td><button type="button" className="btn btn-small" onClick={(e) => { e.stopPropagation(); setOpenId(m._id); }}>Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} limit={data.limit} total={data.total} onChange={setPage} />
        </>
      )}

      {openId && <MessageDetail id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </div>
  );
}
