import 'dotenv/config';
import { REST, Routes, SlashCommandBuilder } from 'discord.js';

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID) {
  throw new Error('Missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID in environment variables.');
}

// Authorization is enforced in the bot handler so OWNER_USER_IDS can use commands
// even if they do not have the Discord Manage Server permission.
const commands = [
  new SlashCommandBuilder()
    .setName('server-preview')
    .setDescription('Preview the configured channel changes without modifying the server.')
    .addStringOption((option) => option.setName('mode').setDescription('Which operation to preview').setRequired(true)
      .addChoices({ name: 'Safe sync (preserve existing channels)', value: 'sync' }, { name: 'Managed rebuild (delete configured categories first)', value: 'rebuild' })),
  new SlashCommandBuilder()
    .setName('server-apply')
    .setDescription('Apply the configured channel structure.')
    .addStringOption((option) => option.setName('mode').setDescription('Which operation to apply').setRequired(true)
      .addChoices({ name: 'Safe sync (preserve existing channels)', value: 'sync' }, { name: 'Managed rebuild (confirmation required)', value: 'rebuild' })),
  new SlashCommandBuilder()
    .setName('server-status')
    .setDescription('Show the current channel and category counts.'),
].map((command) => command.toJSON());

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
console.log(`Registered ${commands.length} guild slash commands for ${GUILD_ID}.`);
