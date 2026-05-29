/**
 * SEO Content Intelligence Engine — Google Apps Script Companion
 *
 * Setup:
 * 1. Open a Google Sheet
 * 2. Extensions > Apps Script
 * 3. Paste this code
 * 4. Set BACKEND_URL in Script Properties to your Vercel deployment URL
 * 5. Run onOpen() to add the menu
 */

var BACKEND_URL_KEY = "BACKEND_URL";

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("SEO 分析")
    .addItem("分析關鍵字", "analyzeKeyword")
    .addToUi();
}

function analyzeKeyword() {
  var ui = SpreadsheetApp.getUi();
  var result = ui.prompt(
    "SEO Entity 分析",
    "請輸入要分析的關鍵字：",
    ui.ButtonSet.OK_CANCEL
  );

  if (result.getSelectedButton() !== ui.Button.OK) return;

  var keyword = result.getResponseText().trim();
  if (!keyword) {
    ui.alert("請輸入有效的關鍵字");
    return;
  }

  var backendUrl = PropertiesService.getScriptProperties().getProperty(
    BACKEND_URL_KEY
  );
  if (!backendUrl) {
    ui.alert("請在 Script Properties 中設定 BACKEND_URL");
    return;
  }

  try {
    ui.alert("分析中，請稍候... 這可能需要 30-60 秒。");

    var response = UrlFetchApp.fetch(backendUrl + "/api/analyze", {
      method: "POST",
      contentType: "application/json",
      payload: JSON.stringify({ keyword: keyword }),
      muteHttpExceptions: true,
    });

    var data = JSON.parse(response.getContentText());

    if (response.getResponseCode() !== 200) {
      ui.alert("分析失敗: " + (data.error || "Unknown error"));
      return;
    }

    writeResultsToSheet(data.search);
    ui.alert("分析完成！結果已寫入工作表。");
  } catch (e) {
    ui.alert("錯誤: " + e.message);
  }
}

function writeResultsToSheet(search) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var serpSheet = ss.getSheetByName("SERP Results");
  if (!serpSheet) serpSheet = ss.insertSheet("SERP Results");
  serpSheet.clear();

  serpSheet.appendRow(["排名", "標題", "網址", "摘要", "Entity 數量"]);

  var serpResults = search.serp_results || [];
  serpResults.forEach(function (r) {
    serpSheet.appendRow([r.rank, r.title, r.url, r.snippet, r.entity_count]);
  });

  var entitySheet = ss.getSheetByName("Entity Details");
  if (!entitySheet) entitySheet = ss.insertSheet("Entity Details");
  entitySheet.clear();

  entitySheet.appendRow([
    "文章排名",
    "Entity 名稱",
    "Entity 類型",
    "出現次數",
  ]);

  serpResults.forEach(function (r) {
    (r.entities || []).forEach(function (e) {
      entitySheet.appendRow([r.rank, e.name, e.entity_type, e.count]);
    });
  });

  var clusterSheet = ss.getSheetByName("Topic Clusters");
  if (!clusterSheet) clusterSheet = ss.insertSheet("Topic Clusters");
  clusterSheet.clear();

  clusterSheet.appendRow(["群組名稱", "描述", "包含 Entity"]);

  (search.entity_clusters || []).forEach(function (c) {
    var entityNames = (c.entities || [])
      .map(function (e) {
        return typeof e === "string" ? e : e.name || "";
      })
      .join(", ");
    clusterSheet.appendRow([c.cluster_name, c.description, entityNames]);
  });
}
