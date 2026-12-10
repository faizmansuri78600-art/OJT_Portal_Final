const Joi = require("joi");

const STATUSES = ["Draft", "Published", "Archived"];
const NEWS_CATEGORIES = ["News", "Event", "Notice"];
const FAQ_CATEGORIES = ["General", "Student", "Company"];

const isRealDate = (value, helpers) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? value
    : helpers.error("any.invalid");
};
const dateOnly = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom(isRealDate).messages({
  "string.pattern.base": "Date must be YYYY-MM-DD",
  "any.invalid": "Not a real date",
});

const idParam = (prefix) => Joi.object({ id: Joi.string().pattern(new RegExp(`^${prefix}\\d+$`)).required() });
const empty = Joi.object({});

const statusBody = Joi.object({ action: Joi.string().valid("publish", "archive").required() });

const newsFields = {
  title: Joi.string().trim().min(3).max(150),
  summary: Joi.string().trim().min(3).max(300),
  body: Joi.string().trim().min(3).max(10000),
  category: Joi.string().valid(...NEWS_CATEGORIES),
  coverMediaId: Joi.string().pattern(/^MF\d+$/).allow(null),
  expiresOn: dateOnly.allow(null),
};

const newsCreate = Joi.object({
  title: newsFields.title.required(),
  summary: newsFields.summary.required(),
  body: newsFields.body.required(),
  category: newsFields.category.required(),
  eventDate: Joi.when("category", { is: "Event", then: dateOnly.required(), otherwise: dateOnly.allow(null) }),
  coverMediaId: newsFields.coverMediaId,
  expiresOn: newsFields.expiresOn,
});

const newsUpdate = Joi.object({ ...newsFields, eventDate: dateOnly.allow(null) }).min(1);

const newsQuery = Joi.object({
  status: Joi.string().valid(...STATUSES),
  category: Joi.string().valid(...NEWS_CATEGORIES),
});

const faqFields = {
  question: Joi.string().trim().min(3).max(200),
  answer: Joi.string().trim().min(3).max(2000),
  category: Joi.string().valid(...FAQ_CATEGORIES),
  displayOrder: Joi.number().strict().integer().min(0).max(9999),
};
const faqCreate = Joi.object({
  question: faqFields.question.required(),
  answer: faqFields.answer.required(),
  category: faqFields.category.required(),
  displayOrder: faqFields.displayOrder.required(),
});
const faqUpdate = Joi.object(faqFields).min(1);
const faqQuery = Joi.object({
  status: Joi.string().valid(...STATUSES),
  category: Joi.string().valid(...FAQ_CATEGORIES),
});

const build = ({ params, query, body }) => (req, res, next) => {
  const results = [
    params && params.validate(req.params),
    query && query.validate(req.query),
    (body || empty).validate(req.body || {}),
  ].filter(Boolean);
  const failed = results.find((r) => r.error);
  if (failed) {
    return res.status(400).json({
      success: false,
      data: null,
      message: failed.error.details[0].message,
      code: "VALIDATION_ERROR",
    });
  }
  req.body = results[results.length - 1].value;
  return next();
};

module.exports = {
  newsList: build({ query: newsQuery }),
  newsCreate: build({ body: newsCreate }),
  newsUpdate: build({ params: idParam("NW"), body: newsUpdate }),
  newsStatus: build({ params: idParam("NW"), body: statusBody }),
  newsDelete: build({ params: idParam("NW") }),

  faqList: build({ query: faqQuery }),
  faqCreate: build({ body: faqCreate }),
  faqUpdate: build({ params: idParam("FQ"), body: faqUpdate }),
  faqStatus: build({ params: idParam("FQ"), body: statusBody }),
  faqDelete: build({ params: idParam("FQ") }),
};
