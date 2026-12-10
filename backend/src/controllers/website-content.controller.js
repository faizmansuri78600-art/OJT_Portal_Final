const newsService = require("../services/website-news.service");
const faqService = require("../services/website-faq.service");

const send = (res, status, success, data, message, code) =>
  res.status(status).json({ success, data, message, code });

// If your authenticate middleware stores the logged-in user somewhere else, change only this function.
const actorOf = (req) => ({ userId: req.user._id || req.user.id, role: req.user.role });

const handler = (action, status, message) => async (req, res, next) => {
  try {
    const { data, error } = await action(req);
    if (error) return send(res, error.status, false, null, error.message, error.code);
    return send(res, status, true, data, message, "OK");
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  newsList: handler((req) => newsService.listNews(req.query), 200, "News loaded"),
  newsCreate: handler((req) => newsService.createNews(actorOf(req), req.body), 201, "News created"),
  newsUpdate: handler((req) => newsService.updateNews(actorOf(req), req.params.id, req.body), 200, "News updated"),
  newsStatus: handler(
    (req) => newsService.setStatus(actorOf(req), req.params.id, req.body.action),
    200,
    "News status updated"
  ),
  newsDelete: handler((req) => newsService.removeNews(actorOf(req), req.params.id), 200, "News deleted"),

  faqList: handler((req) => faqService.listFaqs(req.query), 200, "FAQs loaded"),
  faqCreate: handler((req) => faqService.createFaq(actorOf(req), req.body), 201, "FAQ created"),
  faqUpdate: handler((req) => faqService.updateFaq(actorOf(req), req.params.id, req.body), 200, "FAQ updated"),
  faqStatus: handler(
    (req) => faqService.setStatus(actorOf(req), req.params.id, req.body.action),
    200,
    "FAQ status updated"
  ),
  faqDelete: handler((req) => faqService.removeFaq(actorOf(req), req.params.id), 200, "FAQ deleted"),
};
