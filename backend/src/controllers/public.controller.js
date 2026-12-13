const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const content = require("../services/publicContent.service");
const contact = require("../services/contact.service");

module.exports = {
  site: asyncHandler(async (req, res) => ok(res, await content.getSite(), "Site settings loaded")),
  page: asyncHandler(async (req, res) => ok(res, await content.getPage(req.params.pageKey), "Page loaded")),
  newsList: asyncHandler(async (req, res) => ok(res, await content.listNews(req.query), "News loaded")),
  newsOne: asyncHandler(async (req, res) => ok(res, await content.getNews(req.params.id), "News item loaded")),
  faqs: asyncHandler(async (req, res) => ok(res, await content.listFaqs(req.query), "FAQs loaded")),
  stories: asyncHandler(async (req, res) => ok(res, await content.listStories(), "Success stories loaded")),
  partners: asyncHandler(async (req, res) => ok(res, await content.listPartners(), "Partners loaded")),
  contact: asyncHandler(async (req, res) => {
    await contact.submitContact(req.body, req.ip);
    // Same answer whether the message was stored or caught by the honeypot.
    return created(res, null, "Thank you. Your message has been sent");
  }),
};
