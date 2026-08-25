---
type: community
members: 11
---

# Email Server & Templates

**Members:** 11 nodes

## Members
- [[PaymentReceiptEmail()]] - code - frontend/src/emails/PaymentReceiptEmail.jsx
- [[PaymentReminderEmail()]] - code - frontend/src/emails/PaymentReminderEmail.jsx
- [[ResetPasswordEmail()]] - code - frontend/src/emails/ResetPasswordEmail.jsx
- [[StockAlertEmail()]] - code - frontend/src/emails/StockAlertEmail.jsx
- [[TEMPLATES]] - code - frontend/email-server.mjs
- [[TEMPLATES_1]] - code - frontend/vite.config.js
- [[VerificationEmail()]] - code - frontend/src/emails/VerificationEmail.jsx
- [[app]] - code - frontend/email-server.mjs
- [[configureServer()]] - code - frontend/vite.config.js
- [[email-server.mjs]] - code - frontend/email-server.mjs
- [[vite.config.js]] - code - frontend/vite.config.js

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Email_Server__Templates
SORT file.name ASC
```

## Connections to other communities
- 2 edges to [[_COMMUNITY_Payment Receipt Emails]]
- 2 edges to [[_COMMUNITY_Payment Reminder Emails]]
- 2 edges to [[_COMMUNITY_Password Reset Emails]]
- 2 edges to [[_COMMUNITY_Stock Alert Emails]]
- 2 edges to [[_COMMUNITY_Email Styles & Verification]]

## Top bridge nodes
- [[vite.config.js]] - degree 12, connects to 5 communities
- [[PaymentReceiptEmail()]] - degree 3, connects to 1 community
- [[PaymentReminderEmail()]] - degree 3, connects to 1 community
- [[ResetPasswordEmail()]] - degree 3, connects to 1 community
- [[StockAlertEmail()]] - degree 3, connects to 1 community