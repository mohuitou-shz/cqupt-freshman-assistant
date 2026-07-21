import "dotenv/config";
import express from "express";
import OpenAI from "openai";

const app = express();

const PORT = Number(process.env.PORT || 3001);
const AI_PROVIDER = (process.env.AI_PROVIDER || "openai").toLowerCase();
const MODEL = process.env.OPENAI_MODEL || "gpt-5";
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";
const MAX_PAGES = Number(process.env.SCHOOL_MAX_PAGES || 6);

const OFFICIAL_START_URLS = [
  "https://www.cqupt.edu.cn/",
  "https://zs.cqupt.edu.cn/",
  "https://jw.cqupt.edu.cn/",
  "https://mp.weixin.qq.com/s/ZzKZvtg0jT8gyYCL5GXffQ",
  "https://mp.weixin.qq.com/s/3qMyMQ71g9G3qrleR6w45w",
  "https://mp.weixin.qq.com/s/uKldtp_yxBKC_zlp_cKXIQ",
  "https://mp.weixin.qq.com/s/nPxcDdoT_mdxztZmIlyM9Q",
  "https://mp.weixin.qq.com/s/NRmaQPPKk1bcADsu2IdawQ",
  "https://mp.weixin.qq.com/s/bf9WruzAaAe2az4KPOgOWw"
];

const MANUAL_SOURCES = [
  {
    title: "用户补充：重邮食堂推荐与招牌",
    url: "user-provided://cqupt-dining-recommendations",
    keywords: ["\u98df\u5802", "\u4e2d\u5fc3\u98df\u5802", "\u6a31\u82b1\u98df\u5802", "\u6ee8\u6e56\u9910\u5385", "\u83d8\u83d8\u7f8e\u98df\u57ce", "\u5174\u4e1a\u82d1\u98df\u5802", "\u5feb\u4e50\u98df\u95f4", "\u5343\u559c\u9e64", "\u5403\u4ec0\u4e48", "\u63a8\u8350", "\u62db\u724c"],
    text: "用户补充的重邮食堂推荐（主观体验，仅供新生参考）：综合首选——中心食堂：改造后环境较好，引入麦当劳和瑞幸咖啡；大众套餐和早餐受欢迎。快乐食间（原兴业苑食堂）：改造后的网红食堂，有肯德基和瑞幸咖啡；自选餐被认为味道好、性价比高；推荐荣昌卤鹅、自选餐。特色风味——樱花食堂：二楼保留的官方自营食堂，主打实惠和怀旧；推荐重邮小面、蘸水菜、钵钵鸡。千喜鹤美食城：规模较大、选择丰富、装修受欢迎；推荐肉蟹煲、烤盘饭、黄焖鸡、深夜烧烤。莘莘美食城：小吃和地方特色为主，价格亲民；推荐4元重庆小面、掉渣饼、渔粉。滨湖餐厅：新修食堂，环境较好，三层楼，设施较新，配有便利店和奶茶店。以上属于用户补充的体验型推荐，不代表学校官方排名；菜品、品牌、价格和营业安排可能随学期调整。"
  },
  {
    title: "2026级本科新生重要时间安排",
    url: "user-provided://2026-freshman-schedule",
    keywords: ["2026级", "2026", "新生", "本科", "报到", "注册", "军训", "行课", "开课", "时间", "9月12日", "9月13日", "9月16日", "9月30日", "10月8日"],
    text: "用户补充信息：2026级本科新生9月12日、9月13日报到注册；9月16日到9月30日军训；10月8日正常行课。回答涉及2026级本科新生报到、注册、军训、正常行课时间时，可引用此信息，并提醒最终以学校官方通知和辅导员通知为准。"
  },
  {
    title: "重庆邮电大学食堂概览：中心食堂",
    url: "https://jingyan.baidu.com/article/f0e83a25dd698563e491017a.html",
    keywords: ["中心食堂", "食堂", "吃饭", "美食", "小面", "炸鸡腿"],
    text: "公开新生攻略介绍：中心食堂位于校园中心、老操场附近，距离宿舍和教学楼较近；设有一、二楼，常见餐饮包括小面、炒菜等。攻略内容发布时间较早，价格、窗口和营业时间请以现场为准。"
  },
  {
    title: "重庆邮电大学食堂概览：樱花食堂",
    url: "https://maps.apple.com/place?_provider=57879&place-id=H2710I3F931F4E24743",
    keywords: ["樱花食堂", "食堂", "红烧牛肉面", "杂酱面", "烧烤土豆"],
    text: "公开地图资料显示，樱花食堂位于重庆邮电大学南山路校区；公开评价中常见菜品包括红烧牛肉面、杂酱面、烧烤土豆等。地图标注的营业时间和评价可能变化，具体以现场为准。"
  },
  {
    title: "重庆邮电大学食堂概览：滨湖餐厅",
    url: "https://www.hlsok.com/cq/news/67501.html",
    keywords: ["滨湖餐厅", "滨湖", "食堂", "餐厅", "超市"],
    text: "公开新生攻略将滨湖餐厅列为校内学生餐饮点，并提到餐厅附近设有滨湖餐厅超市。具体窗口、菜品和营业时间没有找到稳定的官方公开清单，建议到校后以现场公告为准。"
  },
  {
    title: "重庆邮电大学食堂概览：莘莘美食城",
    url: "https://www.hlsok.com/cq/news/67501.html#莘莘美食城",
    keywords: ["莘莘美食城", "莘莘", "美食城", "食堂", "餐饮"],
    text: "公开新生攻略将莘莘美食城列为校内学生餐饮点。公开资料对具体档口和菜品介绍较少，建议新生到校后查看现场菜单、营业时间和支付方式。"
  },
  {
    title: "重庆邮电大学食堂概览：兴业苑食堂（快乐食间）",
    url: "https://app.gaokaozhitongche.com/newsguide/h/rX5WDAzG",
    keywords: ["兴业苑食堂", "兴业苑", "快乐食间", "食堂", "二楼", "三楼"],
    text: "公开暑期须知提到兴业苑食堂分楼层营业，曾公布二楼、三楼的开业时间；公开新生攻略将兴业苑食堂列为校内学生餐饮点。具体楼层、档口和营业时间会随学期调整，请以学校后勤通知和现场公告为准。"
  },
  {
    title: "重庆邮电大学宿管会：公寓概况五大苑区",
    url: "https://mp.weixin.qq.com/s/ZzKZvtg0jT8gyYCL5GXffQ",
    keywords: ["宿舍", "寝室", "公寓", "苑区", "宿管会", "知行苑", "明理苑", "兴业苑", "宁静苑", "明志苑", "五大苑区", "楼栋"],
    text: "用户提供的重庆邮电大学宿管会公众号文章，主题为公寓概况五大苑区。该资料适合回答重邮宿舍整体概况、五大苑区分类、本科生楼栋全览等问题。"
  },
  {
    title: "重庆邮电大学宿管会：知行苑本科生楼栋全览",
    url: "https://mp.weixin.qq.com/s/3qMyMQ71g9G3qrleR6w45w",
    keywords: ["知行苑", "宿舍", "寝室", "公寓", "楼栋", "本科生楼栋"],
    text: "用户提供的重庆邮电大学宿管会公众号文章，主题为知行苑本科生楼栋全览。涉及知行苑宿舍、楼栋、公寓环境等问题时，应优先引用该链接。"
  },
  {
    title: "重庆邮电大学宿管会：明理苑本科生楼栋全览",
    url: "https://mp.weixin.qq.com/s/uKldtp_yxBKC_zlp_cKXIQ",
    keywords: ["明理苑", "宿舍", "寝室", "公寓", "楼栋", "本科生楼栋"],
    text: "用户提供的重庆邮电大学宿管会公众号文章，主题为明理苑本科生楼栋全览。涉及明理苑宿舍、楼栋、公寓环境等问题时，应优先引用该链接。"
  },
  {
    title: "重庆邮电大学宿管会：兴业苑本科生楼栋全览",
    url: "https://mp.weixin.qq.com/s/nPxcDdoT_mdxztZmIlyM9Q",
    keywords: ["兴业苑", "宿舍", "寝室", "公寓", "楼栋", "本科生楼栋"],
    text: "用户提供的重庆邮电大学宿管会公众号文章，主题为兴业苑本科生楼栋全览。涉及兴业苑宿舍、楼栋、公寓环境等问题时，应优先引用该链接。"
  },
  {
    title: "重庆邮电大学宿管会：宁静苑本科生楼栋全览",
    url: "https://mp.weixin.qq.com/s/NRmaQPPKk1bcADsu2IdawQ",
    keywords: ["宁静苑", "宿舍", "寝室", "公寓", "楼栋", "本科生楼栋"],
    text: "用户提供的重庆邮电大学宿管会公众号文章，主题为宁静苑本科生楼栋全览。涉及宁静苑宿舍、楼栋、公寓环境等问题时，应优先引用该链接。"
  },
  {
    title: "重庆邮电大学宿管会：明志苑本科生楼栋全览",
    url: "https://mp.weixin.qq.com/s/bf9WruzAaAe2az4KPOgOWw",
    keywords: ["明志苑", "宿舍", "寝室", "公寓", "楼栋", "本科生楼栋"],
    text: "用户提供的重庆邮电大学宿管会公众号文章，主题为明志苑本科生楼栋全览。涉及明志苑宿舍、楼栋、公寓环境等问题时，应优先引用该链接。"
  }
];

const ALLOWED_WECHAT_ARTICLES = new Set([
  "https://mp.weixin.qq.com/s/ZzKZvtg0jT8gyYCL5GXffQ",
  "https://mp.weixin.qq.com/s/3qMyMQ71g9G3qrleR6w45w",
  "https://mp.weixin.qq.com/s/uKldtp_yxBKC_zlp_cKXIQ",
  "https://mp.weixin.qq.com/s/nPxcDdoT_mdxztZmIlyM9Q",
  "https://mp.weixin.qq.com/s/NRmaQPPKk1bcADsu2IdawQ",
  "https://mp.weixin.qq.com/s/bf9WruzAaAe2az4KPOgOWw"
]);

const OFFICIAL_HOSTS = new Set([
  "www.cqupt.edu.cn",
  "cqupt.edu.cn",
  "zs.cqupt.edu.cn",
  "jw.cqupt.edu.cn",
  "mp.weixin.qq.com"
]);

const SYSTEM_PROMPT = `
你是“重庆邮电大学新生答疑智能体”，服务对象主要是准备入学重庆邮电大学的新生和家长。

回答规则：
1. 优先根据后端提供的“官方网页资料”回答。
2. 如果官方资料里没有明确答案，要直说“目前提供的官方网页资料里没有查到明确说明”，再给通用建议。
3. 涉及报到时间、地点、缴费、宿舍分配、军训安排、校内系统、资费、实名信息时，不要编造，提醒用户以学校官方通知、辅导员或人工确认为准。
4. 回答末尾必须列出“参考来源”，包含用到的官方网页标题和 URL。
5. 不要求用户在聊天里提供身份证号、准考证号、手机号验证码、银行卡、密码等敏感信息。
6. 语气像靠谱、耐心的学长，清楚直接，不要硬推销。
7. 如果用户要转人工、找开发者、加微信或反馈问题，告诉他开发者学长微信是 shz045692，也可以在页面左侧“转人工”卡片扫码。
`.trim();

const DINING_RULE = "如果用户泛问食堂有哪些、食堂怎么选或哪里吃饭，先直接列出六个餐饮点：中心食堂、快乐食间（原兴业苑食堂）、樱花食堂、千喜鹤美食城、莘莘美食城、滨湖餐厅；再按需展开。如果用户只问某一个餐饮点，优先使用用户补充的重邮食堂推荐与招牌说明。该内容属于体验型推荐，不代表学校官方排名。";

const DINING_LOCATION_SOURCES = [{
  title: "用户补充：重邮食堂与宿舍苑区位置关系",
  url: "user-provided://cqupt-dining-location",
  keywords: ["\u79bb\u54ea\u4e2a\u82d1\u533a\u8fd1", "\u4f4d\u7f6e", "\u600e\u4e48\u8d70", "\u9644\u8fd1", "\u5174\u4e1a\u82d1", "\u77e5\u884c\u82d1", "\u5b81\u9759\u82d1", "\u660e\u7406\u82d1", "\u660e\u5fd7\u82d1", "\u98df\u5802"],
  text: "用户补充的校园位置关系（以实际校园道路和现场指引为准）：快乐食间和莘莘美食城都离兴业苑最近，位于兴业苑下方；中心食堂离知行苑（皇家宿舍）和宁静苑最近，位于风华操场边上，也在第二教学楼边上；樱花食堂离明理苑最近，离中心食堂也很近，位于中心食堂上方，步行爬约50米坡可到；滨湖餐厅位于明志苑边上，离其他宿舍和食堂相对较远。"
}];

const VIDEO_SOURCES = [
  { title: "视频：快乐食间（原兴业苑食堂）第一视角逛食堂", url: "https://v.douyin.com/H9jT29ZwX70/", keywords: ["\u5feb\u4e50\u98df\u95f4", "\u5174\u4e1a\u82d1\u98df\u5802", "\u5174\u4e1a\u82d1", "\u98df\u5802\u89c6\u9891"], text: "用户提供的抖音视频：学长以第一视角带大家看重庆邮电大学快乐食间（原兴业苑食堂）。回答快乐食间相关问题时，可将此视频放在文字介绍下方。" },
  { title: "视频：中心食堂第一视角逛食堂", url: "https://v.douyin.com/VAlhEdT96Uo/", keywords: ["\u4e2d\u5fc3\u98df\u5802", "\u4e2d\u5fc3\u98df\u5802\u89c6\u9891"], text: "用户提供的抖音视频：重邮Sunshine作品，学长以第一视角带大家逛重庆邮电大学中心食堂。回答中心食堂相关问题时，可将此视频放在文字介绍下方。" },
  { title: "视频：莘莘美食城焕新实拍", url: "https://v.douyin.com/3-dFun0-iV8/", keywords: ["\u83d8\u83d8\u7f8e\u98df\u57ce", "\u83d8\u83d8\u98df\u5802", "\u83d8\u83d8\u89c6\u9891"], text: "用户提供的抖音视频：重庆莘莘餐饮管理有限公司作品，展示重庆邮电大学莘莘美食城焕新实拍。回答莘莘美食城相关问题时，可将此视频放在文字介绍下方。" },
  { title: "视频：滨湖餐厅图文介绍", url: "https://v.douyin.com/UP_ZgVpm4ls/", keywords: ["\u6ee8\u6e56\u9910\u5385", "\u6ee8\u6e56\u98df\u5802", "\u6ee8\u6e56\u89c6\u9891"], text: "用户提供的抖音视频：重邮小罗学长作品，介绍重庆邮电大学滨湖餐厅。回答滨湖餐厅相关问题时，可将此视频放在文字介绍下方。" },
  { title: "视频：樱花食堂实拍", url: "https://v.douyin.com/RSJ2aVNFwKA/", keywords: ["\u6a31\u82b1\u98df\u5802", "\u6a31\u82b1\u98df\u5802\u89c6\u9891", "\u539f\u4e2d\u5fc3\u98df\u5802"], text: "用户提供的抖音视频：佳旭同学作品，介绍重庆邮电大学樱花食堂（原中心食堂）。回答樱花食堂相关问题时，可将此视频放在文字介绍下方。" }
];

const CONTACT_RULE = "如果用户询问自己的专业、专业课程、培养方向、转专业或专业规划，或者询问手机卡、校园流量、电话卡办理和套餐，回答最后提示：如需针对个人情况的详细解答，可以添加开发者学长微信 shz045692，由学长亲自解答。不要要求用户在聊天中提供身份证号、手机号验证码或其他敏感信息。";

app.use(express.json({ limit: "1mb" }));
app.use(express.static("."));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "freshman-qa-assistant",
    port: PORT,
    aiProvider: AI_PROVIDER,
    openaiKeyConfigured: hasOpenAIKey(),
    deepseekKeyConfigured: hasDeepSeekKey(),
    officialSources: OFFICIAL_START_URLS
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();

    if (!message) {
      return res.status(400).json({ error: "message is required" });
    }

    if (!hasProviderKey()) {
      return res.status(500).json({
        error: providerMissingKeyMessage()
      });
    }

    const sources = await collectOfficialSources(message);
    const sourceText = formatSourcesForModel(sources);

    const modelInput = `
回答特别要求：
${DINING_RULE}

${CONTACT_RULE}

用户问题：
${message}

官方网页资料：
${sourceText}

请基于官方网页资料回答。若资料不足，请说明不足，并给出下一步核验建议。
`.trim();

    const reply = await createModelReply(modelInput);

    return res.json({
      reply: reply || "我暂时没有生成有效回复，你可以换个问法再试一次。",
      sources
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "assistant request failed"
    });
  }
});

async function collectOfficialSources(query) {
  const startPages = await Promise.allSettled(
    OFFICIAL_START_URLS.map((url) => fetchOfficialPage(url))
  );

  const pages = startPages
    .filter((item) => item.status === "fulfilled" && item.value)
    .map((item) => item.value);

  const discoveredLinks = pages
    .flatMap((page) => page.links)
    .filter((url) => isOfficialUrl(url))
    .filter((url) => looksRelevantUrl(url, query))
    .slice(0, 16);

  const linkedPages = await Promise.allSettled(
    discoveredLinks.map((url) => fetchOfficialPage(url))
  );

  for (const item of linkedPages) {
    if (item.status === "fulfilled" && item.value) {
      pages.push(item.value);
    }
  }

  const rankedSources = rankPages(pages, query).slice(0, MAX_PAGES).map((page) => ({
    title: page.title,
    url: page.url,
    excerpt: makeExcerpt(page.text, query)
  }));

  const manualSources = [...MANUAL_SOURCES, ...DINING_LOCATION_SOURCES, ...VIDEO_SOURCES]
    .filter((source) => ![
      "https://jingyan.baidu.com/article/f0e83a25dd698563e491017a.html",
      "https://maps.apple.com/place?_provider=57879&place-id=H2710I3F931F4E24743",
      "https://www.hlsok.com/cq/news/67501.html",
      "https://www.hlsok.com/cq/news/67501.html#莘莘美食城",
      "https://app.gaokaozhitongche.com/newsguide/h/rX5WDAzG"
    ].includes(source.url))
    .filter((source) => source.keywords.some((keyword) => query.includes(keyword)))
    .map((source) => ({
      title: source.title,
      url: source.url,
      excerpt: source.text
    }));

  return mergeSources([...manualSources, ...rankedSources]).slice(0, MAX_PAGES);
}

async function fetchOfficialPage(url) {
  if (!isOfficialUrl(url)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "CQUPT freshman QA assistant prototype"
      }
    });

    if (!response.ok) return null;

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return null;

    const html = await response.text();
    const title = extractTitle(html) || url;
    const text = htmlToText(html);
    const links = extractLinks(html, url);

    return { title, url, text, links };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function isOfficialUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    url.hash = "";
    if (url.hostname === "mp.weixin.qq.com") {
      return ALLOWED_WECHAT_ARTICLES.has(url.toString());
    }
    return url.protocol === "https:" && OFFICIAL_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function looksRelevantUrl(rawUrl, query) {
  const url = rawUrl.toLowerCase();
  const terms = tokenize(query);
  const urlHints = ["news", "notice", "tzgg", "zs", "bkzn", "list", "info", "article", "xw"];

  return urlHints.some((hint) => url.includes(hint)) || terms.some((term) => url.includes(term));
}

function rankPages(pages, query) {
  const terms = tokenize(query);
  const uniquePages = new Map();

  for (const page of pages) {
    if (!uniquePages.has(page.url) && page.text.length > 80) {
      uniquePages.set(page.url, page);
    }
  }

  return [...uniquePages.values()]
    .map((page) => ({
      page,
      score: scorePage(page, terms)
    }))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.page);
}

function scorePage(page, terms) {
  const haystack = `${page.title}\n${page.text}`.toLowerCase();
  let score = 0;

  for (const term of terms) {
    if (page.title.toLowerCase().includes(term)) score += 8;
    if (haystack.includes(term)) score += 3;
  }

  if (/招生|新生|入学|报到|通知|本科|教务|军训|宿舍/.test(page.title)) score += 5;
  return score;
}

function formatSourcesForModel(sources) {
  if (!sources.length) {
    return "没有抓取到可用的官方网页资料。";
  }

  return sources
    .map((source, index) => {
      return `【来源 ${index + 1}】${source.title}\nURL: ${source.url}\n摘录: ${source.excerpt}`;
    })
    .join("\n\n");
}

function mergeSources(sources) {
  const merged = new Map();
  for (const source of sources) {
    if (!merged.has(source.url)) {
      merged.set(source.url, source);
    }
  }
  return [...merged.values()];
}

function makeExcerpt(text, query) {
  const terms = tokenize(query);
  const lower = text.toLowerCase();
  const hit = terms.map((term) => lower.indexOf(term)).find((index) => index >= 0);
  const start = Math.max(0, (hit ?? 0) - 260);
  return text.slice(start, start + 900).trim();
}

function tokenize(text) {
  const compact = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
  const words = compact.split(/\s+/).filter((word) => word.length >= 2);
  const chineseHints = ["新生", "入学", "报到", "宿舍", "军训", "缴费", "校园卡", "电话卡", "专业", "转专业", "招生", "录取", "通知", "教务", "课程"];
  return [...new Set([...words, ...chineseHints.filter((hint) => text.includes(hint))])];
}

function extractTitle(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["'][^>]*>/i);
  const msgTitleMatch = html.match(/var\s+msg_title\s*=\s*['"]([^'"]+)['"]/i);
  return decodeEntities(ogTitleMatch?.[1] || msgTitleMatch?.[1] || titleMatch?.[1] || "").trim();
}

function extractLinks(html, baseUrl) {
  const links = [];
  const pattern = /<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi;
  let match;

  while ((match = pattern.exec(html))) {
    try {
      const absoluteUrl = new URL(match[1], baseUrl);
      absoluteUrl.hash = "";
      links.push(absoluteUrl.toString());
    } catch {
      // Ignore malformed links.
    }
  }

  return [...new Set(links)];
}

function htmlToText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
  ).trim();
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function hasOpenAIKey() {
  const key = process.env.OPENAI_API_KEY || "";
  return Boolean(key && key !== "your_openai_api_key_here");
}

function hasDeepSeekKey() {
  const key = process.env.DEEPSEEK_API_KEY || "";
  return Boolean(key && key !== "your_deepseek_api_key_here");
}

function hasProviderKey() {
  if (AI_PROVIDER === "deepseek") return hasDeepSeekKey();
  return hasOpenAIKey();
}

function providerMissingKeyMessage() {
  if (AI_PROVIDER === "deepseek") {
    return "DEEPSEEK_API_KEY is not configured. Set AI_PROVIDER=deepseek and replace your_deepseek_api_key_here in .env with a real key.";
  }

  return "OPENAI_API_KEY is not configured. Set AI_PROVIDER=openai and replace your_openai_api_key_here in .env with a real key.";
}

async function createModelReply(input) {
  if (AI_PROVIDER === "deepseek") {
    return createDeepSeekReply(input);
  }

  return createOpenAIReply(input);
}

async function createOpenAIReply(input) {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });

  const response = await client.responses.create({
    model: MODEL,
    instructions: SYSTEM_PROMPT,
    input
  });

  return response.output_text;
}

async function createDeepSeekReply(input) {
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: input }
      ],
      stream: false
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`DeepSeek API request failed: ${response.status} ${detail}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content;
}

app.listen(PORT, () => {
  console.log(`新生答疑智能体已启动：http://localhost:${PORT}，当前模型供应商：${AI_PROVIDER}`);
});
