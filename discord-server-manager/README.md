# LUNTIAN Discord Server Manager

A Discord.js 14 manager configured for LUNTIAN, a cozy Filipino province-life Roblox game. It creates and organizes the community layout, including five explicitly private operational categories.

## Included layout

1. 🌿 WELCOME TO LUNTIAN — welcome, guidelines, announcements, onboarding, roles, FAQ
2. 🏡 THE LUNTIAN WORLD — game overview, updates, roadmap, sneak peeks, guides, known issues
3. 🌻 COMMUNITY PLAZA — tambayan, introductions, screenshots, fan creations, suggestions, polls, memes
4. 🌾 PROVINCE LIFE — farming, kubo designs, animals, trading, food, province stories
5. 🧰 PLAYER SUPPORT — help, bug reports, player reports, resources
6. 🎥 CREATOR & PARTNER HUB — showcase, alerts, networking, creator lounge
7. 🎉 EVENTS & COMMUNITY ACTIVITIES — announcements, signups, results, giveaways
8. 🎧 VOICE HANGOUTS — casual, farm-together, game-night, music, AFK
9. 🤖 BOT & COMMUNITY TOOLS — commands, bot games, community stats
10. 🔒 STAFF OPERATIONS — private staff coordination, schedules, ticket alerts, meeting notes
11. 🛡️ TRUST & MODERATION — private moderation cases, alerts, appeals, log review
12. 🧪 DEVELOPMENT STUDIO — private dev discussion, QA, bug triage, release management, build review
13. 👑 LEADERSHIP — private leadership planning, operations, budget, staff reviews
14. ⚙️ ADMIN & BOT LOGS — private audit, bot status, automation history

The five private categories explicitly deny `ViewChannel` to `@everyone`. See `BOT-INTEGRATIONS.md` for the access matrix and recommended third-party bots.

## Commands

- `/server-status` — show current server structure counts.
- `/server-preview mode:sync` — preview safe sync.
- `/server-apply mode:sync` — create missing configured categories/channels and update matching ones. Unlisted channels are preserved.
- `/server-preview mode:rebuild` — preview the destructive rebuild scope.
- `/server-apply mode:rebuild` — requires a second confirmation. Deletes only configured categories and all channels currently inside them, then recreates the configured structure. Messages in deleted channels are permanently lost.

## 1. Create the Discord application

1. Open https://discord.com/developers/applications and create an application.
2. Open **Bot**, create the bot, and copy its token privately.
3. Copy the **Application ID** from General Information.
4. Enable Developer Mode in Discord. Copy your server ID and your user ID.
5. Under **OAuth2 → URL Generator**, select `bot` and `applications.commands` scopes.
6. Select `Manage Channels` and `View Channels` bot permissions. Invite it to your server.
7. Ensure the bot role can manage the target categories/channels. It does not need Administrator.

## 2. Configure

1. Copy `.env.example` to `.env`.
2. Fill in `DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID`, and `OWNER_USER_IDS`.
3. Review `config/server-structure.json` and change role names to match your server exactly (case-insensitive).
4. Create the roles manually before syncing. The manager does not create roles; missing role overwrites are skipped with a warning.
5. Enable Discord Community features if you want Announcement channel types. Otherwise change each channel's `type: "announcement"` to `type: "text"` in the JSON.

## 3. Run locally or register commands

Requires Node.js 20 or newer (Node 22 LTS recommended).

```bash
npm install
npm run register
npm start
```

## 4. Host it

Use a persistent Node.js worker (Railway, Render Background Worker, Fly.io, or a VPS). A static website host is not suitable because the bot maintains a Discord Gateway connection.

- Push the project to a private GitHub repository. Do not commit `.env`.
- Set install command: `npm install`
- Set start command: `npm start`
- Add the `.env` values as hosting environment variables.
- Run `npm run register` once using the same environment variables. Repeat if slash command definitions change.
- Confirm logs show `Logged in as ...`.

## 5. First deployment

1. Back up your current server structure before making changes.
2. Create all roles referenced in `config/server-structure.json`.
3. Run `/server-status`.
4. Run `/server-preview mode:sync` and inspect the plan.
5. Run `/server-apply mode:sync`.
6. Test private categories using a regular member account and least-privileged staff test accounts.
7. Invite/configure third-party bots separately; they are not installed by this manager.
8. Audit permissions again after bots are added.

## Safety notes

- Prefer sync for normal updates. It preserves unlisted channels and categories.
- Rebuild permanently deletes messages in managed categories. Preview first and back up before confirming.
- Discord permissions are additive: anyone with Administrator can see private categories despite overwrites.
- Keep bot tokens out of GitHub and Discord messages.
- Do not give every bot Administrator. Grant only the permissions it needs.
- `DRY_RUN=true` can be used to test command flow without making channel changes.
