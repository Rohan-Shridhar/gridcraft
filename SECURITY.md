# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 4.x | Yes |
| Below 4.0 | No |

Report vulnerabilities against the latest `main` / released 4.x line.

## Reporting a vulnerability

Please report security issues **privately**. Do not open a public GitHub issue.

- Email: **rohansm668@gmail.com**
- Or open a [GitHub private security advisory](https://github.com/Rohan-Shridhar/gridcraft/security/advisories/new)

Include steps to reproduce, impact, and any relevant logs (with secrets redacted).

## Session and token storage

GitHub access tokens are encrypted with **AES-256-GCM** and stored in signed **HttpOnly** session cookies. Tokens are not exposed to client-side JavaScript or local storage.
