# The live demo

It runs at <https://billwise-3q09.onrender.com>.

One [Render](https://render.com) service runs the Docker image: the API, which also serves the web client. The database is a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. Invoices and imports need transactions ([ADR 4](adr/0004-single-node-replica-set-for-transactions.md)), and an Atlas cluster supports them as it is.

| What | Where |
|---|---|
| The service and its settings | [`render.yaml`](../render.yaml) |
| Start: load the demo data into an empty database, then run the server | [`server/seed/start.sh`](../server/seed/start.sh), the same as in Docker Compose |
| Checks on every push and pull request | [`ci.yml`](../.github/workflows/ci.yml) |
| Reset to the first demo data, every night at about 03:00 in India | [`reset-demo.yml`](../.github/workflows/reset-demo.yml) |

A merge into `main` goes live by itself: GitHub runs the checks, and Render deploys the commit only if they all pass. If the new version doesn't answer on `/api/health`, Render keeps the old one running.

A change to `render.yaml` is the exception: Render applies it right after the merge, without waiting. So merge one only when the pull request's own checks have passed.

## Setting it up

1. **Atlas: the database.** Create a free cluster, in a region near Render's (Singapore).
   - Add a database user with a long generated password. Give it only the role `readWrite` on the database `billwise`.
   - Under Network Access, allow `0.0.0.0/0`. Render's free services and GitHub's runners have no fixed address, so the password is what protects the database.
   - Copy the connection string and put the database name in it: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/billwise?retryWrites=true&w=majority`
2. **Render: the service.** Choose New, then Blueprint, and pick this repository. Paste the connection string when Render asks for `MONGO_URI`. It makes up `JWT_SECRET` itself.
3. **GitHub: the nightly reset.** Under Settings, Secrets and variables, Actions, add the same connection string as the secret `DEMO_MONGO_URI`. Then run "Reset the live demo" once from the Actions tab. Until the secret is there, the job does nothing.
4. **Check the number of proxies**, as below.

Render chooses the address. Put it in `CORS_ORIGINS` in `render.yaml`.

## The sign-in limit and the proxies

Sign-in allows ten tries a minute per visitor. The server sees only Render's proxy, and reads the visitor's address from the `X-Forwarded-For` header. `TRUST_PROXY_HOPS` says how many entries at the end of that list to trust. Render doesn't document the number. It is 3, checked on the live site on 13 December 2026 in both ways below. Check again if sign-in starts to block people who did nothing wrong:

- **Too low:** all visitors share one limit. Use up the ten tries, then sign in from another network, such as a phone without Wi-Fi. It must work.
- **Too high:** a visitor can avoid the limit with a made-up address. The last of these must answer 429:

  ```sh
  for i in $(seq 11); do
    curl -s -o /dev/null -w '%{http_code}\n' https://billwise-3q09.onrender.com/api/auth/login \
      -H "X-Forwarded-For: 198.51.100.$i" -H 'Content-Type: application/json' -d '{}'
  done
  ```

## Good to know

- **The free service sleeps** after 15 minutes without visitors. The next visit takes about a minute. A paid plan (`plan` in `render.yaml`) stays awake.
- **The reset deletes everything visitors did.** Whoever is signed in at that moment has to sign in again.
- **GitHub pauses scheduled jobs** in a public repository after 60 days without activity. The Actions tab turns them on again.
- **To go back a version**, use Rollback on the service's page in Render, or revert the commit on `main`.
