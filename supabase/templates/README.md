# AasCreation account emails

These HTML files are for Supabase Authentication → Emails. The subject is a separate field.

| Template | Subject | Body file |
| --- | --- | --- |
| Confirm signup | Verify your email for AasCreation | confirmation.html |
| Reset password | Reset your AasCreation password | recovery.html |

Use the raw files here when activating the templates. The preview gallery disables links and uses local image paths.

Keep {{ .ConfirmationURL }} intact for each action. Check that the public Site URL serves the logo and photos from /images and that the redirect allow list covers /auth/callback and /reset-password with their next query parameters. Test signup and password recovery separately with a controlled mailbox before launch. Never share the resulting links.

Edit scripts/build-auth-mail.mjs and run node scripts/build-auth-mail.mjs to regenerate the HTML. Run node scripts/preview-mail.mjs with an output directory outside public to preview the full email set.
