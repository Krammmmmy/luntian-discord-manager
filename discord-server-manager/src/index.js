import 'dotenv/config';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';
import { loadStructure } from './config.js';
import { createPlan, createRebuildPlan, rebuildStructure, syncStructure } from './manager.js';

const { DISCORD_TOKEN, GUILD_ID } = process.env;
const OWNER_IDS = new Set((process.env.OWNER_USER_IDS ?? '').split(',').map((id) => id.trim()).filter(Boolean));
const DRY_RUN = String(process.env.DRY_RUN ?? 'false').toLowerCase() === 'true';
if (!DISCORD_TOKEN || !GUILD_ID) throw new Error('Missing DISCORD_TOKEN or GUILD_ID environment variables.');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const pendingConfirmations = new Map();

function isAuthorized(interaction) {
  return interaction.guild?.ownerId === interaction.user.id
    || OWNER_IDS.has(interaction.user.id)
    || interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
    || interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
}

function clipLines(lines, max = 25) {
  const shown = lines.slice(0, max);
  const extra = lines.length - shown.length;
  return shown.join('\n') + (extra > 0 ? `\n…and ${extra} more.` : '');
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}. Guild target: ${GUILD_ID}. Dry run: ${DRY_RUN}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton()) {
    const pending = pendingConfirmations.get(interaction.customId);
    if (!pending) return interaction.reply({ content: 'This confirmation has expired. Run /server-apply again.', flags: MessageFlags.Ephemeral });
    if (pending.userId !== interaction.user.id) return interaction.reply({ content: 'Only the person who started this operation can confirm it.', flags: MessageFlags.Ephemeral });
    pendingConfirmations.delete(interaction.customId);
    if (interaction.customId.startsWith('cancel:')) {
      return interaction.update({ content: 'Rebuild cancelled. No channels were changed.', components: [] });
    }
    await interaction.update({ content: 'Confirmation received. Rebuilding configured categories…', components: [] });
    try {
      const guild = await client.guilds.fetch(GUILD_ID);
      await guild.channels.fetch();
      const structure = loadStructure();
      const results = await rebuildStructure(guild, structure, { dryRun: DRY_RUN });
      await interaction.followUp({ content: `${DRY_RUN ? '**DRY RUN — no changes made.**\n' : '**Rebuild complete.**\n'}${clipLines(results, 20)}`, flags: MessageFlags.Ephemeral });
    } catch (error) {
      console.error(error);
      await interaction.followUp({ content: `Rebuild failed: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  if (!interaction.guild || interaction.guildId !== GUILD_ID) {
    return interaction.reply({ content: 'This bot is configured for a different server.', flags: MessageFlags.Ephemeral });
  }
  if (!isAuthorized(interaction)) {
    return interaction.reply({ content: 'You are not authorized. Ask the server owner to add your user ID to OWNER_USER_IDS or grant Administrator/Manage Server.', flags: MessageFlags.Ephemeral });
  }

  if (interaction.commandName === 'server-status') {
    await interaction.guild.channels.fetch();
    const channels = interaction.guild.channels.cache;
    const categories = channels.filter((channel) => channel.type === 4).size;
    const text = channels.filter((channel) => channel.type === 0 || channel.type === 5).size;
    const voice = channels.filter((channel) => channel.type === 2).size;
    return interaction.reply({ content: `**Server structure**\nCategories: ${categories}\nText/announcement channels: ${text}\nVoice channels: ${voice}\nTotal: ${channels.size}`, flags: MessageFlags.Ephemeral });
  }

  let structure;
  try { structure = loadStructure(); }
  catch (error) { return interaction.reply({ content: `Configuration error: ${error.message}`, flags: MessageFlags.Ephemeral }); }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  await interaction.guild.channels.fetch();

  const mode = interaction.options.getString('mode', true);
  if (interaction.commandName === 'server-preview') {
    const lines = mode === 'rebuild'
      ? createRebuildPlan(interaction.guild, structure)
      : createPlan(interaction.guild, structure);
    const warning = mode === 'rebuild'
      ? '\n\n**Rebuild scope:** only the configured categories and their child channels are deleted. Other categories/channels and all roles remain untouched.'
      : '\n\n**Safe sync:** existing matching channels are updated; missing channels are created. Unlisted channels are not deleted.';
    return interaction.editReply(`**${mode.toUpperCase()} PREVIEW**\n${clipLines(lines)}${warning}`);
  }

  if (mode === 'sync') {
    try {
      const results = await syncStructure(interaction.guild, structure, { dryRun: DRY_RUN });
      return interaction.editReply(`${DRY_RUN ? '**DRY RUN — no changes made.**\n' : '**Safe sync complete.**\n'}${clipLines(results, 25)}`);
    } catch (error) {
      console.error(error);
      return interaction.editReply(`Sync failed: ${error.message}`);
    }
  }

  const confirmId = `confirm:${interaction.id}`;
  const cancelId = `cancel:${interaction.id}`;
  pendingConfirmations.set(confirmId, { userId: interaction.user.id });
  pendingConfirmations.set(cancelId, { userId: interaction.user.id });
  setTimeout(() => { pendingConfirmations.delete(confirmId); pendingConfirmations.delete(cancelId); }, 60_000).unref?.();
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(confirmId).setLabel('Confirm managed rebuild').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(cancelId).setLabel('Cancel').setStyle(ButtonStyle.Secondary),
  );
  return interaction.editReply({
    content: `**Destructive action — review before confirming.**\nThis deletes the configured categories and every channel currently inside them, then recreates the configured structure. Messages in those deleted channels will be lost. Roles and channels outside the configured categories are not deleted.\n\nRun /server-preview mode:rebuild first if you have not reviewed the plan.`,
    components: [row],
  });
});

client.login(DISCORD_TOKEN);
