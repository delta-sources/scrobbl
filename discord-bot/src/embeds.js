import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from "discord.js";
import { BRAND_COLOR, config } from "./config.js";

export function profileButtons(username) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("View Profile")
      .setStyle(ButtonStyle.Link)
      .setURL(`${config.webUrl}/u/${encodeURIComponent(username)}`),
    new ButtonBuilder()
      .setLabel("Try Scrobbl")
      .setStyle(ButtonStyle.Link)
      .setURL(config.webUrl),
  );
}

export function nowPlayingEmbed({ username, track, isNowPlaying }) {
  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setAuthor({ name: username, url: `${config.webUrl}/u/${encodeURIComponent(username)}` })
    .setTitle(isNowPlaying ? "Now playing" : "Last played")
    .setDescription(
      `**${track.title}**\n${track.artist}${track.album ? `\n*${track.album}*` : ""}`,
    )
    .setFooter({ text: "Scrobbl" })
    .setTimestamp();

  if (track.image) embed.setThumbnail(track.image);
  if (!isNowPlaying && track.playedAt) {
    embed.addFields({ name: "When", value: track.playedAt, inline: true });
  }

  return embed;
}

export function topTracksEmbed({ username, periodLabel, tracks }) {
  const lines =
    tracks.length === 0
      ? "_No plays in this period._"
      : tracks
          .map((t, i) => {
            const name = t.name || t.title;
            const artist = t.artist?.name || t.artist || "Unknown";
            const plays = t.playcount || t.plays || "?";
            return `**${i + 1}.** ${name} — ${artist} · \`${plays}\``;
          })
          .join("\n");

  return new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setAuthor({ name: username, url: `${config.webUrl}/u/${encodeURIComponent(username)}` })
    .setTitle(`Top tracks · ${periodLabel}`)
    .setDescription(lines)
    .setFooter({ text: "Scrobbl" })
    .setTimestamp();
}

export function profileEmbed({ username, playcount, avatar, track }) {
  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setAuthor({ name: username, url: `${config.webUrl}/u/${encodeURIComponent(username)}` })
    .setTitle(`${username}'s profile`)
    .addFields({
      name: "Scrobbles",
      value: String(playcount ?? "0"),
      inline: true,
    })
    .setFooter({ text: "Scrobbl" })
    .setTimestamp();

  if (avatar) embed.setThumbnail(avatar);

  if (track) {
    embed.addFields({
      name: track.isNowPlaying ? "Now playing" : "Last played",
      value: `**${track.title}** — ${track.artist}`,
    });
    if (track.image) embed.setImage(track.image);
  }

  return embed;
}

export function errorEmbed(message) {
  return new EmbedBuilder()
    .setColor(0xef4444)
    .setTitle("Something went wrong")
    .setDescription(message)
    .setFooter({ text: "Scrobbl" });
}
