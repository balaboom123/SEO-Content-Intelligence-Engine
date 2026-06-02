import { type Locale } from "./locale";

const dictionaries = {
  en: {
    meta: {
      title: "SEO Content Intelligence Engine",
      description:
        "Analyze Google search competitors, extract entities, cluster topics, and export findings to Google Sheets.",
    },
    common: {
      appName: "SEO Intelligence",
      languageSwitch: "Switch language",
      back: "Back",
      loading: "Loading...",
      signIn: "Sign in",
      signUp: "Sign up",
      signOut: "Sign out",
      email: "Email",
      password: "Password",
      confirmEmailNotice:
        "Please confirm your email address. Some features may stay limited until verification is complete.",
    },
    landing: {
      heading: "SEO content intelligence for competitive analysis",
      description:
        "Analyze Google top results for any keyword, extract recurring entities, group content themes, and export the full dataset to Google Sheets.",
      cta: "Start analyzing",
      features: [
        {
          title: "Top 10 SERP analysis",
          description:
            "Pull Google organic results with Serper.dev and collect the top-ranking titles, snippets, and URLs for comparison.",
        },
        {
          title: "Entity extraction",
          description:
            "Use GPT-4o-mini to identify repeated entities and compare how competitors structure topics, offers, and claims.",
        },
        {
          title: "Google Sheets export",
          description:
            "Export the processed analysis into a spreadsheet so the team can review, share, and extend the research.",
        },
      ],
    },
    auth: {
      loginTitle: "Sign in",
      loginDescription: "Sign in to continue to your SEO analysis workspace.",
      loginPending: "Signing in...",
      noAccount: "Don't have an account?",
      createAccount: "Create one",
      signupTitle: "Create account",
      signupDescription: "Create an account to start running SEO competitor analysis.",
      signupPending: "Creating account...",
      hasAccount: "Already have an account?",
      emailSentTitle: "Check your email",
      emailSentDescription:
        "We sent a confirmation link to {email}. Verify your email before returning to the dashboard.",
      backToLogin: "Back to sign in",
      passwordPlaceholder: "At least 6 characters",
    },
    dashboard: {
      newAnalysis: "New analysis",
      searchHistory: "Search history",
      keywordPlaceholder: "Enter a keyword, for example: 5G plans comparison",
      analyze: "Analyze",
      analyzing: "Analyzing...",
      historyLoading: "Loading search history...",
      historyEmpty:
        "No analyses yet. Run your first keyword analysis to populate this workspace.",
      status: {
        pending: "Pending",
        processing: "Processing",
        completed: "Completed",
        failed: "Failed",
      },
      table: {
        keyword: "Keyword",
        status: "Status",
        createdAt: "Created",
      },
      resultTitle: 'Analysis: "{keyword}"',
      resultMissing: "Analysis result not found.",
      deleteConfirm:
        "Delete this analysis? This action cannot be undone.",
      export: "Export to Google Sheets",
      exporting: "Exporting...",
      exportReady: "Your Google Sheets export is ready.",
      serpSection: "Top 10 SERP results",
      serpTable: {
        rank: "Rank",
        result: "Result",
        entityCount: "Entity count",
        topEntities: "Top entities",
      },
      entityTypes: {
        telecom_brand: "Telecom brand",
        price: "Price",
        plan_feature: "Plan feature",
        contract_term: "Contract term",
        speed: "Speed",
        data_limit: "Data limit",
        promotion: "Promotion",
      },
      charts: {
        byResultTitle: "Entity count by result",
        byResultTooltip: "Entity count",
        byTypeTitle: "Entity type distribution",
        clustersTitle: "Entity clusters",
      },
    },
  },
  zh: {
    meta: {
      title: "SEO 內容情報分析平台",
      description:
        "分析 Google 搜尋競品、擷取實體關鍵詞、分群主題，並匯出到 Google Sheets。",
    },
    common: {
      appName: "SEO Intelligence",
      languageSwitch: "切換語言",
      back: "返回",
      loading: "載入中...",
      signIn: "登入",
      signUp: "註冊",
      signOut: "登出",
      email: "Email",
      password: "密碼",
      confirmEmailNotice:
        "請先完成 Email 驗證，驗證前部分功能可能會受到限制。",
    },
    landing: {
      heading: "SEO 競品內容情報分析",
      description:
        "輸入任一關鍵字，分析 Google 前段排名內容，擷取重複出現的實體、整理主題分群，並匯出完整資料到 Google Sheets。",
      cta: "開始分析",
      features: [
        {
          title: "SERP 前 10 名分析",
          description:
            "透過 Serper.dev 抓取 Google 自然搜尋結果，快速比較標題、摘要與排名頁面。",
        },
        {
          title: "Entity 實體擷取",
          description:
            "使用 GPT-4o-mini 辨識競品內容中重複出現的品牌、價格、方案特色與其他重要實體。",
        },
        {
          title: "匯出 Google Sheets",
          description:
            "將分析結果整理成試算表，方便團隊分享、審查與後續延伸研究。",
        },
      ],
    },
    auth: {
      loginTitle: "登入",
      loginDescription: "登入後繼續使用 SEO 分析工作台。",
      loginPending: "登入中...",
      noAccount: "還沒有帳號？",
      createAccount: "立即註冊",
      signupTitle: "註冊",
      signupDescription: "建立帳號後即可開始執行 SEO 競品分析。",
      signupPending: "註冊中...",
      hasAccount: "已經有帳號？",
      emailSentTitle: "請確認你的信箱",
      emailSentDescription:
        "我們已將驗證連結寄到 {email}，完成驗證後再返回儀表板。",
      backToLogin: "返回登入",
      passwordPlaceholder: "至少 6 個字元",
    },
    dashboard: {
      newAnalysis: "新的分析",
      searchHistory: "搜尋紀錄",
      keywordPlaceholder: "輸入關鍵字，例如：5G 資費比較",
      analyze: "開始分析",
      analyzing: "分析中...",
      historyLoading: "載入搜尋紀錄中...",
      historyEmpty: "目前還沒有分析紀錄，先執行第一個關鍵字分析吧。",
      status: {
        pending: "等待中",
        processing: "處理中",
        completed: "已完成",
        failed: "失敗",
      },
      table: {
        keyword: "關鍵字",
        status: "狀態",
        createdAt: "建立時間",
      },
      resultTitle: '分析結果：「{keyword}」',
      resultMissing: "找不到這筆分析結果。",
      deleteConfirm: "確定要刪除這筆分析嗎？此操作無法復原。",
      export: "匯出到 Google Sheets",
      exporting: "匯出中...",
      exportReady: "Google Sheets 已建立完成。",
      serpSection: "SERP 前 10 名結果",
      serpTable: {
        rank: "排名",
        result: "結果",
        entityCount: "實體數量",
        topEntities: "主要實體",
      },
      entityTypes: {
        telecom_brand: "電信品牌",
        price: "價格",
        plan_feature: "方案特色",
        contract_term: "合約期限",
        speed: "速度",
        data_limit: "流量限制",
        promotion: "促銷活動",
      },
      charts: {
        byResultTitle: "各結果的 Entity 數量",
        byResultTooltip: "Entity 數量",
        byTypeTitle: "Entity 類型分布",
        clustersTitle: "Entity 分群",
      },
    },
  },
} as const;

export function getCopy(locale: Locale) {
  return dictionaries[locale];
}
