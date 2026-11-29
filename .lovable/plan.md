# PressForma: emails, trial fix, phone removal, AI placement, UI polish, AI knowledge

## 1. Sign-up email looks plain again
- Find out why the nicer branded email stopped going out (custom email sender vs default) and bring the branded PressForma design back for sign-up, password reset and other account emails.
- Send a test sign-up and confirm the branded email arrives.

## 2. "Check your email" screen always in English
- Review the after-registration message, sign-in errors, resend button and confirmation-done screen; make them English for everyone (also the email itself).

## 3. Trial not starting after email confirmation (confirmed bug)
- The account inan.mohammad.251@northsouth.edu confirmed its email at 09:20 today, but no trial was given.
- First step: check the trigger that should start the trial on confirmation, the trial settings for Bangladesh, and whether a phone check blocks it; fix the cause.
- Repair accounts that confirmed but got no trial (this one included), then test with a fresh sign-up.

## 4. Remove phone verification and SMS gateways
- Remove the "phone verified" badge/status from Account and Admin, the SMS log box, phone sign-in, and the phone sign-in function with Telnyx and the Bangladeshi SMS gateway.
- Email verification stays the only check; phone numbers stay as optional contact info.
- Scan code for gateway keys/links so nothing sensitive goes to GitHub; ask you to delete unused gateway secrets.

## 5. Where the AI lives (professional placement)
- Home: a slim, elegant "AI Smart Estimator" bar directly below the work icons (not at the very top), with one-line explanation and "Try" button.
- Job page: a clear "Ask AI" button in the page header that opens the assistant beside the form.
- Navbar: small AI icon so judges find it from anywhere.

## 6. Home gap and overall polish
- Remove the big empty space below FAQ so the footer starts right after it.
- Review spacing, headings, cards and mobile layout across Home, Job, AI page and Sign-in for an international, consistent look (calculations untouched).

## 7. Teach the AI every feature
- Expand the app guide so "What can this app do?" lists every section: Single Job, Auto/Manual Gang, Magazine, Diary, Calendar, Colour Laser, Digital, Cutting, Quick Tasks, Cash Memo/Quotation (draft vs final, save, PDF, recycle bin with 30-day recovery), Order Book (tracking, steps, notes, photos), Staff khata, Party notes, Notes, Saved Work, Settings, Market rates, Backup.
- Explain how order steps work, so it can answer questions about them. It will not read users' private records.
- Add tests for these questions.

## Technical details
- Files: supabase/functions/auth-email-hook + _shared/email-templates, src/pages Register/SignIn/Auth, trial trigger migration + data repair, remove phone-auth function, SmsLogBox, phone_verified UI in Account/Admin/MemberStatusCard, admin-control SMS actions; Home.tsx, Job.tsx, navbar; src/lib/ai/knowledge/appGuide.ts and ai-estimate prompt; AGENTS.md rules updated (phone sign-in rule retired).
