// Joi schemas for Faizan's website routes (site settings and page content). Unknown fields are rejected (R22).
const Joi = require("joi");
const { PAGE_KEYS } = require("../constants/webSections");

const mediaId = Joi.string().pattern(/^MF\d+$/).allow(null);
const optionalUrl = Joi.string().trim().uri({ scheme: ["http", "https"] }).max(300).allow("");

const pageKeyParam = Joi.object({ pageKey: Joi.string().valid(...PAGE_KEYS).required() });

const siteBody = Joi.object({
  collegeName: Joi.string().trim().min(1).max(150),
  tagline: Joi.string().trim().max(200).allow(""),
  logoMediaId: mediaId,
  address: Joi.string().trim().max(300).allow(""),
  phone: Joi.string().trim().pattern(/^[0-9+()\-\s]*$/).max(30).allow("").messages({ "string.pattern.base": "Phone can contain digits, spaces, + ( ) -" }),
  email: Joi.string().trim().email().max(120).allow(""),
  mapUrl: optionalUrl,
  socialLinks: Joi.object({
    facebook: optionalUrl, instagram: optionalUrl, linkedin: optionalUrl, youtube: optionalUrl,
  }),
  footerText: Joi.string().trim().max(300).allow(""),
}).min(1);

const section = Joi.object({
  key: Joi.string().required(),
  title: Joi.string().trim().max(150).allow("").required(),
  body: Joi.string().trim().max(10000).allow("").required(),
  imageMediaId: mediaId.default(null),
});

const draftBody = Joi.object({
  version: Joi.number().strict().integer().min(1).required(),
  sections: Joi.array().items(section).min(1).max(10).required(),
});

const versionBody = Joi.object({ version: Joi.number().strict().integer().min(1).required() });

module.exports = { pageKeyParam, siteBody, draftBody, versionBody };
