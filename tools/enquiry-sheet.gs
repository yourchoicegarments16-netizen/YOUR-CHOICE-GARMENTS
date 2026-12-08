/**
 * Your Choice Garments - enquiry log for ycgarments.in
 *
 * Appends every website enquiry (bulk order + sample request) to a Google Sheet.
 * Setup steps: tools/ENQUIRY-SHEET-SETUP.md
 *
 * Deploy as: Deploy > New deployment > Web app
 *            Execute as: Me  |  Who has access: Anyone
 * Then paste the /exec URL into js/config.js -> enquirySheet.
 */

var TOKEN = 'ycg-enq-7f3a91c4'; // must match js/config.js -> enquirySheetToken
var SHEET_NAME = 'Enquiries';

var HEADERS = [
  'Timestamp', 'Type', 'Name', 'Business / Brand', 'Phone', 'Email',
  'Buyer type', 'Requirement', 'Product', 'Quantity', 'Size', 'Colour',
  'Customisation', 'Country', 'Delivery location', 'Notes', 'Message',
  'WhatsApp to', 'Page'
];

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return out_('no body');
    var d = JSON.parse(e.postData.contents);
    if (String(d.token || '') !== TOKEN) return out_('forbidden');

    getSheet_().appendRow([
      new Date(), text_(d.type), text_(d.name), text_(d.business), text_(d.phone),
      text_(d.email), text_(d.buyer), text_(d.requirement), text_(d.product),
      text_(d.quantity), text_(d.size), text_(d.colour), text_(d.customisation),
      text_(d.country), text_(d.location), text_(d.notes), text_(d.message),
      text_(d.waTo), text_(d.page)
    ]);
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function doGet() {
  return out_('ok');
}

function out_(msg) {
  return ContentService.createTextOutput(msg).setMimeType(ContentService.MimeType.TEXT);
}

// Force text so a value starting with "=" can never run as a sheet formula.
// Only "=" matters: "+91..." phone numbers must stay readable.
function text_(v) {
  v = v == null ? '' : String(v).slice(0, 1000);
  return /^=/.test(v) ? "'" + v : v;
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  // Rewrite the header row whenever the column list changes, so the live sheet
  // picks up new columns without manual editing.
  var head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0].join('|');
  if (head !== HEADERS.join('|')) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.autoResizeColumns(1, 16);
    sh.setColumnWidth(17, 420);
    sh.setColumnWidth(18, 140);
    sh.setColumnWidth(19, 150);
    sh.getRange(2, 1, 500, 1).setNumberFormat('dd mmm yyyy, hh:mm:ss');
    sh.getRange(2, 17, 500, 1).setWrap(true);
  }
  return sh;
}
