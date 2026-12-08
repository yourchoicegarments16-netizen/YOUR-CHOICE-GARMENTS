# Enquiry log to Google Sheet — setup

Every website form (bulk quote, sample request, contact) posts a copy of the
enquiry to a Google Sheet, then opens WhatsApp as before. The Type column tells
you which form it came from: `Bulk order enquiry`, `Sample request`, or the
contact form's own choice (Wholesale / bulk, Custom apparel, Private label …).

Until `enquirySheet` is filled in `js/config.js`, nothing is sent and the forms
work exactly as they do now. So this can be switched on without a redeploy.

## 1. Create the sheet

1. Create a Google Sheet named anything, e.g. **YC Garments enquiries**.
2. Add a tab named **Enquiries** (the script creates it if missing, with headers).

## 2. Add the script

1. In the sheet: **Extensions → Apps Script**.
2. Delete the default code and paste the whole of `tools/enquiry-sheet.gs`.
3. Save. (No need to change the token; it matches `js/config.js`.)

## 3. Deploy as a web app

1. **Deploy → New deployment → Web app**.
2. Description: `enquiry log`.
3. **Execute as: Me**. **Who has access: Anyone**.
4. Deploy, authorise when prompted, copy the **Web app URL**. It ends in `/exec`.

## 4. Connect the website

Open `js/config.js` and paste the URL:

```js
enquirySheet: "https://script.google.com/macros/s/AKfy…/exec",
```

Commit and deploy. Test once from the live site (use your own details), then
check the Enquiries tab. Delete the test row.

## Quick test without the site

From PowerShell, with the `/exec` URL:

```powershell
$body = '{"token":"ycg-enq-7f3a91c4","type":"Test","name":"Test row"}'
Invoke-WebRequest -Uri "<paste /exec url>" -Method Post -Body $body -ContentType "text/plain"
```

A row should appear. `forbidden` in the response means the token does not match.

## Notes

- Change `TOKEN` in the script and `enquirySheetToken` in `js/config.js`
  together if you ever want to rotate it. Nobody can write to the sheet without it.
- Cell values are forced to text, so a message starting with `=` cannot run as a
  formula.
- Values are trimmed to 1,000 characters per field.
- If someone submits twice, you get two rows. The sheet is a lead log, not the
  source of truth for orders.
- Rotating the sheet: create a new one, re-deploy, swap the URL. Old rows stay put.
- The URL is public in the page source. That is accepted here: it can only append
  rows, and requires the token. If spam appears, rotate the token and add
  reCAPTCHA to the forms.
