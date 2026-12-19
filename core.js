const scales = {
  万: 4,
  亿: 8,
  万亿: 12,
  k: 3,
  million: 6,
  billion: 9,
  thousand: 3,
  trillion: 12,
};
const units = [
  ["USD", /^(usd|美元|us\$|\$)$/i, 0],
  ["CNY", /^(cny|rmb|人民币|元|¥|元人民币)$/i, 0],
  ["EUR", /^(€|eur|欧元)$/i, 0],
  ["pp", /^(个百分点|percentage points?|pp)$/i, 0],
  ["%", /^(%|percent)$/i, 0],
  ["g", /^(kg|公斤|千克|kilograms?)$/i, 3],
  ["g", /^(g|克|grams?)$/i, 0],
  ["m", /^(km|公里|千米|kilometers?)$/i, 3],
  ["m", /^(米|meters?|m)$/i, 0],
];
function decimal(value, power) {
  const [whole, frac = ""] = value
    .replaceAll(",", "")
    .replace(/^[+-]/, "")
    .split(".");
  let digits = whole + frac,
    shift = power - frac.length;
  digits =
    shift >= 0
      ? digits + "0".repeat(shift)
      : (digits.slice(0, shift) + "." + digits.slice(shift))
          .replace(/0+$/, "")
          .replace(/\.$/, "");
  digits = digits.replace(/^0+(?=\d)/, "");
  return (value.startsWith("-") && digits !== "0" ? "-" : "") + digits;
}
function extract(text) {
  const clean = text.normalize("NFKC").replaceAll("−", "-");
  const pattern =
    /(\d{4})[年/-](\d{1,2})[月/-](\d{1,2})日?|(?:(US\$|USD|CNY|RMB|EUR|人民币|[$¥€])[ \t]*)?([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)[ \t]*(万亿|万|亿|thousand\b|million\b|billion\b|trillion\b|k\b)?[ \t]*(个百分点|percentage points?\b|pp\b|%|percent\b|美元|欧元|元人民币|元|USD\b|CNY\b|RMB\b|EUR\b|千克|公斤|克|公里|千米|米|kilograms?\b|grams?\b|kilometers?\b|meters?\b|km\b|kg\b|g\b|m\b)?/gi;
  return Array.from(clean.matchAll(pattern), (m) => {
    const raw = m[0].trim();
    if (m[1])
      return {
        raw,
        key:
          "date " +
          [m[1], m[2].padStart(2, "0"), m[3].padStart(2, "0")].join("-"),
      };
    const [unit, , power] = units.find(([, re]) =>
      re.test(m[4] || m[7] || ""),
    ) || ["", null, 0];
    const value =
      m[5].startsWith("-") && /\d/.test(clean[m.index - 1] || "")
        ? m[5].slice(1)
        : m[5];
    return {
      raw,
      key: (
        unit +
        " " +
        decimal(value, power + (scales[(m[6] || "").toLowerCase()] || 0))
      ).trim(),
    };
  });
}
function diff(a, b) {
  const target = new Map();
  for (const token of extract(b)) {
    if (!target.has(token.key)) target.set(token.key, []);
    target.get(token.key).push(token.raw);
  }
  const rows = extract(a).map(({ raw, key }) => {
    const found = target.get(key)?.pop();
    return {
      source: raw,
      target: found || "",
      key,
      status: found ? "匹配" : "仅原文",
    };
  });
  for (const [key, list] of target)
    for (const raw of list)
      rows.push({ source: "", target: raw, key, status: "仅译文" });
  return rows;
}
function audit(a, b, global = false) {
  const split = (x) => (global ? [x] : x.replace(/\r/g, "").split("\n"));
  const l = split(a),
    r = split(b);
  if (Math.max(l.length, r.length) > 1500 || a.length + b.length > 300000)
    throw Error("每批最多 1500 行、30 万字符");
  return Array.from({ length: Math.max(l.length, r.length) }, (_, i) => {
    const source = l[i] || "",
      target = r[i] || "",
      rows = diff(source, target);
    return {
      line: i + 1,
      source,
      target,
      rows,
      flag:
        !!source.trim() !== !!target.trim() ||
        rows.some((x) => x.status !== "匹配"),
    };
  });
}
if (typeof module !== "undefined") module.exports = { audit, diff, extract };
