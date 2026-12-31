// 매장 네이버 블로그의 최근 글을 홈페이지용 blog.json + 작은 사진으로 만들어요. (공개 RSS만 읽어요. 로그인·비밀값 없음)
//   node scripts/blog-feed.mjs <폴더>   → <폴더>/blog/blog.json, <폴더>/blog/<글번호>.jpg|png…
//   node scripts/blog-feed.mjs --check  → 홈페이지에 올라간 것과 다르면 changed=true
// 네이버가 잠시 안 되면 지금 홈페이지에 있는 것을 그대로 다시 써서, 배포가 멈추지 않아요.
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const BLOG = 'acebed_daejeon';
const LIVE = 'https://linuscompany.co.kr/blog/';
const COUNT = 5;
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const get = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) }).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r; });
const text = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// 제목 앞뒤의 [대전에이스침대] [에이스침대정림동점] 꼬리표는 화면에서 떼요
export const clean = (t) => t.replace(/^(\s*\[[^\]]*\])+\s*/, '').replace(/\s*(\[[^\]]*\]\s*)+$/, '').trim() || t;

export function parse(xml) {
  return [...String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
    const tag = (n) => (x.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)) || [])[1] || '';
    const id = (tag('guid').match(new RegExp(`^\\s*https://blog\\.naver\\.com/${BLOG}/(\\d{6,20})\\s*$`)) || [])[1];
    const date = new Date(text(tag('pubDate')));
    const img = (tag('description').match(/<img[^>]*src="(https:\/\/blogthumb\.pstatic\.net\/[^"\s]+)"/) || [])[1] || '';
    return { id, title: clean(text(tag('title'))).slice(0, 120), cat: text(tag('category')).slice(0, 30), date: isNaN(date) ? '' : date.toISOString(), src: img.replace(/&amp;/g, '&') };
  }).filter((p) => p.id && p.title && p.date).slice(0, COUNT);
}
const key = (posts) => JSON.stringify(posts.map((p) => [p.id, p.title, p.cat]));
const live = async () => (await get(`${LIVE}blog.json?${Date.now()}`)).json();
async function feed() {
  const posts = parse(await (await get(`https://rss.blog.naver.com/${BLOG}.xml`)).text());
  if (!posts.length) throw new Error('글이 없어요');
  return posts;
}
async function image(url, dir, id) {
  const r = await get(url), ext = EXT[(r.headers.get('content-type') || '').split(';')[0]], buf = Buffer.from(await r.arrayBuffer());
  if (!ext || !buf.length || buf.length > 600000) throw new Error('사진 형식');
  await writeFile(`${dir}/${id}.${ext}`, buf);
  return `${id}.${ext}`;
}

async function main(arg) {
  if (arg === '--check') {
    const now = await feed(), old = await live().catch(() => ({ posts: [] }));
    console.log(`changed=${key(now) !== key(old.posts || [])}`);
    return;
  }
  const dir = `${arg}/blog`;
  await mkdir(dir, { recursive: true });
  let posts;
  try { posts = await feed(); } catch (e) {
    console.log('네이버에서 못 읽어서 홈페이지에 있던 글을 다시 써요:', e.message);
    posts = ((await live().catch(() => ({}))).posts || []).filter((p) => /^\d+$/.test(p.id)).map((p) => ({ ...p, src: /^\d+\.\w+$/.test(p.img || '') ? LIVE + p.img : '' }));
  }
  const out = await Promise.all(posts.map(async ({ src, ...p }) => ({ id: p.id, title: p.title, cat: p.cat, date: p.date, img: src ? await image(src, dir, p.id).catch(() => '') : '' })));
  await writeFile(`${dir}/blog.json`, JSON.stringify({ blog: BLOG, posts: out }));
  console.log(`블로그 글 ${out.length}개, 사진 ${out.filter((p) => p.img).length}장`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main(process.argv[2] || '_site');
