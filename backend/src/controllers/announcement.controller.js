const service = require("../services/announcement.service");

const send = (res, status, success, data, message, code) =>
  res.status(status).json({ success, data, message, code });

const handler = (action, status, message) => async (req, res, next) => {
  try {
    const { data, error } = await action(req);
    if (error) return send(res, error.status, false, null, error.message, error.code);
    return send(res, status, true, data, message, "OK");
  } catch (err) {
    return next(err);
  }
};

const list = async (req, res, next) => {
  try {
    const data = await service.listForRole(req.user.role);
    return send(res, 200, true, data, "Announcements loaded", "OK");
  } catch (err) {
    return next(err);
  }
};

const create = handler(
  (req) => service.createAnnouncement({ role: req.user.role, profileId: req.profileId }, req.body),
  201,
  "Announcement published"
);
const update = handler((req) => service.updateAnnouncement(req.params.id, req.body), 200, "Announcement updated");
const remove = handler((req) => service.deleteAnnouncement(req.params.id), 200, "Announcement deleted");

module.exports = { list, create, update, remove };
