// Pure helpers shared by the Worker. No Cloudflare APIs here, so they can be unit-tested in Node.

export const SITE_TZ = 'Europe/Stockholm';

/** Words that cannot be used as a post or page address, because routes use them. */
export const RESERVED_SLUGS = new Set([
  'admin', 'api', 'tag', 'tags', 'archive', 'fonts', 'css', 'js', 'feed', 'rss', 'search',
  'page', 'cdn-cgi', 'favicon.ico', 'robots.txt', 'sitemap.xml',
]);

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Turns a title into a URL-friendly address, e.g. "Kaffe på morgonen!" -> "kaffe-pa-morgonen". */
export function slugify(text) {
  const map = { å: 'a', ä: 'a', ö: 'o', æ: 'ae', ø: 'o', ß: 'ss' };
  const base = String(text ?? '')
    .toLowerCase()
    .replace(/[åäöæøß]/g, (ch) => map[ch])
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-');
  return trimDashes(trimDashes(base).slice(0, 80)) || 'untitled';
}

export function isValidSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 80 && !RESERVED_SLUGS.has(slug);
}

/** A post is visible to visitors when it is published and its publish time has passed. */
export function isLive(post, now = Date.now()) {
  return post.status === 'published' && Number(post.publish_at) <= now;
}

/** "draft" | "scheduled" | "published", as shown in admin. */
export function displayStatus(post, now = Date.now()) {
  if (post.status !== 'published') return 'draft';
  return Number(post.publish_at) > now ? 'scheduled' : 'published';
}

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const BLOCK_END = new Set(['/p', '/h1', '/h2', '/h3', '/h4', '/h5', '/h6', '/li', '/blockquote', '/pre', 'br', 'br/']);

/**
 * Plain text of an HTML fragment, for intros and descriptions. Always HTML-escaped again
 * before it is shown. Written as a single forward scan (no backtracking regexes, B-001).
 */
export function stripTags(html) {
  const s = String(html ?? '');
  const lower = s.toLowerCase();
  let out = '';
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt === -1) { out += s.slice(i); break; }
    out += s.slice(i, lt);
    const gt = s.indexOf('>', lt + 1);
    if (gt === -1) break; // unfinished tag: drop the rest
    const name = lower.slice(lt + 1, gt).trim().split(/[\s>]/, 1)[0];
    if (name === 'script' || name === 'style') {
      const close = lower.indexOf(`</${name}`, gt + 1);
      if (close === -1) break;
      const closeEnd = s.indexOf('>', close);
      i = closeEnd === -1 ? s.length : closeEnd + 1;
      continue;
    }
    if (BLOCK_END.has(name)) out += ' ';
    i = gt + 1;
  }
  // Decode entities in one pass so "&amp;lt;" stays "&lt;" (no double unescaping).
  return out.replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();
}

/**
 * Positions of read-more markers (<hr ... data-read-more ...>) as [start, end] pairs.
 * A forward scan with indexOf, so it stays linear on any input.
 */
export function readMoreMarkers(html) {
  const s = String(html ?? '');
  const lower = s.toLowerCase();
  const found = [];
  let i = 0;
  for (;;) {
    const start = lower.indexOf('<hr', i);
    if (start === -1) break;
    const end = s.indexOf('>', start);
    if (end === -1) break;
    const next = lower.charAt(start + 3);
    if ((next === ' ' || next === '>' || next === '/' || next === '\t' || next === '\n') && lower.slice(start, end).includes('data-read-more')) {
      found.push([start, end + 1]);
    }
    i = end + 1;
  }
  return found;
}

export function hasReadMore(html) {
  return readMoreMarkers(html).length > 0;
}

/**
 * The intro shown on the home page (F-022): the text above the "Read more" break.
 * Without a break, the first paragraph is used.
 */
export function introText(html) {
  const s = String(html ?? '');
  const markers = readMoreMarkers(s);
  if (markers.length) return stripTags(s.slice(0, markers[0][0]));
  const lower = s.toLowerCase();
  const pStart = lower.indexOf('<p');
  const pOpenEnd = pStart === -1 ? -1 : s.indexOf('>', pStart);
  const pEnd = pOpenEnd === -1 ? -1 : lower.indexOf('</p>', pOpenEnd);
  const first = pEnd === -1 ? s : s.slice(pOpenEnd + 1, pEnd);
  return stripTags(first).slice(0, 400);
}

/** The full post body as shown on the post page: the read-more marker is removed. */
export function bodyWithoutMarker(html) {
  const s = String(html ?? '');
  let out = '';
  let i = 0;
  for (const [start, end] of readMoreMarkers(s)) { out += s.slice(i, start); i = end; }
  return out + s.slice(i);
}

function trimDashes(s) {
  let a = 0;
  let b = s.length;
  while (a < b && s[a] === '-') a++;
  while (b > a && s[b - 1] === '-') b--;
  return s.slice(a, b);
}

/** Removes trailing slashes without a regex (B-001). */
export function trimTrailingSlashes(value) {
  let s = String(value ?? '');
  while (s.endsWith('/')) s = s.slice(0, -1);
  return s;
}

/** Words in a post, for the reading time (F-017). */
export function readingMinutes(html) {
  const text = stripTags(html);
  const words = text ? text.split(' ').length : 0;
  return Math.max(1, Math.round(words / 230));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Year and month (1-12) of a timestamp in the site's time zone. */
export function yearMonth(ts, tz = SITE_TZ) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric' }).formatToParts(new Date(Number(ts)));
  return { year: Number(parts.find((p) => p.type === 'year').value), month: Number(parts.find((p) => p.type === 'month').value) };
}

/**
 * Archive (F-006): posts grouped per year and month with counts, newest first.
 * Empty months are not included. The newest year with posts is marked open.
 */
export function buildArchive(timestamps, tz = SITE_TZ) {
  const byYear = new Map();
  for (const ts of timestamps) {
    const { year, month } = yearMonth(ts, tz);
    if (!byYear.has(year)) byYear.set(year, new Map());
    const months = byYear.get(year);
    months.set(month, (months.get(month) || 0) + 1);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);
  return years.map((year, i) => {
    const months = [...byYear.get(year).entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([month, count]) => ({ month, name: MONTHS[month - 1], count }));
    return { year, total: months.reduce((n, m) => n + m.count, 0), open: i === 0, months };
  });
}

export function monthName(month) {
  return MONTHS[month - 1];
}

/** Start and end (exclusive) timestamps of a month in the site's time zone. */
export function monthRange(year, month, tz = SITE_TZ) {
  const start = zonedTime(year, month, 1, tz);
  const end = month === 12 ? zonedTime(year + 1, 1, 1, tz) : zonedTime(year, month + 1, 1, tz);
  return { start, end };
}

/** Timestamp for local midnight on a date in a time zone. */
function zonedTime(year, month, day, tz) {
  const guess = Date.UTC(year, month - 1, day);
  const offset = tzOffsetMs(guess, tz);
  const ts = guess - offset;
  // Correct once more in case the offset differs at the result (DST change).
  return guess - tzOffsetMs(ts, tz);
}

function tzOffsetMs(ts, tz) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(ts));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(ts / 1000) * 1000;
}

export function formatDate(ts, style = 'short', tz = SITE_TZ) {
  const opts = style === 'long'
    ? { timeZone: tz, year: 'numeric', month: 'long', day: 'numeric' }
    : { timeZone: tz, year: 'numeric', month: 'short', day: 'numeric' };
  return new Intl.DateTimeFormat('en-US', opts).format(new Date(Number(ts)));
}

export function formatDateSv(ts, tz = SITE_TZ) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: tz, year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(Number(ts)));
}

export const MAX_FEATURED = 5;
