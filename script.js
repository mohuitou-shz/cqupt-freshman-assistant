const messages = document.querySelector("#messages");
const form = document.querySelector("#chatForm");
const input = document.querySelector("#userInput");
const clearBtn = document.querySelector("#clearBtn");

window.setTimeout(() => {
  document.body.classList.add("splash-done");
}, 3400);

const fallbackKnowledge = [
  {
    keywords: ["报到", "开学", "入学", "准备", "材料", "通知书", "证件"],
    answer:
      "2026级本科新生时间线：9月12日、9月13日报到注册；9月16日到9月30日军训；10月8日正常行课。报到前可以准备录取通知书、身份证、通知书里要求的档案/党团材料、证件照、缴费凭证和基础生活用品。最终以学校官方通知和辅导员通知为准。"
  },
  {
    keywords: ["宿舍", "寝室", "床", "被子", "空调", "洗澡", "生活用品"],
    answer:
      "宿舍用品建议先带刚需：床上用品、洗漱用品、拖鞋、衣架、插线板、台灯、收纳盒和常用药。大件东西可以到校后看宿舍尺寸再买。电器功率、床铺尺寸、热水规则要等官方或辅导员确认。"
  },
  {
    keywords: ["军训", "防晒", "鞋垫", "训练", "迷彩", "中暑"],
    answer:
      "2026级本科新生军训时间是9月16日到9月30日。可以提前准备防晒、纸巾、湿巾、水杯、舒适鞋垫、透气袜子和少量常用药。训练当天别空腹，身体不舒服及时报告。服装领取和请假规则以学院/辅导员通知为准。"
  },
  {
    keywords: ["学习", "专业", "绩点", "转专业", "保研", "竞赛", "考研", "课程"],
    answer:
      "大一学习先稳住基础课节奏：高数、英语、程序设计/专业基础课尽量别拖。每周固定复盘，别等期末补。转专业、保研、竞赛等要看学院当年文件和培养方案。"
  },
  {
    keywords: ["校园卡", "电话卡", "流量", "套餐", "月租", "办卡", "资费"],
    answer:
      "校园卡/电话卡建议先问清月租、流量、优惠期、合约期、注销方式、领取地点，以及是否必须办理。涉及真实资费和实名办理时，以最新套餐说明和人工确认为准。"
  },
  {
    keywords: ["人工", "转人工", "微信", "学长", "开发者", "联系", "二维码"],
    answer:
      "可以转人工。开发者学长微信：shz045692。你也可以在页面左侧“转人工”卡片里扫码添加。添加时可以备注：重邮新生答疑。"
  }
];

function addMessage(role, text, sources = []) {
  const item = document.createElement("div");
  item.className = `message ${role}`;

  const body = document.createElement("div");
  body.className = "message-body";
  body.textContent = text;
  item.appendChild(body);

  if (role === "assistant" && sources.some((source) =>
    source?.url && !source.url.startsWith("user-provided://")
  )) {
    item.appendChild(createSources(sources));
  }

  messages.appendChild(item);
  messages.scrollTop = messages.scrollHeight;
}

function addLearningCardNotice() {
  const notice = document.createElement("div");
  notice.className = "learning-card-notice";
  notice.innerHTML = "校园卡办理提示：如需办理校园卡，请联系开发者学长：<strong>shz045692</strong>。<br>大学规划补充：可参考 <a href=\"https://b23.tv/CnML8Qi\" target=\"_blank\" rel=\"noreferrer\">B站《大学所有黑话、潜规则》</a>。课程领取活动及具体条件请以学长实际说明为准。";
  messages.appendChild(notice);
  messages.scrollTop = messages.scrollHeight;
}

function createSources(sources) {
  const wrapper = document.createElement("div");
  wrapper.className = "sources";

  const visibleSources = sources.filter((source) =>
    source?.url && !source.url.startsWith("user-provided://")
  );
  if (!visibleSources.length) return wrapper;

  const title = document.createElement("div");
  title.className = "sources-title";
  title.textContent = "参考来源";
  wrapper.appendChild(title);

  for (const source of visibleSources.slice(0, 6)) {
    const link = document.createElement("a");
    link.className = "source-card";
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noreferrer";

    const name = document.createElement("span");
    name.className = "source-name";
    name.textContent = source.title || source.url;

    const url = document.createElement("span");
    url.className = "source-url";
    url.textContent = source.url;

    link.appendChild(name);
    link.appendChild(url);
    wrapper.appendChild(link);
  }

  return wrapper;
}

function fallbackReply(text) {
  const normalized = text.trim().toLowerCase();
  const matched = fallbackKnowledge.find((item) =>
    item.keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))
  );

  if (matched) {
    return matched.answer;
  }

  return "我先按新生入学答疑来理解你的问题。你可以问：报到要准备什么、宿舍要带什么、军训注意什么、大一学习怎么规划、校园卡怎么办。";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  addMessage("user", text);
  input.value = "";

  const loading = document.createElement("div");
  loading.className = "message assistant loading";
  loading.textContent = "正在检索重邮官方网页...";
  messages.appendChild(loading);
  messages.scrollTop = messages.scrollHeight;

  try {
    const data = await askAssistant(text);
    loading.remove();
    addMessage("assistant", data.reply, data.sources || []);
    if (/(大学规划|大学计划|学习规划|学习计划|学业规划|学业计划|专业规划|专业计划|学习安排)/.test(text)) {
      addLearningCardNotice();
    }
  } catch (error) {
    loading.remove();
    addMessage("assistant", `${error.message}\n\n${fallbackReply(text)}`);
  }
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.dataset.prompt;
    form.requestSubmit();
  });
});

clearBtn.addEventListener("click", () => {
  messages.innerHTML = "";
  addWelcome();
});

async function askAssistant(text) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ message: text })
  });

  if (!response.ok) {
    let message = "后端 API 请求失败。";
    try {
      const errorData = await response.json();
      if (errorData?.error) {
        message = `后端提示：${errorData.error}`;
      }
    } catch {
      // Keep the generic message.
    }
    throw new Error(message);
  }

  const data = await response.json();
  return {
    reply: data.reply || fallbackReply(text),
    sources: Array.isArray(data.sources) ? data.sources : []
  };
}

function addWelcome() {
  addMessage(
    "assistant",
    "你好，我是重庆邮电大学新生答疑智能体。你可以问我报到准备、宿舍生活、军训提醒、学习规划、校园卡等问题。"
  );
}

addWelcome();

const youbaoPet = document.querySelector(".youbao-pet");
if (youbaoPet) {
  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  youbaoPet.addEventListener("pointerdown", (event) => {
    dragging = true;
    youbaoPet.classList.add("dragging");
    const rect = youbaoPet.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    youbaoPet.setPointerCapture(event.pointerId);
  });

  youbaoPet.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const maxX = window.innerWidth - youbaoPet.offsetWidth - 8;
    const maxY = window.innerHeight - youbaoPet.offsetHeight - 8;
    const left = Math.max(8, Math.min(maxX, event.clientX - offsetX));
    const top = Math.max(8, Math.min(maxY, event.clientY - offsetY));
    youbaoPet.style.left = `${left}px`;
    youbaoPet.style.top = `${top}px`;
    youbaoPet.style.right = "auto";
    youbaoPet.style.bottom = "auto";
  });

  const stopDragging = (event) => {
    if (!dragging) return;
    dragging = false;
    youbaoPet.classList.remove("dragging");
    if (youbaoPet.hasPointerCapture(event.pointerId)) {
      youbaoPet.releasePointerCapture(event.pointerId);
    }
  };

  youbaoPet.addEventListener("pointerup", stopDragging);
  youbaoPet.addEventListener("pointercancel", stopDragging);
}
