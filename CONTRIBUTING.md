# Contributing

Thank you for helping improve Kantong.

## Before opening a pull request

- Open an issue first for larger behaviour changes or new features.
- Work in a short-lived branch. Do not commit directly to `main`.
- Keep the application in Vanilla JavaScript, HTML, and CSS unless the maintainers agree to a different direction.
- Never add real user records, receipt images, exported backups, API keys, OAuth secrets, or service-role credentials.
- Use synthetic data and a separate Supabase project for testing.

## Local checks

Use Node.js 22 or newer:

```bash
for file in src/*.js src/*.mjs scripts/*.mjs tests/*.cjs; do
  node --check "$file"
done
node --test tests/*.test.cjs
```

The app is static and has no build command. Authenticated features should be tested against a dedicated Supabase project. Only the Publishable Key belongs in local browser configuration.

## Pull request checklist

- Explain the user-visible change and any SQL migration.
- Add or update automated tests.
- Document manual Supabase steps, rollout order, and rollback considerations.
- Keep database RLS and Storage policies owner-scoped.
- Do not merge a destructive migration without a verified backup and recovery plan.
- Keep vendor license files and copyright notices intact.
