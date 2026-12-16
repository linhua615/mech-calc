# 机械工具箱（mech-calc）

面向机械专业学生的免费在线计算、查表与选型工具集。纯 HTML/CSS/JavaScript 实现，核心计算无需后端；配置 Supabase 后可启用账号、收藏、计算历史和输入同步。

线上地址：<https://linhua615.github.io/mech-calc/>

## 功能

- 14 个计算工具：轴径、齿轮、螺纹、重量、螺栓、轴承寿命、轴承代号、弹簧、气缸/油缸、传动、带传动、平键、钣金展开、公差配合。
- 7 个资料/选型页：粗糙度、热处理、表面处理、焊接符号、型材、O 形圈、联轴器。
- 首页搜索、移动端适配、动漫机械风界面。
- Vercount PV/UV 统计，以及 `tool_view`、`calc_use`、搜索、收藏、保存历史等事件层。
- 可选账号云同步：邮箱注册登录、收藏、计算历史、最近输入自动保存。

## 本地运行

直接打开 `index.html` 即可使用基础计算。浏览器自动化或部分浏览器安全策略要求 HTTP 时，可在项目目录启动任意静态服务器，例如：

```bash
npx serve .
```

## 账号与统计配置

云同步和 Clarity 行为统计需要自行填写免费服务密钥，步骤见 [`账号统计配置.md`](./账号统计配置.md)。

Supabase 数据库初始化脚本：[`supabase-schema.sql`](./supabase-schema.sql)。

未配置密钥时，网站仍可正常计算；收藏和“保存历史”会引导到配置说明页。

## 目录结构

```text
index.html              首页
tool.html               工具详情页
me.html                 账号、收藏与历史
assets/tools.js         工具清单
assets/calcs.js         计算器字段与公式
assets/guides.js        资料页内容
assets/app.js           详情页渲染与交互
assets/auth.js          Supabase 账号与云数据
assets/me.js            账号页逻辑
assets/track.js         统计事件层
assets/config.js        站点密钥配置（需自行填写）
```

> 注意：所有计算结果仅用于学习、课程设计和结构初估，不能替代正式工程校核与现行标准。
