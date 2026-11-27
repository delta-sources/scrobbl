import { REST, Routes } from "discord.js";
import { config } from "./config.js";
import { commandData } from "./commands.js";

const rest = new REST({ version: "10" }).setToken(config.token);

const guildId = process.env.DISCORD_GUILD_ID?.trim();

async function main() {
  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(config.clientId, guildId), {
      body: commandData,
    });
    console.log(`Registered ${commandData.length} guild commands for ${guildId}`);
  } else {
    await rest.put(Routes.applicationCommands(config.clientId), {
      body: commandData,
    });
    console.log(
      `Registered ${commandData.length} global commands (may take up to ~1 hour to appear)`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
