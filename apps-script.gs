/**
 * Приём анкет гостей в Google Таблицу.
 * Вставляется в Расширения → Apps Script (из самой таблицы). Инструкция — в README.md.
 */
var SHEET_NAME   = "Ответы";
var TIMEZONE     = "Asia/Yekaterinburg";
var NOTIFY_EMAIL = "";   // необязательно: почта, на которую приходит письмо о каждом новом ответе

var HEADERS = ["Дата и время", "Имя и фамилия", "Придёт?"];

// Запустить ОДИН раз вручную: создаёт лист, заголовки и итоги.
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sh.clear();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight("bold").setBackground("#4a2c24").setFontColor("#ffffff");
  sh.setFrozenRows(1);
  sh.setColumnWidths(1, 1, 130); sh.setColumnWidths(2, 1, 220);
  sh.setColumnWidths(3, 1, 150); sh.setColumnWidths(4, 1, 220); sh.setColumnWidths(5, 1, 110);
  // итоги справа
  sh.getRange("G1:H1").setValues([["Итого", ""]]).setFontWeight("bold");
  sh.getRange("G2:G4").setValues([["Придут"], ["Не придут"], ["Всего ответов"]]);
  sh.getRange("H2").setFormula('=COUNTIF(C:C,"Да, конечно")');
  sh.getRange("H3").setFormula('=COUNTIF(C:C,"К сожалению, нет")');
  sh.getRange("H4").setFormula('=COUNTA(B2:B)');
  sh.setColumnWidth(7, 130);
  // цвет по ответу
  var rules = [
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Да, конечно").setBackground("#dfeed8").setRanges([sh.getRange("C2:C1000")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("К сожалению, нет").setBackground("#f6dcd6").setRanges([sh.getRange("C2:C1000")]).build()
  ];
  sh.setConditionalFormatRules(rules);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    var when = Utilities.formatDate(new Date(), TIMEZONE, "dd.MM.yyyy HH:mm");
    var row = [when, clean(d.name), clean(d.attend)];

    // если гость с таким именем уже отвечал — обновляем его строку, а не дублируем
    var target = 0, key = row[1].toLowerCase().replace(/\s+/g, " ");
    var last = sh.getLastRow();
    if (last > 1) {
      var names = sh.getRange(2, 2, last - 1, 1).getValues();
      for (var i = 0; i < names.length; i++) if (String(names[i][0]).toLowerCase().replace(/\s+/g, " ") === key) { target = i + 2; break; }
    }
    if (target) sh.getRange(target, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, "Свадьба: ответ от " + row[1], row[1] + " — " + row[2]);
    }
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error");
  } finally {
    lock.releaseLock();
  }
}

// защита от формул/мусора в ячейках
function clean(v) {
  v = String(v == null ? "" : v).trim().slice(0, 200);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
