/**
 * Mashrou'i (مشروعي) — Google Apps Script Backend (code.gs)
 *
 * Connected directly to Google Sheets (project registry) and Google Drive (student, supervisor & project images).
 * Deploy as Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 * Copy the static Web App URL into GOOGLE_APPS_SCRIPT_URL in your server environment (.env).
 */

const SHEET_NAME = 'Projects';
const DEFAULT_SPREADSHEET_NAME = "Mashrou'i Projects Registry";
const DEFAULT_DRIVE_FOLDER_NAME = "Mashrou'i Media Archive";

// Optional static IDs (leave empty to auto-create/resolve in your Google Drive automatically)
const SPREADSHEET_ID = '';
const DRIVE_FOLDER_ID = '';

const HEADERS = [
  'Post ID',
  'Post Title',
  'Project Type',
  'School',
  'City',
  'Publication Date',
  'Post Summary',
  'Post Details',
  'Students Count',
  'Students JSON',
  'Supervisors Count',
  'Supervisors JSON',
  'Project Images JSON',
  'Likes',
  'Dislikes',
  'Views',
  'Post URL',
  'Created At'
];

function getOrCreateDriveFolder() {
  if (DRIVE_FOLDER_ID) {
    return DriveApp.getFolderById(DRIVE_FOLDER_ID);
  }
  const folders = DriveApp.getFoldersByName(DEFAULT_DRIVE_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(DEFAULT_DRIVE_FOLDER_NAME);
}

function getOrCreateSpreadsheet() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (_) {}

  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty('MASHROUI_SHEET_ID');
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (_) {}
  }

  const ss = SpreadsheetApp.create(DEFAULT_SPREADSHEET_NAME);
  props.setProperty('MASHROUI_SHEET_ID', ss.getId());
  try {
    const folder = getOrCreateDriveFolder();
    const file = DriveApp.getFileById(ss.getId());
    file.moveTo(folder);
  } catch (_) {}
  return ss;
}

function getSheet() {
  const ss = getOrCreateSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function saveImageToDrive(dataUrl, fileName) {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (!dataUrl.startsWith('data:image/')) return dataUrl;

  const matches = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!matches) return dataUrl;

  const mimeType = matches[1];
  const base64Data = matches[2];
  const ext = mimeType.split('/')[1].replace('+xml', '') || 'jpg';
  const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName + '.' + ext);

  const folder = getOrCreateDriveFolder();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + file.getId();
}

function rowToPost(row) {
  return {
    id: String(row[0] || ''),
    title: String(row[1] || ''),
    projectType: String(row[2] || ''),
    school: String(row[3] || ''),
    city: String(row[4] || ''),
    publicationDate: String(row[5] || ''),
    summary: String(row[6] || ''),
    details: String(row[7] || ''),
    studentsCount: Number(row[8] || 0),
    students: safeJsonParse(row[9], []),
    supervisorsCount: Number(row[10] || 0),
    supervisors: safeJsonParse(row[11], []),
    projectImages: safeJsonParse(row[12], []),
    likes: Number(row[13] || 0),
    dislikes: Number(row[14] || 0),
    views: Number(row[15] || 0),
    postUrl: String(row[16] || ''),
    createdAt: String(row[17] || '')
  };
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    const sheet = getSheet();

    if (action === 'ping') {
      const folder = getOrCreateDriveFolder();
      return jsonResponse({
        ok: true,
        sheetName: sheet.getName(),
        spreadsheetId: sheet.getParent().getId(),
        driveFolderId: folder.getId(),
        rows: Math.max(0, sheet.getLastRow() - 1)
      });
    }

    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return jsonResponse({ ok: true, posts: [] });
    }

    const posts = [];
    for (let i = 1; i < values.length; i++) {
      if (!values[i][0]) continue;
      posts.push(rowToPost(values[i]));
    }

    return jsonResponse({ ok: true, posts: posts.reverse() });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = payload.action || 'publish';
    const sheet = getSheet();

    if (action === 'react' || action === 'view') {
      // قفل لمنع ضياع التحديثات عند تفاعل عدة زوار في نفس اللحظة
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        const targetId = String(payload.postId || '');
        const values = sheet.getDataRange().getValues();
        for (let i = 1; i < values.length; i++) {
          if (String(values[i][0]) !== targetId) continue;
          if (action === 'react') {
            // الأولوية للفروقات (delta) إن وُجدت، وإلا القيم المطلقة (توافق مع النسخة القديمة)
            const likes = payload.likeDelta !== undefined
              ? Math.max(0, Number(values[i][13] || 0) + Number(payload.likeDelta || 0))
              : Number(payload.likes || 0);
            const dislikes = payload.dislikeDelta !== undefined
              ? Math.max(0, Number(values[i][14] || 0) + Number(payload.dislikeDelta || 0))
              : Number(payload.dislikes || 0);
            sheet.getRange(i + 1, 14).setValue(likes);
            sheet.getRange(i + 1, 15).setValue(dislikes);
          } else {
            const views = payload.viewDelta !== undefined
              ? Number(values[i][15] || 0) + Number(payload.viewDelta || 0)
              : Number(payload.views || 0);
            sheet.getRange(i + 1, 16).setValue(views);
          }
          return jsonResponse({ ok: true, updated: targetId });
        }
        return jsonResponse({ ok: false, error: 'Post not found' });
      } finally {
        lock.releaseLock();
      }
    }

    if (action === 'delete') {
      const targetId = String(payload.postId || '');
      const values = sheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === targetId) {
          sheet.deleteRow(i + 1);
          return jsonResponse({ ok: true, deleted: targetId });
        }
      }
      return jsonResponse({ ok: false, error: 'Post not found' });
    }

    const post = payload.post;
    if (!post || !post.id) {
      return jsonResponse({ ok: false, error: 'Missing post payload' });
    }

    const uploadedProjectImages = (post.projectImages || [])
      .slice(0, 2)
      .map(function (img, idx) {
        return saveImageToDrive(img, post.id + '_project_' + (idx + 1));
      })
      .filter(Boolean);

    const uploadedStudents = (post.students || []).map(function (st, idx) {
      return {
        id: st.id,
        name: st.name,
        description: st.description,
        photoUrl: saveImageToDrive(st.photoUrl, post.id + '_student_' + (idx + 1))
      };
    });

    const uploadedSupervisors = (post.supervisors || []).map(function (sup, idx) {
      return {
        id: sup.id,
        name: sup.name,
        specialization: sup.specialization,
        photoUrl: saveImageToDrive(sup.photoUrl, post.id + '_supervisor_' + (idx + 1))
      };
    });

    sheet.appendRow([
      post.id,
      post.title,
      post.projectType || '',
      post.school || '',
      post.city,
      post.publicationDate,
      post.summary,
      post.details,
      uploadedStudents.length,
      JSON.stringify(uploadedStudents),
      uploadedSupervisors.length,
      JSON.stringify(uploadedSupervisors),
      JSON.stringify(uploadedProjectImages),
      Number(post.likes || 0),
      Number(post.dislikes || 0),
      Number(post.views || 0),
      post.postUrl,
      post.createdAt || new Date().toISOString()
    ]);

    return jsonResponse({
      ok: true,
      post: Object.assign({}, post, {
        students: uploadedStudents,
        supervisors: uploadedSupervisors,
        projectImages: uploadedProjectImages
      })
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch (_) {
    return fallback;
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
