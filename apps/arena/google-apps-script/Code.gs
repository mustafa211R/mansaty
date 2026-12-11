/**
 * Google Apps Script — منصة طالب (ميدان الذكاء)
 * يدعم تسجيل المتسابقين، ألعاب العقل، مؤشر الذكاء التقديري، نمط التفكير، المقالات المقروءة، والأسرار المكتشفة
 */

var SHEET_NAME = 'Players';

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'uniqueId',
      'name',
      'age',
      'role',
      'specialization',
      'country',
      'region',
      'ip',
      'points',
      'bestScore',
      'totalScore',
      'progress',
      'gamesPlayed',
      'gamesWon',
      'correctAnswers',
      'questionsAnswered',
      'estimatedIQ',
      'thinkingStyle',
      'mindGamesPlayed',
      'mindGamesWon',
      'articlesRead',
      'secretsDiscovered',
      'createdAt',
      'updatedAt',
      'answeredQuestionIds'
    ]);
  } else if (sheet.getMaxColumns() < 25) {
    // جدول قديم: أضف عمود الأسئلة المجابة دون المساس بالبيانات
    sheet.insertColumnsAfter(sheet.getMaxColumns(), 25 - sheet.getMaxColumns());
  }
  if (sheet.getLastRow() >= 1 && !sheet.getRange(1, 25).getValue()) {
    sheet.getRange(1, 25).setValue('answeredQuestionIds');
  }
  return sheet;
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'leaderboard';
  var sheet = getOrCreateSheet();
  var values = sheet.getDataRange().getValues();
  var players = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    players.push({
      uniqueId: String(row[0]),
      name: String(row[1]),
      age: Number(row[2]) || 12,
      role: String(row[3] || 'student'),
      specialization: String(row[4] || ''),
      country: String(row[5] || ''),
      region: String(row[6] || ''),
      points: Number(row[8]) || 0,
      bestScore: Number(row[9]) || 0,
      totalScore: Number(row[10]) || 0,
      progress: Number(row[11]) || 0,
      gamesPlayed: Number(row[12]) || 0,
      gamesWon: Number(row[13]) || 0,
      correctAnswers: Number(row[14]) || 0,
      questionsAnswered: Number(row[15]) || 0,
      estimatedIQ: Number(row[16]) || 100,
      thinkingStyle: String(row[17] || 'مستكشف معرفي'),
      mindGamesPlayed: Number(row[18]) || 0,
      mindGamesWon: Number(row[19]) || 0,
      articlesRead: Number(row[20]) || 0,
      secretsDiscovered: Number(row[21]) || 0,
      createdAt: String(row[22] || ''),
      updatedAt: String(row[23] || ''),
      answeredQuestionIds: safeParseIds(row[24])
    });
  }

  if (action === 'getPlayer' && e.parameter.id) {
    var target = String(e.parameter.id).trim().toUpperCase();
    var match = players.filter(function (p) { return p.uniqueId.toUpperCase() === target; })[0] || null;
    return ContentService.createTextOutput(JSON.stringify({ ok: true, player: match }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  players.sort(function (a, b) {
    if (b.estimatedIQ !== a.estimatedIQ) return b.estimatedIQ - a.estimatedIQ;
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    return b.totalScore - a.totalScore;
  });

  return ContentService.createTextOutput(JSON.stringify({ ok: true, players: players }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = getOrCreateSheet();
    var values = sheet.getDataRange().getValues();
    var targetId = String(data.uniqueId || '').trim().toUpperCase();
    var now = new Date().toISOString();

    var rowData = [
      targetId,
      String(data.name || ''),
      Number(data.age) || 12,
      String(data.role || 'student'),
      String(data.specialization || ''),
      String(data.country || ''),
      String(data.region || ''),
      String(data.ip || ''),
      Number(data.points) || 0,
      Number(data.bestScore) || 0,
      Number(data.totalScore) || 0,
      Number(data.progress) || 0,
      Number(data.gamesPlayed) || 0,
      Number(data.gamesWon) || 0,
      Number(data.correctAnswers) || 0,
      Number(data.questionsAnswered) || 0,
      Number(data.estimatedIQ) || 100,
      String(data.thinkingStyle || 'مستكشف معرفي'),
      Number(data.mindGamesPlayed) || 0,
      Number(data.mindGamesWon) || 0,
      Number(data.articlesRead) || 0,
      Number(data.secretsDiscovered) || 0,
      String(data.createdAt || now),
      String(data.updatedAt || now),
      JSON.stringify(Array.isArray(data.answeredQuestionIds) ? data.answeredQuestionIds : [])
    ];

    var foundRow = -1;
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim().toUpperCase() === targetId) {
        foundRow = i + 1;
        break;
      }
    }

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowData.length).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true, uniqueId: targetId }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function safeParseIds(v) {
  try {
    var a = JSON.parse(v || '[]');
    return Array.isArray(a) ? a : [];
  } catch (e) {
    return [];
  }
}
