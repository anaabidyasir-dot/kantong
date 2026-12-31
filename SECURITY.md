# Security Policy

## Supported version

Security fixes are applied to the default branch. Deploy the latest reviewed commit rather than an old preview deployment.

## Reporting a vulnerability

Do not disclose credentials, private receipt paths, user records, or working exploit details in a public issue.

When private vulnerability reporting is enabled for this repository, use GitHub's **Report a vulnerability** flow in the Security tab. Include the affected file/component, impact, and safe reproduction details. Use synthetic data only.

If private reporting is not enabled, contact the repository maintainer through the contact method on the maintainer's GitHub profile and request a private reporting channel.

## Credential and data handling

- Never commit `.env`, service-role keys, Supabase secret keys, database passwords, OAuth client secrets, or access tokens.
- A Supabase Publishable Key may appear in browser configuration, but it does not replace database RLS or Storage policies.
- Do not upload transaction exports, receipt images, or user data to issues, pull requests, screenshots, or test fixtures.
- Use a separate Supabase project and synthetic accounts for tests.
- Keep the `receipts` Storage bucket private and preserve owner-scoped access policies.
- Review all existing policies before deploying new ones: permissive RLS policies can combine and unintentionally widen access.
