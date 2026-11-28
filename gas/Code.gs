/**
 * 文件翻譯工具 專用中繼 (Google Apps Script)
 * - Gemini 的 API 金鑰只放在這個 GAS 的「專案設定 → 指令碼屬性」，不會出現在網頁或 GitHub
 *
 * 指令碼屬性：
 *   GEMINI_KEY … Gemini 的 API 金鑰。多把時用逗號分開(key1,key2)，額度用完(429)或忙碌(503)會自動換下一把
 *   PASS       … (可不設)通行碼。不設＝不檢查；以後想限制使用者時再設
 *
 * op:'models' … 列出可用的 Gemini 模型
 * op:'gen'    … Gemini generateContent
 * op:'gt'     … Google 翻譯(LanguageApp，不需要金鑰，每天有次數上限)。body: { q:[…], tl:'ja'|'zh-TW'|'en' }
 */
function doGet() { return out_({ status: 200, data: { ok: true } }); }

function doPost(e) {
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var props = PropertiesService.getScriptProperties();
    var keys = String(props.getProperty('GEMINI_KEY') || '').split(/[,\s]+/).filter(function (k) { return k; });
    var key = keys[0];
    if (!key) return err_(500, 'GAS 的指令碼屬性還沒設定 GEMINI_KEY');
    var pass = String(props.getProperty('PASS') || '');
    if (pass && String(req.c || '') !== pass) return err_(401, '通行碼錯誤');
    if (req.op === 'models') {
      var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',
        { headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
      var j = safeJson_(r.getContentText());
      // モデル名と使える機能だけ返す
      var models = (j.models || []).map(function (m) { return { name: m.name, supportedGenerationMethods: m.supportedGenerationMethods }; });
      return out_({ status: r.getResponseCode(), data: { models: models } });
    }
    if (req.op === 'gt') return gtranslate_(req.body || {});
    if (req.op !== 'gen') return err_(400, 'bad op');
    var model = String(req.model || '');
    if (!/^gemini-[\w.\-]+$/.test(model)) return err_(400, 'bad model');
    // 前回うまくいったキーから順に試す。429(上限)・503/500(混雑)なら次のキーへ
    var start = parseInt(props.getProperty('KEY_IDX'), 10) || 0, g, code = 0;
    for (var i = 0; i < keys.length; i++) {
      var idx = (start + i) % keys.length;
      g = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': keys[idx] },
        payload: JSON.stringify(req.body || {}), muteHttpExceptions: true
      });
      code = g.getResponseCode();
      if ([429, 500, 503].indexOf(code) < 0) { if (idx !== start) props.setProperty('KEY_IDX', String(idx)); break; }
    }
    return out_({ status: code, data: safeJson_(g.getContentText()) });
  } catch (x) {
    return err_(500, '中繼錯誤: ' + x.message);
  }
}

function gtranslate_(b) {
  var q = (b.q || []).map(String), tl = String(b.tl || 'ja');
  if (!/^[a-zA-Z]{2}(-[a-zA-Z]{2})?$/.test(tl)) return err_(400, 'bad lang');
  if (!q.length || q.join('').length > 5000) return err_(400, 'bad q');
  var t;
  try {
    // まとめて 1 回で訳す(改行で区切る)。行数がずれたら 1 件ずつ
    t = LanguageApp.translate(q.join('\n'), '', tl).split('\n');
    if (t.length !== q.length) t = q.map(function (s) { try { return LanguageApp.translate(s, '', tl); } catch (x) { return null; } });
  } catch (x) {
    return err_(503, 'Google 翻譯錯誤: ' + x.message);
  }
  return out_({ status: 200, data: { t: t } });
}

function safeJson_(t) { try { return JSON.parse(t); } catch (e) { return { error: { message: String(t).slice(0, 200) } }; } }
function err_(s, m) { return out_({ status: s, data: { error: { message: m } } }); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
