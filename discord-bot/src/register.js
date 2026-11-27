import { REST, Routes, SlashCommandBuilder } from "discord.js";
import { config } from "./config.js";

const commands = [
  new SlashCommandBuilder()
    .setName("now-playing")
    .setDescription("Show what a user is listening to (or last played)")
    .addStringOption((o) =>
      o.setName("user").setDescription("Scrobbl username").setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName("top-tracks")
    .setDescription("Top tracks for a user")
    .addStringOption((o) =>
      o.setName("user").setDescription("Scrobbl username").setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName("period")
        .setDescription("Time period (default: 7 days)")
        .addChoices(
          { name: "7 days", value: "7day" },
          { name: "1 month", value: "1month" },
          { name: "3 months", value: "3month" },
          { name: "6 months", value: "6month" },
          { name: "12 months", value: "12month" },
          { name: "Overall", value: "overall" },
        ),
    ),
  new SlashCommandBuilder()
    .setName("profile")
    .setDescription("Profile summary with last / now playing")
    .addStringOption((o) =>
      o.setName("user").setDescription("Scrobbl username").setRequired(true),
    ),
].map((c) => c.toJSON());

const rest = new REST({ version: "10" }).setToken(config.token);

await rest.put(Routes.applicationCommands(config.clientId), { body: commands });
console.log(`Registered ${commands.length} global slash commands.`);
