import {
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
} from "discord.js";
import { config } from "./config.js";
import {
  getRecentTracks,
  getTopTracks,
  getUserInfo,
  pickNowOrLast,
} from "./api.js";
import {
  errorEmbed,
  nowPlayingEmbed,
  profileButtons,
  profileEmbed,
  topTracksEmbed,
} from "./embeds.js";

const PERIOD_LABELS = {
  "7day": "Last 7 days",
  "1month": "Last month",
  "3month": "Last 3 months",
  "6month": "Last 6 months",
  "12month": "Last 12 months",
  overall: "All time",
};

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (c) => {
  console.log(`Logged in as ${c.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const username = interaction.options.getString("user", true).trim();

  try {
    await interaction.deferReply();

    if (interaction.commandName === "now-playing") {
      const recent = await getRecentTracks(username, 1);
      const { nowPlaying, last } = pickNowOrLast(recent);
      const track = nowPlaying || last;
      if (!track) {
        await interaction.editReply({
          embeds: [errorEmbed(`No recent listens for **${username}**.`)],
        });
        return;
      }
      await interaction.editReply({
        embeds: [
          nowPlayingEmbed({
            username,
            track,
            isNowPlaying: Boolean(nowPlaying),
          }),
        ],
        components: [profileButtons(username)],
      });
      return;
    }

    if (interaction.commandName === "top-tracks") {
      const period = interaction.options.getString("period") || "7day";
      const data = await getTopTracks(username, period, 10);
      const tracks = data?.toptracks?.track;
      const list = !tracks ? [] : Array.isArray(tracks) ? tracks : [tracks];
      await interaction.editReply({
        embeds: [
          topTracksEmbed({
            username,
            periodLabel: PERIOD_LABELS[period] || period,
            tracks: list,
          }),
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
      const { nowPlaying, last } = pickNowOrLast(recent);
      const track = nowPlaying
        ? { ...nowPlaying, isNowPlaying: true }
        : last
          ? { ...last, isNowPlaying: false }
          : null;

      const images = info?.user?.image;
      const avatar = Array.isArray(images)
        ? images.find((i) => i.size === "large" || i.size === "extralarge")?.[
            "#text"
          ] || images.find((i) => i["#text"])?.["#text"]
        : null;

      await interaction.editReply({
        embeds: [
          profileEmbed({
            username,
            playcount: info?.user?.playcount,
            avatar: avatar || null,
            track,
          }),
        ],
        components: [profileButtons(username)],
      });
      return;
    }
  } catch (err) {
    const message =
      err?.message?.includes("User not found") || err?.code === 6
        ? `User **${username}** was not found on Scrobbl.`
        : err?.message || "Unexpected error talking to Scrobbl.";

    const payload = {
      embeds: [errorEmbed(message)],
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(payload).catch(() => {});
    } else {
      await interaction
        .reply({ ...payload, flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
});

client.login(config.token);
