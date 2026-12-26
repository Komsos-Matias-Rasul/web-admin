const NAMED_HTML_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  hellip: "\u2026",
};

export function normalizeNonBreakingSpaces(val) {
  if (typeof val !== "string" || val.length === 0) return "";
  return val
    .replace(/&(amp;)*nbsp;/gi, " ")
    .replace(/&#160;|&#x0*a0;/gi, " ")
    .replace(/[\u00A0\u202F\u2007]/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

export function decodeHtmlEntities(val) {
  if (typeof val !== "string" || val.length === 0) return "";
  return normalizeNonBreakingSpaces(val)
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number.parseInt(dec, 10);
      if (Number.isNaN(code) || code === 160) return " ";
      try {
        return String.fromCodePoint(code);
      } catch {
        return "";
      }
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) => {
      const code = Number.parseInt(hex, 16);
      if (Number.isNaN(code) || code === 160) return " ";
      try {
        return String.fromCodePoint(code);
      } catch {
        return "";
      }
    })
    .replace(/&([a-z]+);/gi, (match, name) => {
      const lower = name.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, lower)
        ? NAMED_HTML_ENTITIES[lower]
        : match;
    });
}

export function sanitizePlainText(val, options = {}) {
  if (typeof val !== "string" || val.length === 0) return "";
  const { preserveNewlines = false } = options;
  const lineReplacement = preserveNewlines ? "\n" : " ";

  let cleaned = val
    .replace(/<br\s*\/?>/gi, lineReplacement)
    .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, lineReplacement)
    .replace(/<[^>]*>/g, "");

  cleaned = decodeHtmlEntities(cleaned);
  cleaned = normalizeNonBreakingSpaces(cleaned);

  if (preserveNewlines) {
    return cleaned
      .replace(/\r\n?/g, "\n")
      .replace(/[^\S\n]+/g, " ")
      .replace(/ *\n */g, "\n")
      .trim();
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

function normalizeListItems(items) {
  if (!Array.isArray(items)) return items;
  return items.map((item) => {
    if (typeof item === "string") {
      return normalizeNonBreakingSpaces(item);
    }
    if (item && typeof item === "object") {
      const next = { ...item };
      if (typeof next.content === "string") {
        next.content = normalizeNonBreakingSpaces(next.content);
      }
      if (Array.isArray(next.items)) {
        next.items = normalizeListItems(next.items);
      }
      return next;
    }
    return item;
  });
}

export function normalizeEditorData(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.blocks)) {
    return { blocks: [] };
  }
  const blocks = data.blocks.map((block) => {
    if (!block || typeof block !== "object" || !block.data || typeof block.data !== "object") {
      return block;
    }
    const nextData = { ...block.data };
    if (typeof nextData.text === "string") {
      nextData.text = normalizeNonBreakingSpaces(nextData.text);
    }
    if (typeof nextData.caption === "string") {
      nextData.caption = normalizeNonBreakingSpaces(nextData.caption);
    }
    if (Array.isArray(nextData.items)) {
      nextData.items = normalizeListItems(nextData.items);
    }
    return { ...block, data: nextData };
  });
  return { ...data, blocks };
}

export function extractThumbText(data) {
  const normalized = normalizeEditorData(data);
  const paragraphs = [];
  for (const block of normalized.blocks) {
    if (block?.type === "paragraph" && typeof block?.data?.text === "string") {
      const plain = sanitizePlainText(block.data.text);
      if (plain) paragraphs.push(plain);
    }
  }
  return paragraphs.join(" ").trim();
}
