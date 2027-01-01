import {
  ChannelType,
  PermissionFlagsBits,
  PermissionsBitField,
} from 'discord.js';

const channelTypes = {
  text: ChannelType.GuildText,
  voice: ChannelType.GuildVoice,
  announcement: ChannelType.GuildAnnouncement,
};

function findManagedCategory(guild, categorySpec) {
  const acceptedNames = [categorySpec.name, ...(categorySpec.legacyNames ?? [])].map((name) => name.toLowerCase());
  return guild.channels.cache.find((channel) =>
    channel.type === ChannelType.GuildCategory && acceptedNames.includes(channel.name.toLowerCase()),
  );
}

function findManagedChild(guild, parentId, channelSpec) {
  const acceptedNames = [channelSpec.name, ...(channelSpec.legacyNames ?? [])].map((name) => name.toLowerCase());
  return guild.channels.cache.find((channel) => channel.parentId === parentId && acceptedNames.includes(channel.name.toLowerCase()));
}

function resolvePermissionNames(names = []) {
  const unknown = names.filter((name) => !(name in PermissionFlagsBits));
  if (unknown.length) throw new Error(`Unknown permission name(s): ${unknown.join(', ')}`);
  return new PermissionsBitField(names.map((name) => PermissionFlagsBits[name]));
}

async function buildOverwrites(guild, permissionConfig = {}) {
  const overwrites = [];
  for (const [roleName, rules] of Object.entries(permissionConfig)) {
    let target;
    if (roleName === '@everyone') target = guild.roles.everyone;
    else {
      target = guild.roles.cache.find((role) => role.name.toLowerCase() === roleName.toLowerCase());
      if (!target) {
        console.warn(`[permissions] Role "${roleName}" not found; skipping its overwrite.`);
        continue;
      }
    }
    const allow = resolvePermissionNames(rules.allow ?? []);
    const deny = resolvePermissionNames(rules.deny ?? []);
    overwrites.push({ id: target.id, allow, deny });
  }
  // Explicitly keep the bot able to see and manage its configured categories,
  // including private staff areas where @everyone is denied ViewChannel.
  const me = guild.members.me ?? await guild.members.fetchMe().catch(() => null);
  if (me) {
    overwrites.push({
      id: me.id,
      allow: new PermissionsBitField([
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.Connect,
        PermissionFlagsBits.Speak,
      ]),
    });
  }
  return overwrites;
}

function sameType(channel, type) {
  return channel.type === type;
}

export function createPlan(guild, structure) {
  const lines = [];
  const categoryCache = [...guild.channels.cache.values()];
  for (const category of structure.categories) {
    const existingCategory = categoryCache.find((c) => c.type === ChannelType.GuildCategory && [category.name, ...(category.legacyNames ?? [])].some((name) => c.name.toLowerCase() === name.toLowerCase()));
    lines.push(`${existingCategory ? 'UPDATE' : 'CREATE'} category: ${category.name}`);
    for (const item of category.channels) {
      const expectedType = channelTypes[item.type];
      const existing = categoryCache.find((c) => c.parentId === existingCategory?.id && [item.name, ...(item.legacyNames ?? [])].some((name) => c.name.toLowerCase() === name.toLowerCase()));
      if (existing && !sameType(existing, expectedType)) {
        lines.push(`REPLACE channel (type mismatch): ${category.name}/${item.name}`);
      } else {
        lines.push(`${existing ? 'UPDATE' : 'CREATE'} ${item.type}: ${category.name}/${item.name}`);
      }
    }
  }
  return lines;
}

export async function syncStructure(guild, structure, { dryRun = false } = {}) {
  const results = [];
  for (const [categoryIndex, categorySpec] of structure.categories.entries()) {
    let category = findManagedCategory(guild, categorySpec);
    if (!category) {
      if (dryRun) { results.push(`Would create category: ${categorySpec.name}`); continue; }
      category = await guild.channels.create({ name: categorySpec.name, type: ChannelType.GuildCategory });
      results.push(`Created category: ${categorySpec.name}`);
    } else results.push(`Found category: ${categorySpec.name}`);

    if (!dryRun) {
      const overwrites = await buildOverwrites(guild, categorySpec.permissions);
      await category.permissionOverwrites.set(overwrites, 'Applied Discord Server Manager configuration');
      await category.setPosition(categorySpec.position ?? categoryIndex);
    }

    for (const [channelIndex, channelSpec] of categorySpec.channels.entries()) {
      const expectedType = channelTypes[channelSpec.type];
      let channel = findManagedChild(guild, category.id, channelSpec);
      if (channel && !sameType(channel, expectedType)) {
        if (dryRun) { results.push(`Would replace wrong-type channel: ${categorySpec.name}/${channelSpec.name}`); continue; }
        await channel.delete('Replacing channel because its configured type changed');
        channel = null;
      }
      if (!channel) {
        if (dryRun) { results.push(`Would create ${channelSpec.type}: ${categorySpec.name}/${channelSpec.name}`); continue; }
        channel = await guild.channels.create({
          name: channelSpec.name,
          type: expectedType,
          parent: category.id,
          topic: channelSpec.type === 'text' || channelSpec.type === 'announcement' ? channelSpec.topic : undefined,
          nsfw: channelSpec.nsfw ?? false,
          rateLimitPerUser: channelSpec.slowmode ?? 0,
          userLimit: channelSpec.type === 'voice' ? channelSpec.userLimit : undefined,
        });
        await channel.lockPermissions().catch((error) => console.warn(`Could not sync permissions for ${channel.name}: ${error.message}`));
        results.push(`Created ${channelSpec.type}: ${categorySpec.name}/${channelSpec.name}`);
      } else {
        if (!dryRun) {
          const edit = {
            name: channelSpec.name,
            parent: category.id,
            position: channelSpec.position ?? channelIndex,
          };
          if (channelSpec.type === 'text' || channelSpec.type === 'announcement') {
            edit.topic = channelSpec.topic ?? null;
            edit.nsfw = channelSpec.nsfw ?? false;
            edit.rateLimitPerUser = channelSpec.slowmode ?? 0;
          }
          if (channelSpec.type === 'voice') edit.userLimit = channelSpec.userLimit ?? 0;
          await channel.edit(edit, { reason: 'Applied Discord Server Manager configuration' });
          // Keep category-level permission rules synchronized on managed children.
          await channel.lockPermissions().catch((error) => console.warn(`Could not sync permissions for ${channel.name}: ${error.message}`));
        }
        results.push(`${dryRun ? 'Would update' : 'Updated'} ${channelSpec.type}: ${categorySpec.name}/${channelSpec.name}`);
      }
    }
  }
  return results;
}

export function createRebuildPlan(guild, structure) {
  const lines = [];
  for (const categorySpec of structure.categories) {
    const category = findManagedCategory(guild, categorySpec);
    if (!category) continue;
    const children = guild.channels.cache.filter((c) => c.parentId === category.id);
    lines.push(`DELETE category and ${children.size} channel(s): ${category.name}`);
  }
  lines.push('Then recreate every category and channel listed in config/server-structure.json.');
  lines.push('Unlisted categories/channels, roles, members, and messages outside the listed categories are not touched.');
  return lines;
}

export async function rebuildStructure(guild, structure, { dryRun = false } = {}) {
  const removed = [];
  // Only categories explicitly present in the configuration are considered managed.
  for (const categorySpec of structure.categories) {
    const category = findManagedCategory(guild, categorySpec);
    if (!category) continue;
    const children = guild.channels.cache.filter((c) => c.parentId === category.id);
    if (!dryRun) {
      for (const [, child] of children) {
        await child.delete(`Confirmed rebuild of managed category ${category.name}`);
        removed.push(`Deleted channel: ${category.name}/${child.name}`);
      }
      await category.delete('Confirmed rebuild of managed category');
    }
    removed.push(`${dryRun ? 'Would delete' : 'Deleted'} category: ${category.name}`);
  }
  if (dryRun) return removed;
  const created = await syncStructure(guild, structure, { dryRun: false });
  return [...removed, ...created];
}
