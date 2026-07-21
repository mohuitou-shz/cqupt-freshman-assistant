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

const LEARNING_SOURCES = [{
  title: "用户推荐：大学规划入门视频《大学所有黑话、潜规则》",
  url: "https://b23.tv/CnML8Qi",
  keywords: ["\u5927\u5b66\u89c4\u5212", "\u5b66\u4e1a\u89c4\u5212", "\u5b66\u4e60\u89c4\u5212", "\u5927\u5b66\u9ed1\u8bdd", "\u5927\u5b66\u6f5c\u89c4\u5219", "\u51c6\u5927\u4e00"],
  text: "用户推荐的哔哩哔哩视频《一口气速刷！大学所有黑话、潜规则！准大一必看！》，适合作为大学规划和新生入学认知的补充材料。该视频为第三方内容，不代表学校官方观点。"
}];

const TRANSFER_SOURCES = [
  {
    title: "2026年本科生转专业工作通知（用户提供文件）",
    url: "/assets/docs/transfer-notice-2026.docx",
    keywords: ["\u8f6c\u4e13\u4e1a", "\u8f6c\u4e13", "\u4e13\u4e1a\u8c03\u6574", "\u6559\u52a1\u5728\u7ebf", "\u8f6c\u4e13\u4e1a\u62a5\u540d"],
    text: "根据用户提供的《关于开展2026年本科学生转专业工作的通知》：申请对象为2024级、2025级在校本科学生；已有获准转专业记录、招生时有特殊要求的部分学生、专升本学生、第二学士学位学生不能申请。每人可填报两个专业志愿，遵循转出自愿、转入考核原则。2026年时间安排：3月31日—4月7日通过教务在线填报志愿；4月13日前完成第一志愿考核录取；4月15日前完成第二志愿考核录取；4月20日前教务处审核、公示名单。正式录取后自2026年秋季学期起到转入学院注册，按转入专业学费标准缴费，并按培养方案办理学分认定和补修。具体以教务处正式通知为准。"
  },
  {
    title: "2026年转专业计划接收人数表（用户提供文件）",
    url: "/assets/docs/transfer-quota-2026.pdf",
    keywords: ["\u8f6c\u4e13\u4e1a", "\u8f6c\u4e13\u4e1a\u540d\u989d", "\u63a5\u6536\u4eba\u6570", "\u8f6c\u4e13\u4e1a\u8ba1\u5212", "\u54ea\u4e2a\u4e13\u4e1a\u53ef\u4ee5\u8f6c"],
    text: "用户提供的2026年计划表显示：2024级计划合计接收202人，2025级计划合计接收370人。表格涵盖通信与信息工程、电子科学与工程、计算机科学与技术、外国语、经济管理、现代邮政、生命健康信息科学与工程、网络空间安全与信息法、自动化、数学与统计、传媒艺术、人工智能、集成电路等学院及专业。具体专业名额应以该表和最新教务处通知为准。"
  },
  {
    title: "各学院2026年转专业考核录取方案（用户提供文件）",
    url: "/assets/docs/transfer-assessment-2026.pdf",
    keywords: ["\u8f6c\u4e13\u4e1a", "\u8f6c\u4e13\u4e1a\u8003\u6838", "\u8f6c\u4e13\u4e1a\u9762\u8bd5", "\u8f6c\u4e13\u4e1a\u6761\u4ef6", "\u8003\u6838\u5f55\u53d6", "\u9762\u8bd5\u6210\u7ee9"],
    text: "用户提供的各学院考核方案包含通信与信息工程、电子科学与工程、经济管理、计算机科学与技术、外国语、生命健康信息科学与工程、网络空间安全与信息法、自动化、数学与统计、传媒艺术、人工智能、集成电路、现代邮政等学院的具体条件。不同学院可能对绩点、必修课成绩、补考/重修记录、面试成绩、专业基础、科创加分和英语成绩有不同要求；例如部分学院要求面试不低于60分，通信学院方案包含必修课加权平均成绩、面试和科创加分。回答具体学院时应以用户提供的对应学院方案和教务处最新通知为准，不要用一个学院的条件推断其他学院。"
  }
];

const STUDENT_UNION_SOURCES = [{
  title: "用户补充：重邮学生会部门与军训纳新流程",
  url: "user-provided://cqupt-student-union-guide",
  keywords: ["\u5b66\u751f\u4f1a", "\u6821\u7ea7\u5b66\u751f\u4f1a", "\u9662\u7ea7\u5b66\u751f\u4f1a", "\u5ba3\u4f20\u90e8", "\u6587\u5a31\u90e8", "\u4f53\u80b2\u90e8", "\u751f\u6d3b\u90e8", "\u9752\u534f\u90e8", "\u7efc\u5408\u529e\u516c\u5ba4", "\u79d1\u534f\u90e8", "\u5b66\u4e60\u90e8", "\u7ec4\u7ec7\u90e8", "\u7eb3\u65b0", "\u519b\u8bad"],
  text: "用户补充信息：学生会分为校级和院级，部门包括宣传部、文娱部、体育部、生活部、青协部、综合办公室、科协部、学习部、组织部。各部门通常在军训期间统一纳新，招新QQ群二维码一般由辅导员发到专业群。流程通常为：1.向负责人QQ邮箱投递简历；2.军训期间根据通知参加部门负责人面试；3.约1—2天公布结果，通过后担任对应部门干事。具体部门设置、时间和通知方式以当年学生会及辅导员通知为准。"
}];

const CAMPUS_CARD_SOURCES = [{
  title: "用户补充：重邮学生卡与运营商校园电话流量卡说明",
  url: "user-provided://cqupt-campus-card-guide",
  keywords: ["\u6821\u56ed\u5361", "\u5b66\u751f\u5361", "\u7535\u8bdd\u5361", "\u6d41\u91cf\u5361", "\u6821\u56ed\u7f51", "\u6559\u52a1\u5728\u7ebf", "VPN", "\u529e\u5361", "\u8fd0\u8425\u5546", "\u79fb\u52a8", "\u7535\u4fe1", "\u8054\u901a"],
  text: "用户补充信息：重邮校园卡相关内容可分为两类。第一类是学生卡，学校在新生报到时统一发放，可用于食堂消费、洗澡刷热水等校园生活场景。第二类是移动、电信、联通等运营商推出的校园电话流量卡，通常用于手机通信，并可能与校园网接入服务关联；具体能否接入、套餐流量、月租、办理条件和优惠活动以学校及运营商当期规则为准。校园网是校内无线网络，教务在线等学校系统的访问方式可能受校园网、VPN和访问名额影响；抢课等高峰期是否能连接、是否需要VPN，应以学校网络中心和教务处通知为准。开发者学长可提供校园电话流量卡办理咨询和福利说明，用户可添加微信 shz045692 进一步了解；不要在聊天中提供身份证号、验证码、银行卡或密码。"
}];

const CONTACT_RULE = "如果用户询问自己的专业、专业课程、培养方向、转专业或专业规划，或者询问手机卡、校园流量、电话卡办理和套餐，回答最后提示：如需针对个人情况的详细解答，可以添加开发者学长微信 shz045692，由学长亲自解答。涉及校园卡时，先区分学校统一发放的学生卡与运营商校园电话流量卡，再说明校园网、教务在线、VPN和套餐信息；不要把用户补充的营销福利说成学校官方保证，具体以学校、运营商和学长实际说明为准。对于大学规划问题，可补充推荐用户提供的B站视频；如用户咨询加微信后领取课程，应明确这是推荐方提供的活动信息，是否免费、课程价值和领取条件以学长实际说明为准。不要要求用户在聊天中提供身份证号、手机号验证码或其他敏感信息。";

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

  const manualSources = [...MANUAL_SOURCES, ...DINING_LOCATION_SOURCES, ...VIDEO_SOURCES, ...LEARNING_SOURCES, ...CAMPUS_CARD_SOURCES, ...TRANSFER_SOURCES, ...STUDENT_UNION_SOURCES]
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
