const evaluationService = require("../services/mentor-evaluation.service");

const send = (res, status, success, data, message, code) =>
  res.status(status).json({ success, data, message, code });

const handler = (action, message) => async (req, res, next) => {
  try {
    const { data, error } = await action(req);
    if (error) return send(res, error.status, false, null, error.message, error.code);
    return send(res, 200, true, data, message, "OK");
  } catch (err) {
    return next(err);
  }
};

const get = handler((req) => evaluationService.getEvaluation(req.profileId, req.params.ojtId), "Evaluation loaded");
const save = handler((req) => evaluationService.saveDraft(req.profileId, req.params.ojtId, req.body), "Draft saved");
const submit = handler((req) => evaluationService.submitEvaluation(req.profileId, req.params.ojtId), "Evaluation submitted");

module.exports = { get, save, submit };
