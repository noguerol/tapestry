# Security Policy

## Supported versions

Only the latest release receives security updates.

| Version | Supported |
|---------|-----------|
| 2.0.x   | ✅         |
| < 2.0   | ❌        |

## Reporting a vulnerability

Please do **not** open a public issue for security problems. Instead, report
privately so the issue can be addressed before disclosure.

**How to report**

- Open a **private security advisory** (GitHub: *Security → Report a vulnerability*), or
- Email the maintainers (address available via the advisory workflow).

**What to include**

- Affected version(s).
- A minimal reproduction (steps, files, or a crafted `.tapestry` file).
- Impact description and, if known, a suggested fix.

**Response commitment**

- Acknowledgment within 5 business days.
- A remediation plan within 14 days of confirmation.
- Coordinated disclosure after the fix ships.

## Scope

In scope:

- The engine (`tapestry.js`), schema (`schema.js`), utilities (`utils.js`),
  and UI controller (`app.js`).
- Export generation (HTML/SVG/PNG) and project-file ingestion.

Out of scope (no server exists):

- Anything requiring server-side code, authentication, or data storage.

## Safe harbor

We will not pursue legal action against researchers who:

- Act in good faith and without malicious intent.
- Avoid privacy violations, data destruction, and service disruption beyond a
  reasonable proof-of-concept.
- Report privately and give us a reasonable window to respond.

## Attack surface summary

See `docs/SECURITY.md` for the full threat model and the hardening measures
(input sanitization, shape budget, export escaping, security headers).
