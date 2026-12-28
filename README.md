> **⚠ 2026-12-28 起停用，改用 AI 照規則做。資料沒有刪，預定保留到 2027-02-04 再決定要不要刪。需要的人請聯絡營業部。**
>
> 恢復方法：還原停用的那個 commit（`git revert`），或把網頁檔換回停用前的版本 `a8cd8df`（index.html）。

# 文件翻譯工具 (doc-translator)

Word・Excel・PowerPoint・PDF 的中日英翻譯網頁（GitHub Pages）＋ GAS 中繼（Gemini、Google 翻譯備援）。

## 檔案
- `index.html`：網頁本體。檔案只在瀏覽器裡處理，不會上傳。
- `glossary.txt`：名詞對照表（每行「台灣說法=日文說法」，多種說法用「、」分開）。改這個檔案就會套用到翻譯。
- `gas/Code.gs`：GAS 中繼。貼到 GAS 專案，部署成網頁應用程式（存取權：所有人），把 /exec 網址填到 `index.html` 的 `PROXY`。

## GAS 指令碼屬性
- `GEMINI_KEY`：Gemini API 金鑰（多把用逗號分開）。**金鑰只放這裡，絕不寫進 repo。**
- `PASS`：可不設。要限制使用者時再設，並填到 `index.html` 的 `CODE`。
