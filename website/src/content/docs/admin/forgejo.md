---
title: Connect Forgejo
description: Publish review comments as Forgejo issues with two-way sync and link Forgejo/Gitea user accounts.
sidebar:
  order: 7
---

Prism connects to Forgejo (including Codeberg and self-hosted instances) for
two-way issue publishing and account linking. Existing Gitea/Forgejo connections
created only for account linking stay account-linking-only after upgrade until
an administrator confirms the instance as Forgejo and supplies a bot access
token.

Prism never posts to Forgejo as a person.

## Before you start

- Sign-in is on and you are a Prism administrator.
- `PUBLIC_BASE_URL` is the stable `https://` address of Prism. Forgejo sends
  webhooks, account-linking redirects, and signed attachment requests there.
- `TRACKER_CREDENTIAL_ROOT_KEY` is set for both `backend` and `prism-worker`.
  See [Issue trackers](/KiCAD-Prism/admin/issue-trackers/#before-you-start).
- For images and files in published Forgejo issues, also set
  `COMMENT_ATTACHMENT_LINK_SECRET` for both `backend` and `prism-worker`.
- Your Forgejo instance is reachable from Prism over HTTPS. If it uses a
  private CA, include your CA alongside public roots in `REQUESTS_CA_BUNDLE`
  for `backend` and `prism-worker`.

Below, `https://prism.example.com` stands for your `PUBLIC_BASE_URL` and
`https://forgejo.example.com` for your Forgejo server.

## 1. Create a bot access token

Create a dedicated bot user (for example `prism-bot`) on Forgejo and grant it
collaborator or team access with issue write permission on each repository
where Prism will publish issues.

In the bot user's **Settings → Applications → Manage Access Tokens**, generate
a token with:

- **Token name:** `Prism`
- **Permissions / scopes:**
  - `write:issue` — create/edit issues, comments, labels, and state
  - `read:repository` — list repositories and verify visibility
  - `read:user` — verify bot identity during connection tests
  - `read:organization` (optional) — reuse an organization's labels instead
    of creating repository labels

Copy the token; Forgejo displays it once.

## 2. Add or upgrade the connection in Prism

1. Open **Settings → Code hosts**.
   - For a new server: click **Add code host**, choose **Gitea / Forgejo**,
     and leave **Instance** on **Forgejo**.
   - For an existing Gitea / Forgejo connection created for account linking:
     open it and switch **Instance** to **Forgejo**.
     The connection ID, OAuth app, and linked user accounts are preserved.
2. Enter the server address, such as `https://forgejo.example.com` (not the
   `/api/v1` path), or click **Codeberg** for `https://codeberg.org`.
3. Under **Bot token**, paste the bot's access token.
4. Click **Create connection** (or **Save changes**), then **Test connection**.

The connection test verifies the bot identity. Saving the project destination
checks issue-write access on that repository. Until a destination is selected,
the connection reports repository permissions as unknown. The target check sends
a label request with the required name omitted to verify the token scope. It
also verifies the bot's repository role or its team's Issues write permission.

The server must expose the Forgejo-specific `/api/forgejo/v1/version` endpoint.
A passing test displays the bot username the connection publishes as. When
upgrading or rotating credentials on an existing connection, click **Resume**
after the test passes.

Gitea servers stay on **Gitea**;
they keep OAuth account linking and do not expose issue publishing.

| Test result | Fix |
| --- | --- |
| Authentication error | The token is wrong, expired, or revoked. Generate a new bot token. |
| Permissions error | The token lacks `write:issue`, or issues are disabled on the target repository. |
| Network or certificate error | Prism cannot reach Forgejo over HTTPS or does not trust its CA. |

## 3. Turn on the webhook

Without a webhook, Prism polls Forgejo every few minutes. With a webhook,
changes reach Prism within seconds.

1. Generate a secret:

   ```bash
   openssl rand -hex 32
   ```

2. In Prism, under **Webhook**, paste the secret into **Webhook secret**, copy
   the **Webhook URL** (`/api/trackers/webhooks/forgejo/<connection id>`), and
   click **Save changes**.
3. In Forgejo, open the repository → **Settings → Webhooks → Add Webhook → Forgejo**
   and set:
   - **Target URL:** the Webhook URL from Prism.
   - **HTTP Method:** `POST`
   - **POST Content Type:** `application/json`
   - **Secret:** the same secret.
   - **Trigger On:** **Custom Events** → check **Issues**, **Issue Labeled**, **Issue Assigned**, and **Issue Comment**.
   - **Active:** checked.
4. Save and click **Test Delivery**. Prism returns `HTTP 200` for valid
   deliveries and `401` when secrets do not match.

Prism verifies `X-Forgejo-Signature` (HMAC-SHA256 over the raw request bytes),
deduplicates retries by `X-Forgejo-Delivery`, and ignores pull-request events
and pull-request comments (`is_pull: true`).

## 4. Let people link their accounts

Account linking reads only the user's Forgejo username so mentions become
`@handle` and assignees.

1. In Prism, expand **Account linking** and copy the **Redirect URI**.
2. In Forgejo, open **Settings → Applications → Manage OAuth2 Applications**
   and register a **Confidential** application named `Prism` with that redirect
   URI.
3. Paste the **Client ID** and **Client Secret** into Prism and click
   **Save changes**.
4. Each person opens **Settings → Connected accounts** and clicks **Connect**.

## 5. Turn on publishing for a project

1. Open the project, click **⋯** in its header, and choose **Issue Tracker**.
2. Choose **Forgejo Issues** and, if you have several, the connection.
3. Choose either this project's repository or a separate issues repository the
   bot can reach.
4. Set the automatic promotion rules (severity threshold, tasks) and who may
   publish.
5. Click **Save**.

A public Forgejo repository stays paused until an administrator clicks
**Allow public issues**. Switching to another public repository requires a new
acknowledgement. Internal repositories are visible across the instance and require the same acknowledgement.

## How Forgejo differs from GitHub and GitLab

- **Labels:** Forgejo's issue API identifies labels by numeric ID. Prism
  creates missing `prism`, `severity:*`, `class:*`, and `board:*` labels in the
  repository after checking accessible organization labels (token scope `read:organization`), and preserves any other labels humans add to the issue.
- **Attachments:** Forgejo's attachment endpoint requires an existing issue and
  does not provide a standalone pre-creation upload URL. Prism links
  attachments using signed, expiring URLs (the same path as GitHub), requiring
  `COMMENT_ATTACHMENT_LINK_SECRET` and a reachable `PUBLIC_BASE_URL`. Without
  the secret, Prism inserts the file name instead.
- **Timeline and state conflicts:** Prism reads
  `/api/v1/repos/{owner}/{repo}/issues/{index}/timeline` (`close` and `reopen`
  events) to detect concurrent state changes. Closing an issue in Forgejo
  resolves the linked Prism thread, so teams should keep final design sign-off
  in their pull-request or approval workflow.
- **Pull requests:** Pull requests and pull-request comments are excluded from
  issue listings, webhooks, polling, and recovery scans.
- **Conditional GET and transfers:** Prism does not rely on `ETag` conditional
  GETs or dedicated issue-transfer timeline events on Forgejo; repository
  renames are tracked by immutable numeric repository ID.
