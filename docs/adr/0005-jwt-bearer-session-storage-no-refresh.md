# One JWT access token (8 h) as a Bearer header, kept in sessionStorage, no refresh

Seeded users log in with bcrypt-hashed passwords and receive a single 8-hour JWT, sent as `Authorization: Bearer` and stored in `sessionStorage`. This avoids cookie CSRF handling and refresh-token rotation, which a demo with a working day's session doesn't need.

## Consequences
The token is readable by any script on the page (XSS exposure); mitigated by no third-party scripts and React's escaping, and stated as a limitation. A stolen token can't be revoked before expiry.
