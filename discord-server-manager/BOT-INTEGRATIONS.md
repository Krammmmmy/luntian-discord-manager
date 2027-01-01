# LUNTIAN — Bot stack and staff access guide

This guide is for the LUNTIAN Roblox province-life community. Bots listed here are separate Discord applications: invite and configure them individually. The custom Server Manager creates channels and applies the permission layout; it does not install third-party bots or configure their dashboards automatically.

## Recommended bot stack

Avoid installing several bots that do the same job. Start with the essential core below, then add optional community bots only when the server needs them.

| Bot | Purpose in LUNTIAN | Recommendation | Website |
|---|---|---|---|
| Carl-bot | Reaction roles, embeds, role menus, logs, automod | Core choice for role menus and utility automation | https://carl.gg/ |
| Wick | Anti-raid, anti-nuke, join protection | Strongly recommended for a public server; configure carefully | https://wickbot.com/ |
| Ticket Tool | Private support tickets, player reports, applications | Core support workflow | https://tickettool.xyz/ |
| Arcane | Chat activity XP, levels, optional rewards | Optional engagement; keep rewards cosmetic | https://arcane.bot/ |
| Sesh | Event scheduling, RSVPs, reminders | Useful for game nights, playtests, community events | https://sesh.fyi/ |
| Statbot | Member, message, and voice activity analytics | Optional community health reporting | https://statbot.net/ |
| GiveawayBot | Timed giveaways and winner selection | Optional; publish clear eligibility rules | https://giveawaybot.party/ |
| Jockie Music | Music in voice channels | Optional entertainment | https://www.jockiemusic.com/ |
| Dank Memer | Chat games and memes | Optional fun bot; keep its economy separate from LUNTIAN game currency | https://dankmemer.lol/ |

### Choose one primary moderation / welcome setup

Carl-bot is the recommended starting point for reaction roles and logging. If you prefer an all-in-one moderation dashboard, consider Dyno instead: https://dyno.gg/. Do not enable overlapping welcome, autorole, automod, and logging actions in multiple bots at the same time. Discord's built-in AutoMod and Community Onboarding should also be enabled where available.

A polished LUNTIAN stack would be:

1. Carl-bot — reaction roles, utility embeds, and selected logs.
2. Wick — anti-raid and server protection.
3. Ticket Tool — private player support and applications.
4. Arcane — optional activity levels.
5. Sesh — events and reminders.
6. Statbot — optional analytics.
7. GiveawayBot — only when running giveaways.
8. Jockie Music or Dank Memer — optional fun; neither is essential.

## Channel layout added by version 3.0

The server manager now includes 18 categories and dedicated staff spaces. Four additional private categories have been added:

- `📣・COMMUNITY MANAGEMENT` — community planning, escalated feedback, member concerns, community health, private voice.
- `🤝・CREATOR PARTNERSHIPS` — creator applications, roster, campaigns, assets, private voice.
- `💼・BUSINESS & FINANCE` — revenue reports, expenses, budget planning, payment approvals.
- `🧑‍💼・RECRUITMENT & STAFFING` — staff applications, interviews, onboarding, handbook drafts.

Existing private categories remain:

- `🔒・STAFF OPERATIONS`
- `🛡️・TRUST & MODERATION`
- `🧪・DEVELOPMENT STUDIO`
- `👑・LEADERSHIP`
- `⚙️・ADMIN & BOT LOGS`

All of these categories deny `ViewChannel` to `@everyone`. Access is granted only to the staff roles listed in the JSON configuration. Make sure those roles exist and match the configured names before syncing.

## Staff role access matrix

| Role | Intended access |
|---|---|
| Owner | All categories and server-wide oversight |
| Co-Owner | Leadership, operations, business, and broad staff coordination |
| Head Admin | Senior operations, community, moderation, and leadership |
| Admin | Staff operations, moderation, community management |
| Head Moderator | Moderation, staff operations, recruitment support |
| Moderator | Moderation cases, alerts, staff operations |
| Support Team | Player support and staff operations |
| Event Manager | Event channels and event coordination |
| Game Developer | Development Studio and release coordination |
| Builder | Development Studio and build review |
| QA Tester | Development Studio and QA testing |
| Content Creator / Streamer / Partner | Public Creator Hub; partnership private channels only if explicitly granted by leadership |
| Community Manager | Community Management |
| Creator Manager | Creator Partnerships |
| Finance Manager | Business & Finance |
| Recruitment Manager | Recruitment & Staffing |

Important: Discord role permissions are cumulative. A member with `Administrator` can bypass channel visibility restrictions. Do not give Administrator to ordinary staff or bots. The bot role must be above any roles it needs to manage, but it does not need Administrator for this channel manager.

## Recommended setup sequence

1. Create the roles above manually in Discord. Give `Administrator` only to the trusted Owner account(s), not to the bot by default.
2. Keep the bot's own role above roles it must assign or manage. The channel manager only configures channels and permission overwrites; it does not create roles.
3. Invite the bots from their official sites and grant only the permissions each feature needs.
4. In Carl-bot, configure role menus in `🎭・choose-your-roles`; send logs to `⚙️・ADMIN & BOT LOGS/📋・server-audit-log` only if you deliberately grant the bot access there.
5. In Ticket Tool, set support-ticket access to Support Team, Moderator, Head Moderator, Admin, Head Admin, and Owner. Route ticket alerts to `🔒・STAFF OPERATIONS/🎟️・ticket-queue`. Set transcripts to a restricted location and define a retention policy.
6. In Wick, test join protection and anti-raid actions with a small trusted group before enabling aggressive automatic punishments.
7. Configure Arcane only if you want chat XP. Exclude spam and bot-command channels from XP if the dashboard allows it. Avoid rewarding spam.
8. Use Sesh for scheduled playtests and events. Use Discord Scheduled Events for simple events if that is enough.
9. Add Statbot only if the team will review its metrics. Tell members what activity is measured and avoid collecting more than needed.
10. Test every private category with a normal member account and each staff role. Never assume a permission is correct just because an admin can see the channel.

## Privacy and operational safeguards

- Keep finance, staff applications, moderation cases, appeals, and creator agreements private.
- Do not post passwords, API keys, payment credentials, identity documents, or private personal details in Discord channels.
- Limit ticket transcript access to the smallest necessary team and set a retention period.
- Avoid logging message content or deleted-message snapshots unless needed for moderation and disclosed in your rules.
- Review bot permissions and premium terms before inviting. Bot features and free-plan limits can change.
- For LUNTIAN giveaways, publish the prize, eligibility, end date/time (Philippine Time), winner selection method, and claim deadline.
