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

var ROWS = 1000; // rows kept formatted

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  // Rewrite the header row whenever the column list changes, so the live sheet
  // picks up new columns without manual editing.
  var head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0].join('|');
  if (head !== HEADERS.join('|')) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  // No conditional rules means the sheet has not been styled yet.
  if (sh.getConditionalFormatRules().length === 0) formatSheet_(sh);
  return sh;
}

function formatSheet_(sh) {
  var n = HEADERS.length;

  sh.getRange(1, 1, 1, n)
    .setBackground('#0B1740').setFontColor('#FFFFFF').setFontWeight('bold')
    .setVerticalAlignment('middle');
  sh.setRowHeight(1, 38);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(2); // keep date and type visible while scrolling right

  var widths = [150, 150, 150, 140, 120, 190, 110, 120, 160, 90, 70, 80, 140, 100, 170, 220, 420, 140, 140];
  for (var i = 1; i <= n; i++) sh.setColumnWidth(i, widths[i - 1]);

  sh.getRange(2, 1, ROWS, n).setVerticalAlignment('top');
  sh.getRange(2, 1, ROWS, 1).setNumberFormat('dd mmm yyyy, hh:mm:ss');
  sh.getRange(2, 16, ROWS, 2).setWrap(true); // Notes + Message

  var all = sh.getRange(2, 1, ROWS, n);
  var typeCol = sh.getRange(2, 2, ROWS, 1);
  sh.setConditionalFormatRules([
    rule_(all, '=AND(LEN($A2)>0,ISEVEN(ROW()))', '#F4F7FC'),          // zebra rows
    rule_(typeCol, '=$B2="Bulk order enquiry"', '#DCE7FF'),            // blue
    rule_(typeCol, '=$B2="Sample request"', '#FFF1C9')                 // yellow
  ]);

  if (!sh.getFilter()) sh.getRange(1, 1, ROWS, n).createFilter();
}

function rule_(range, formula, background) {
  return SpreadsheetApp.newConditionalFormatRule()
    .setRanges([range])
    .whenFormulaSatisfied(formula)
    .setBackground(background)
    .build();
}
