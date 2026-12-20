// Supabase Edge Function: drawing-teacher
// 浏览器只调用本函数；模型 API Key 与上游地址保存在 Supabase Secrets 中。
//
// 需要配置：
//   QWEN_API_KEY=百炼 API Key
// 可选：
//   QWEN_MODEL=qwen3-vl-plus
//   QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
//   DRAWING_USER_DAILY_LIMIT=2
//   DRAWING_GLOBAL_DAILY_LIMIT=100

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const QUESTION_PROMPTS: Record<string, string> = {
  read: "用户主要想读懂这张图。请先判断零件/装配类型、视图关系和投影法，再解释关键尺寸、公差、粗糙度、基准和技术要求。",
  check: "用户主要想检查图纸问题。请重点查找漏标、封闭尺寸链、公差明显不合理、视图/投影矛盾、粗糙度或基准缺失等风险；不确定的地方必须标为“需人工确认”，不要把猜测当成错误。",
  model: "用户主要想知道建模顺序。请给出从基准、主体特征到孔槽、圆角、阵列和工程图的可执行步骤，并说明哪些尺寸应作为关键约束。",
  homework: "用户主要想解工程制图/机械设计题。请按已知条件、公式或作图步骤、代入过程、最终答案和易错点讲解；如果图中数字看不清，先列出需要用户补充的信息。",
  general: "请作为耐心的机械制图老师，结合图片和文字回答用户问题。",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function isValidImageDataUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(value)
    && value.length <= 4_500_000;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "只支持 POST 请求。" }, 405);
  }

  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResponse({ error: "请先登录后再使用工图老师。", code: "NOT_LOGGED_IN" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: "服务端 Supabase 环境变量未配置。", code: "SERVER_CONFIG_MISSING" }, 500);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse({ error: "登录状态已失效，请重新登录。", code: "INVALID_TOKEN" }, 401);
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "请求内容不是有效 JSON。" }, 400);
  }

  const image = payload?.image;
  const question = String(payload?.question || "").trim().slice(0, 1200);
  const questionType = String(payload?.questionType || "general");

  if (!isValidImageDataUrl(image)) {
    return jsonResponse({
      error: "请上传压缩后的 JPG、PNG 或 WebP 图片（建议小于 3MB）。",
      code: "INVALID_IMAGE",
    }, 400);
  }

  if (!QUESTION_PROMPTS[questionType]) {
    return jsonResponse({ error: "问题类型无效。" }, 400);
  }

  const apiKey = Deno.env.get("QWEN_API_KEY");
  if (!apiKey) {
    return jsonResponse({
      error: "AI 服务尚未配置 QWEN_API_KEY，请在 Supabase Edge Secrets 中添加后部署函数。",
      code: "AI_KEY_MISSING",
    }, 501);
  }

  const model = Deno.env.get("QWEN_MODEL") || "qwen3-vl-plus";
  const userLimit = Number(Deno.env.get("DRAWING_USER_DAILY_LIMIT") || 2);
  const globalLimit = Number(Deno.env.get("DRAWING_GLOBAL_DAILY_LIMIT") || 100);

  let quota: any = null;
  try {
    const { data: quotaData, error: quotaError } = await userClient.rpc(
      "consume_drawing_quota",
      {
        p_daily_limit: Number.isFinite(userLimit) ? userLimit : 2,
        p_global_daily_limit: Number.isFinite(globalLimit) ? globalLimit : 100,
        p_model: model,
      },
    );

    if (quotaError) {
      return jsonResponse({
        error: "额度服务未就绪，请先执行工图老师数据库脚本。",
        code: "QUOTA_RPC_ERROR",
        detail: quotaError.message,
      }, 500);
    }

    quota = quotaData;
    if (!quota?.allowed) {
      const message = quota.reason === "GLOBAL_DAILY_LIMIT"
        ? "今天全站免费体验额度已用完，明天再试；后续会开放会员额度。"
        : `今天的免费提问次数已用完（${quota.limit} 次/天），明天自动恢复。`;
      return jsonResponse({ error: message, code: quota.reason || "LIMITED", quota }, 429);
    }
  } catch (error) {
    return jsonResponse({
      error: "额度校验失败，请确认数据库函数已创建。",
      code: "QUOTA_CHECK_FAILED",
      detail: error instanceof Error ? error.message : String(error),
    }, 500);
  }

  const baseUrl = (Deno.env.get("QWEN_BASE_URL")
    || "https://dashscope.aliyuncs.com/compatible-mode/v1").replace(/\/$/, "");

  const systemPrompt = [
    "你是“机械工具箱”网站内置的工图答疑老师，面向中国机械类本科生和初级工程师。",
    "必须遵守：",
    "1. 只依据用户提供的图片和文字回答；图面模糊、被遮挡或数字无法确认时，明确写“无法确认”，禁止编造尺寸、公差、材料和技术要求。",
    "2. 输出简体中文 Markdown，结构清晰，避免空泛套话；涉及计算时列出公式、代入和单位。",
    "3. 区分“图面事实”“工程推断”“需要人工复核”。不要把 AI 判断说成正式审定结果。",
    "4. 不提供可直接用于加工、检验、签收或承担工程责任的最终签字图纸；重要设计必须由具备资质的人员按现行标准复核。",
    "5. 如果图片与机械工程图、零件照片、草图、教材题目无关，礼貌说明本功能只处理工图和机械学习问题。",
    "6. 优先使用中国机械专业常用术语，并在必要时解释第一角/第三角投影、公差配合、形位公差、粗糙度、基准和剖视等概念。",
    "",
    QUESTION_PROMPTS[questionType],
    "",
    "默认使用以下结构，可按问题删减：",
    "## 1. 图面判断",
    "## 2. 关键信息整理",
    "## 3. 分步讲解 / 建模顺序",
    "## 4. 风险与需人工复核项",
    "## 5. 下一步建议",
  ].join("\n");

  const userText = [
    question ? `用户补充说明：${question}` : "用户没有额外文字，请根据图片判断最可能的问题并讲解。",
    "请控制在 1200 个汉字以内，优先给出可执行步骤。",
  ].join("\n");

  let upstream: Response;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 70_000);
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1600,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: userText },
              { type: "image_url", image_url: { url: image } },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch (error) {
    return jsonResponse({
      error: "模型服务连接超时或网络异常，请稍后重试。",
      code: "UPSTREAM_NETWORK_ERROR",
      detail: error instanceof Error ? error.message : String(error),
      quota,
    }, 502);
  }

  const rawText = await upstream.text();
  if (!upstream.ok) {
    let detail = rawText.slice(0, 1200);
    try {
      const errJson = JSON.parse(rawText);
      detail = errJson?.error?.message || errJson?.message || detail;
    } catch { /* 保留文本 */ }
    return jsonResponse({
      error: "模型服务返回错误，请检查模型名称、API Key 和百炼开通状态。",
      code: "UPSTREAM_ERROR",
      detail,
      quota,
    }, 502);
  }

  let answer = "";
  try {
    const data = JSON.parse(rawText);
    answer = data?.choices?.[0]?.message?.content || "";
    if (Array.isArray(answer)) {
      answer = answer.map((part: any) => part?.text || "").join("\n");
    }
  } catch {
    return jsonResponse({ error: "模型返回内容无法解析。", code: "UPSTREAM_PARSE_ERROR", quota }, 502);
  }

  if (!answer.trim()) {
    return jsonResponse({ error: "模型没有返回有效内容，请换一张更清晰的图或补充问题。", code: "EMPTY_ANSWER", quota }, 502);
  }

  return jsonResponse({ answer, model, quota });
});
