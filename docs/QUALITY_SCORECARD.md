# Repository Quality Scorecard

This page records the repository settings verified on the date below. Settings can change after this snapshot.

Last verified: 2026-12-26, using GitHub's branch-protection, ruleset and security settings.

## Governance

- Branch protection on `main`: enabled
- Required approvals: 1
- Last push approval: enabled
- CODEOWNERS review: not required
- Conversation resolution: enabled
- Administrator enforcement: disabled; classic branch protection is not enforced for administrators

## CI Quality Gates

Required checks on `main`:

- `test`
- `precommit`
- `markdownlint`
- `yamllint`
- `links`

## Release Integrity

- `v*` tags protected by ruleset
- Tag update blocked: yes
- Tag deletion blocked: yes
- [Release workflow](../.github/workflows/release.yml): runs on `v*` tag pushes and checks the tag against the project version. It does not verify that the tagged commit belongs to `main`.

## Security Controls

- Secret scanning: enabled
- Push protection: enabled
- Dependabot security updates: enabled
- Security best-practice guide: `docs/SECURITY_BEST_PRACTICES.md`

## Learning Experience

- Role-based onboarding: `docs/START_HERE_BY_ROLE.md`
- First 10 minute guide: `docs/FIRST_10_MINUTES.md`
- CI troubleshooting flow: `docs/CI_TROUBLESHOOTING_FLOW.md`
- Discussions onboarding: `docs/DISCUSSIONS_GUIDE.md`

## Remaining Risks to Acknowledge

- Public code can still be copied manually.
- A single maintainer bottleneck can delay approvals.
- Administrator bypass and optional CODEOWNERS review remain gaps in the current governance settings.
- Social engineering remains a human risk.

## Monthly Review Checklist

1. Re-verify branch protection settings.
1. Review collaborator list and permissions.
1. Check open security alerts.
1. Confirm pinned onboarding discussion is still pinned.
1. Validate docs links and examples still work.
