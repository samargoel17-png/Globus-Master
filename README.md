# Globus Stock — Vercel deployment

This version is designed for two or more phones to share the same reminder data.

Architecture:
- Frontend: static HTML on Vercel
- API: Vercel Functions
- Shared database: Neon Postgres
- Optional automated WhatsApp reminders: WhatsApp Business Cloud API + Vercel Cron

## 1. Put this folder in GitHub
Create a new private GitHub repository and upload all files in this folder.

## 2. Create the Vercel project
1. Go to Vercel.
2. Add New > Project.
3. Import the GitHub repository.
4. Deploy once.

## 3. Add Neon Postgres
In the Vercel project:
1. Open Storage / Marketplace.
2. Add Neon.
3. Create a database and connect it to this project.
4. Confirm that `DATABASE_URL` appears in Project Settings > Environment Variables.
5. Redeploy.

The API creates its `people` and `tasks` tables automatically on first use.

## 4. Test on two phones
Open the production Vercel URL on both phones.
- Add a reminder on Phone A.
- Within 15 seconds it will appear on Phone B.
- Mark it done on either phone; the other will update.

### Install it like an app
iPhone:
Safari > Share > Add to Home Screen.

Android:
Chrome > menu > Add to Home screen / Install app.

## 5. Optional WhatsApp automation
The included `/api/send-reminders` endpoint is prepared for the official WhatsApp Business Cloud API.

Add these Vercel environment variables:
- `WHATSAPP_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_API_VERSION`
- `WHATSAPP_TEMPLATE_NAME`
- `WHATSAPP_TEMPLATE_LANGUAGE` (optional; defaults to en_US)
- `CRON_SECRET`

The WhatsApp template is expected to have three body parameters:
1. responsible person
2. task
3. due date

For automatic time-based reminders, add a Vercel Cron entry after your WhatsApp template is approved. For business use with minute-level scheduling, use Vercel Pro rather than Hobby.

Example `vercel.json` cron section:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "cleanUrls": true,
  "rewrites": [{"source": "/", "destination": "/index.html"}],
  "crons": [
    {
      "path": "/api/send-reminders",
      "schedule": "* * * * *"
    }
  ]
}
```

Do not add that minute-by-minute cron on the Hobby plan.

## Security note
This starter intentionally keeps access simple. Before using real operational/company data, add authentication so only authorised users can open the dashboard. The database and WhatsApp secrets must remain server-side in Vercel environment variables.





## Payments

Payments has three inner tabs:
- Party-wise Outstanding
- Export MIS
- Import MIS

Party-wise Outstanding:
- separate Debtors and Creditors views
- columns: Date, Bill Number, Party Name, Amount
- manual entry and Excel bulk upload
- shared across phones through Neon Postgres
- blank Excel template at `/party-wise-outstanding-template.xlsx`

Excel import:
- preferred workbook sheets: `Debtors` and `Creditors`
- both sheets use exactly these headers: `Date`, `Bill Number`, `Party Name`, `Amount`
- if the workbook does not contain those sheet names, the first sheet is imported into whichever Debtors/Creditors sub-tab is selected.

The Compliance tab has been removed.


## Version 8 additions

### Party-wise Outstanding
The app is calibrated to the supplied July 2026 office workbook.
It reads current sheets:
- PPPL
- SARA
- ACID

It ignores duplicate `-1` sheets and rows labelled TCS/TDS.
Uploading a new workbook replaces the current outstanding list.

### Licences
A Licences tab now stores:
- Licence Name
- Expiry Date
- Licence File (optional PDF/image, max 3 MB)

For this small internal deployment, the file is stored in the shared Neon database so both phones can open it.

### Dashboard
The Dashboard now shows:
- outstanding bill lines from the latest party-wise outstanding data
- licences that are expired or expire within 60 days


## Version 9
A small Globus Pharma Chem wordmark is shown at the top-left of the Dashboard header.


## Version 10
Compliance has been restored as a separate tab with manual event entry, Excel import, deadline/status tracking, and shared Neon storage.


## Version 11
Compliance simplified to:
- Event / Task
- Compliance Area
- Due Date
- Priority
- Status
- Remarks

Responsible Person, Reminder Time and Frequency were removed from the interface and Excel import format.


## Version 12
Fixed Compliance task deletion. Delete and Update now use delegated button handlers instead of inline onclick handlers. Deleting a task refreshes the task list and status counters immediately.


## Version 13 QA rebuild
- Restored the missing standalone-preview `api()` function.
- Added visible success/failure feedback to Compliance Add Event.
- Made main navigation and Stock tabs resilient to missing targets.
- Rebuilt the preview directly from the production index to reduce version drift.

- Fixed a production database bug where the Compliance table creation code was placed after `return` inside `db()`. Compliance schema creation now runs correctly inside `ensureSchema()`.


## Version 14
Compliance delete now uses the POST API path with an explicit delete action and no browser confirmation dialog. This avoids embedded-preview confirmation and HTTP DELETE issues.
