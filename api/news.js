const FEEDS = [
  { name: 'Kun.uz', url: 'https://kun.uz/news/rss', category: 'kunuz', limit: 10 },
  { name: 'Gazeta.uz', url: 'https://www.gazeta.uz/oz/rss/', category: 'gazetauz', limit: 10 },
  { name: 'Spot.uz', url: 'https://www.spot.uz/oz/rss/', category: 'spotuz', limit: 8 },
  { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml', category: 'bbc', limit: 8 },
  {
    name: 'Google News',
    url: 'https://news.google.com/rss/search?q=Uzbekistan+tourism+OR+travel+OR+Samarkand&hl=en-US&gl=US&ceid=US:en',
    category: 'travel',
    limit: 10
  }
];

function stripCdata(val = '') {
  return val.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim();
}

function decodeHtml(val = '') {
  return val
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(val = '') {
  return decodeHtml(stripCdata(val).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = re.exec(block);
  return m ? stripCdata(m[1]) : '';
}

function extractImage(block) {
  const enc = /<enclosure[^>]+url=["']([^"']+)["']/i.exec(block);
  if (enc) return enc[1];
  const media = /<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i.exec(block);
  if (media) return media[1];
  const img = /<img[^>]+src=["']([^"']+)["']/i.exec(block);
  if (img) return img[1];
  return null;
}

async function fetchFeed(feed) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SafarAI/2.0)' }
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [];
    const itemRe = /<item[\s\S]*?<\/item>/gi;
    let match;
    let idx = 0;
    while ((match = itemRe.exec(xml)) !== null && idx < feed.limit) {
      const block = match[0];
      const title = stripTags(extractTag(block, 'title'));
      const url = stripTags(extractTag(block, 'link'));
      if (!title || !url) continue;
      const summary = stripTags(extractTag(block, 'description')).slice(0, 220);
      const pubRaw = stripTags(extractTag(block, 'pubDate'));
      const parsedDate = pubRaw ? new Date(pubRaw) : new Date();
      const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();
      items.push({
        id: `${feed.category}_${idx}_${Buffer.from(url).toString('base64').slice(0, 10)}`,
        title,
        summary,
        source: feed.name,
        url,
        publishedAt,
        category: feed.category,
        imageUrl: extractImage(block)
      });
      idx += 1;
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  const results = await Promise.all(FEEDS.map(fetchFeed));
  const items = results
    .flat()
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 36);

  return res.status(200).json({
    isLive: items.length > 0,
    isStale: false,
    lastUpdatedUtc: new Date().toISOString(),
    errorMessage: items.length > 0 ? null : 'Yangilik manbalari vaqtincha javob bermadi.',
    items
  });
}
