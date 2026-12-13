// Fixed section keys per website page (Blueprint v2.3, Part E). Admin edits text and image only; keys cannot be invented.
const WEB_SECTIONS = {
  home: ["hero", "highlights", "process"],
  about: ["intro", "vision", "department"],
  contact: ["intro", "officeHours"],
};

const PAGE_KEYS = Object.keys(WEB_SECTIONS);

const isValidSectionKey = (pageKey, key) => Boolean(WEB_SECTIONS[pageKey] && WEB_SECTIONS[pageKey].includes(key));

module.exports = { WEB_SECTIONS, PAGE_KEYS, isValidSectionKey };
