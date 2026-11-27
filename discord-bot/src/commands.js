import { SlashCommandBuilder } from "discord.js";
import {
  getRecentTracks,
  getTopTracks,
  getUserInfo,
  pickNowOrLast,
} from "./api.js";
import {
  avatarFromUserInfo,
  nowPlayingEmbed,
  profileButtons,
  profileEmbed,
  topTracksEmbed,
} from "./embeds.js";

const PERIOD_CHOICES = [
  { name: "Last 7 days", value: "7day" },
  { name: "Last 30 days", value: "1month" },
  { name: "Last 3 months", value: "3month" },
  { name: "Last 6 months", value: "6month" },
  { name: "Last 12 months", value: "12month" },
  { name: "All time", value: "overall" },
];

const PERIOD_LABELS = Object.fromEntries(PERIOD_CHOICES.map((c) => [c.value, c.name]));

export const commandData = [
  new SlashCommandBuilder()
    .setName("now-playing")
    .setDescription("Show what someone is listening to on Scrobbl")
    .addStringOption((o) =>
      o.setName("user").setDescription("Scrobbl username").setRequired(true),
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName("top-tracks")
    .setDescription("Top tracks for a Scrobbl user")
    .addStringOption((o) =>
      o.setName("user").setDescription("Scrobbl username").setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName("period")
        .setDescription("Time range")
        .setRequired(false)
        .addChoices(...PERIOD_CHOICES),
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName("profile")
    .setDescription("Scrobbl profile summary with last / now playing")
    .addStringOption((o) =>
      o.setName("user").setDescription("Scrobbl username").setRequired(true),
    )
    .toJSON(),
];

export async function handleCommand(interaction) {
  await interaction.deferReply();
  const username = interaction.options.getString("user", true).trim();

  try {
    if (interaction.commandName === "now-playing") {
      const [info, recent] = await Promise.all([
        getUserInfo(username).catch(() => null),
        getRecentTracks(username, 1),
      ]);
      const state = pickNowOrLast(recent);
      const track = state.nowPlaying || state.last;
      if (!track) {
        await interaction.editReply({ content: `No recent plays found for **${username}**.` });
        return;
      }
      await interaction.editReply({
        embeds: [
          nowPlayingEmbed(username, track, {
            isNowPlaying: Boolean(state.nowPlaying),
            avatarUrl: avatarFromUserInfo(info),
          }),
        ],
        components: [profileButtons(username)],
      });
      return;
    }

    if (interaction.commandName === "top-tracks") {
      const period = interaction.options.getString("period") || "7day";
      const [info, payload] = await Promise.all([
        getUserInfo(username).catch(() => null),
        getTopTracks(username, period, 10),
      ]);
      const tracks = payload?.toptracks?.track;
      const list = !tracks ? [] : Array.isArray(tracks) ? tracks : [tracks];
      await interaction.editReply({
        embeds: [
          topTracksEmbed(
            username,
            list,
            PERIOD_LABELS[period] || period,
            avatarFromUserInfo(info),
          ),
        ],
        components: [profileButtons(username)],
      });
      return;
    }

    if (interaction.commandName === "profile") {
      const [info, recent] = await Promise.all([
        getUserInfo(username),
        getRecentTracks(username, 1),
      ]);
      const state = pickNowOrLast(recent);
      await interaction.editReply({
        embeds: [profileEmbed(info, state)],
        components: [profileButtons(username)],
      });
      return;
    }

    await interaction.editReply({ content: "Unknown command." });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong.";
    await interaction.editReply({ content: `❌ ${message}` });
  }
}
