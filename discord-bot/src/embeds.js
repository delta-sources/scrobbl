import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from "discord.js";
import { BRAND_COLOR, config } from "./config.js";

export function profileUrl(username) {
  return `${config.webUrl}/u/${encodeURIComponent(username)}`;
}

export function profileButtons(username) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("View Profile")
      .setStyle(ButtonStyle.Link)
      .setURL(profileUrl(username)),
    new ButtonBuilder()
      .setLabel("Try Scrobbl")
      .setStyle(ButtonStyle.Link)
      .setURL(config.webUrl),
  );
}

export function nowPlayingEmbed(username, track, { isNowPlaying, avatarUrl } = {}) {
  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setAuthor({
      name: isNowPlaying ? `Now playing for ${username}` : `Last played for ${username}`,
      iconURL: avatarUrl || undefined,
      url: profileUrl(username),
    })
    .setTitle(track.title)
    .setURL(profileUrl(username))
    .setDescription(
      `**${track.artist}**${track.album ? ` · ${track.album}` : ""}`,
    )
    .setFooter({
      text: isNowPlaying
        ? "● Scrobbling now · Scrobbl"
        : track.playedAt
          ? `${track.playedAt} · Scrobbl`
          : "Scrobbl",
    });

  if (track.image) embed.setThumbnail(track.image);
  return embed;
}

export function topTracksEmbed(username, tracks, periodLabel, avatarUrl) {
  const lines = tracks.map((t, i) => {
    const rank = t["@attr"]?.rank ?? String(i + 1);
    const artist = t.artist?.name || "Unknown";
    return `**${rank}.** ${t.name} — ${artist} *(${t.playcount} plays)*`;
  });

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setAuthor({
      name: `Top tracks for ${username}`,
      iconURL: avatarUrl || undefined,
      url: profileUrl(username),
    })
    .setTitle(periodLabel)
    .setDescription(lines.length ? lines.join("\n") : "_No scrobbles in this period yet._")
    .setFooter({ text: "Scrobbl" });

  return embed;
}

export function profileEmbed(userInfo, trackState) {
  const name = userInfo?.user?.name || "unknown";
  const playcount = Number(userInfo?.user?.playcount || 0);
  const images = userInfo?.user?.image;
  let avatarUrl = null;
  if (Array.isArray(images)) {
    const order = ["extralarge", "large", "medium", "small"];
    for (const size of order) {
      const hit = images.find((i) => i.size === size && i["#text"]);
      if (hit?.["#text"]) {
        avatarUrl = hit["#text"];
        break;
      }
    }
  }

  let description = "No recent listens.";
  let art = null;
  if (trackState?.nowPlaying) {
    description = `**Now playing:** ${trackState.nowPlaying.title} — ${trackState.nowPlaying.artist}`;
    art = trackState.nowPlaying.image;
  } else if (trackState?.last) {
    description = `**Last played:** ${trackState.last.title} — ${trackState.last.artist}`;
    art = trackState.last.image;
  }

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setAuthor({
      name,
      iconURL: avatarUrl || undefined,
      url: profileUrl(name),
    })
    .setTitle(`${name} on Scrobbl`)
    .setURL(profileUrl(name))
    .setDescription(description)
    .addFields({
      name: "Total scrobbles",
      value: playcount.toLocaleString(),
      inline: true,
    })
    .setFooter({ text: "Scrobbl" });

  if (avatarUrl) embed.setThumbnail(avatarUrl);
  if (art) embed.setImage(art);

  return embed;
}

export function avatarFromUserInfo(userInfo) {
  const images = userInfo?.user?.image;
  if (!Array.isArray(images)) return null;
  const order = ["extralarge", "large", "medium", "small"];
  for (const size of order) {
    const hit = images.find((i) => i.size === size && i["#text"]);
    if (hit?.["#text"]) return hit["#text"];
  }
  return null;
}
