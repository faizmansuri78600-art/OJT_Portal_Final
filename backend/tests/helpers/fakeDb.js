// Tiny in-memory stand-in for Mongoose models, enough for the website tests (no MongoDB needed).
// Supports: find/findOne/findById (+ sort, skip, limit, lean), countDocuments, aggregate($group by field),
// findOneAndUpdate($set with dotted keys), filters with equality, $in, $ne, $regex.
const clone = (x) => (x === null || x === undefined ? x : JSON.parse(JSON.stringify(x)));

const setPath = (obj, dotted, value) => {
  const parts = dotted.split(".");
  let o = obj;
  parts.slice(0, -1).forEach((p) => { o[p] = o[p] || {}; o = o[p]; });
  o[parts[parts.length - 1]] = value;
};

const matchValue = (actual, cond) => {
  if (cond === null) return actual === null || actual === undefined;
  if (cond && typeof cond === "object" && !Array.isArray(cond)) {
    if ("$gte" in cond) return actual !== undefined && actual !== null && actual >= cond.$gte;
    if ("$in" in cond) return cond.$in.includes(actual);
    if ("$ne" in cond) return (actual === undefined ? null : actual) !== cond.$ne;
    if ("$regex" in cond) return typeof actual === "string" && new RegExp(cond.$regex).test(actual);
  }
  return actual === cond;
};
const matches = (doc, filter = {}) =>
  Object.entries(filter).every(([k, v]) => (k === "$or" ? v.some((f) => matches(doc, f)) : matchValue(doc[k], v)));

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function query(getRows) {
  const state = { sort: null, skip: 0, limit: null, projection: null };
  const q = {
    sort(s) { state.sort = s; return q; },
    skip(n) { state.skip = n; return q; },
    limit(n) { state.limit = n; return q; },
    async lean() {
      let rows = getRows().map(clone);
      if (state.sort) {
        const keys = Object.entries(state.sort);
        rows.sort((a, b) => { for (const [k, dir] of keys) { const c = compare(a[k], b[k]); if (c) return c * dir; } return 0; });
      }
      rows = rows.slice(state.skip, state.limit === null ? undefined : state.skip + state.limit);
      if (state.projection) rows = rows.map((r) => { const o = { ...r }; Object.keys(state.projection).forEach((k) => { if (state.projection[k] === 0) delete o[k]; }); return o; });
      return rows;
    },
    projection(p) { state.projection = p; return q; },
  };
  return q;
}

function collection(db, name) {
  return {
    find: (filter = {}, projection) => query(() => db[name].filter((d) => matches(d, filter))).projection(projection || null),
    countDocuments: async (filter = {}) => db[name].filter((d) => matches(d, filter)).length,
    aggregate: async (pipeline) => {
      const group = pipeline[0].$group;
      const field = group._id.replace("$", "");
      const counts = new Map();
      db[name].forEach((d) => counts.set(d[field], (counts.get(d[field]) || 0) + 1));
      return [...counts.entries()].map(([k, n]) => ({ _id: k, n }));
    },
    create: async (docs) => {
      const arr = Array.isArray(docs) ? docs : [docs];
      arr.forEach((d) => db[name].push(clone(d)));
      return Array.isArray(docs) ? arr : arr[0];
    },
    findOneAndDelete: (filter) => ({
      lean: async () => {
        const i = db[name].findIndex((d) => matches(d, filter));
        return i < 0 ? null : clone(db[name].splice(i, 1)[0]);
      },
    }),
    findOneAndUpdate: (filter, update) => ({
      lean: async () => {
        const doc = db[name].find((d) => matches(d, filter));
        if (!doc) return null;
        Object.entries(update.$set).forEach(([k, v]) => setPath(doc, k, clone(v)));
        return clone(doc);
      },
    }),
  };
}

// findOne/findById resolve to a single document (or null), not an array.
const origQuery = query;
function single(getRows) {
  const q = origQuery(getRows);
  const lean = q.lean;
  q.lean = async () => (await lean())[0] || null;
  return q;
}
function build(db, names) {
  const models = {};
  Object.entries(names).forEach(([modelName, colName]) => {
    const c = collection(db, colName);
    c.findOne = (filter) => single(() => db[colName].filter((d) => matches(d, filter)).slice(0, 1));
    c.findById = (id) => single(() => db[colName].filter((d) => d._id === id).slice(0, 1));
    models[modelName] = c;
  });
  return models;
}

module.exports = { build, clone };
