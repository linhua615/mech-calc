# 机械工具箱（mech-calc）

面向机械专业学生的免费在线计算、查表与选型工具集。纯 HTML/CSS/JavaScript 实现，核心计算无需后端；配置 Supabase 后可启用账号、收藏、计算历史和输入同步。

线上地址：<https://linhua615.github.io/mech-calc/>

## 功能

- 26 个计算工具：覆盖机械设计、公差、轴承、螺栓、传动、钣金，以及材料力学、压杆稳定、流体阻力、泵功率、理想气体、卡诺循环、导热和电工基础。
- 7 个资料/选型页：粗糙度、热处理、表面处理、焊接符号、型材、O 形圈、联轴器。
- 共 33 个工具；首页搜索支持名称、简介、学科分类和关键词，移动端适配，采用原创星穹机甲风 HUD、Three.js 粒子/线框齿轮背景与微动效。
- 计算器支持生成打印报告，可在浏览器打印窗口中另存为 PDF。
- Vercount PV/UV 统计，以及 `tool_view`、`calc_use`、搜索、收藏、保存历史、PDF 导出等事件层。
- 可选账号云同步：邮箱注册登录、收藏、计算历史、最近输入自动保存。
- 注册需同意隐私政策与用户协议；账号页支持个人数据 JSON 导出、清空云端业务数据和账号注销说明。
- “工图老师”支持上传工程图、教材照片或草图，进行读图、公差、建模顺序和题目思路答疑；服务端代理模型调用并按用户/全站限额，问答记录可在账号中心管理。
- 唯一超级管理员可在账号页进入 `/admin.html` 命令方块，只读查看用户、收藏、历史和输入状态统计；前端不提供任意 SQL 或密钥访问。

## 本地运行

直接打开 `index.html` 即可使用基础计算。浏览器自动化或部分浏览器安全策略要求 HTTP 时，可在项目目录启动任意静态服务器，例如：

```bash
npx serve .
```

## 账号与统计配置

云同步和 Clarity 行为统计需要自行填写免费服务密钥，步骤见 [`账号统计配置.md`](./账号统计配置.md)。

Supabase 数据库初始化脚本：[`supabase-schema.sql`](./supabase-schema.sql)。

工图老师还需部署 Edge Function 和百炼 Key，步骤见 [`工图老师部署.md`](./工图老师部署.md)。

未配置密钥时，网站仍可正常计算；收藏和“保存历史”会引导到配置说明页。

## 目录结构

```text
index.html              首页
tool.html               工具详情页
me.html                 账号、收藏与历史
drawing-teacher.html    工图老师页面
assets/tools.js         工具清单
assets/calcs.js         计算器字段与公式
assets/guides.js        资料页内容
assets/app.js           详情页渲染与交互
assets/auth.js          Supabase 账号与云数据
assets/drawing-teacher.js 工图老师前端逻辑
assets/me.js            账号页逻辑
supabase/functions/drawing-teacher/index.ts 工图老师安全代理与限额函数
assets/track.js         统计事件层
assets/config.js        站点密钥配置（需自行填写）
```

> 注意：所有计算结果仅用于学习、课程设计和结构初估，不能替代正式工程校核与现行标准。
