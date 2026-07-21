# 重庆邮电大学新生答疑智能体

这是一个“前端聊天页面 + Node 后端 + 多模型 API + 学校官网资料检索”的新生答疑智能体原型。

后端会优先抓取重庆邮电大学官方域名资料，再把网页摘录和用户问题一起交给 OpenAI 总结。回答中会要求附上参考来源。

## 官方来源

当前只允许抓取这些官方入口：

- https://www.cqupt.edu.cn/
- https://zs.cqupt.edu.cn/
- https://jw.cqupt.edu.cn/
- https://mp.weixin.qq.com/s/ZzKZvtg0jT8gyYCL5GXffQ
- https://mp.weixin.qq.com/s/3qMyMQ71g9G3qrleR6w45w
- https://mp.weixin.qq.com/s/uKldtp_yxBKC_zlp_cKXIQ
- https://mp.weixin.qq.com/s/nPxcDdoT_mdxztZmIlyM9Q
- https://mp.weixin.qq.com/s/NRmaQPPKk1bcADsu2IdawQ
- https://mp.weixin.qq.com/s/bf9WruzAaAe2az4KPOgOWw

不会抓取登录后的系统，也不要让用户在聊天里提交身份证号、验证码、银行卡、密码等敏感信息。

## 手动补充资料

- 2026级本科新生：9月12日、9月13日报到注册；9月16日到9月30日军训；10月8日正常行课。

## 运行方式

1. 安装依赖：

```powershell
npm.cmd install
```

2. 复制环境变量文件：

```powershell
Copy-Item .env.example .env
```

3. 打开 `.env`，选择模型供应商并填入对应 API Key。

使用 DeepSeek：

```env
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=你的_deepseek_api_key
DEEPSEEK_MODEL=deepseek-chat
PORT=3001
SCHOOL_MAX_PAGES=6
```

使用 OpenAI：

```env
AI_PROVIDER=openai
OPENAI_API_KEY=你的_openai_api_key
OPENAI_MODEL=gpt-5
PORT=3001
SCHOOL_MAX_PAGES=6
```

4. 启动：

```powershell
npm.cmd start
```

Windows 上也可以直接双击 `start-local.cmd` 启动。

5. 浏览器打开：

```text
http://localhost:3001
```

## 注意

- 不要把 `.env` 上传到公开仓库。
- 不要在前端代码里写 API Key。
- 报到时间、宿舍分配、缴费、军训安排、校内系统、真实资费等内容必须以学校官方通知、辅导员或人工最新说明为准。
