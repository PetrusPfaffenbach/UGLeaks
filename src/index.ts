import "dotenv/config";

import {
    Client,
    Events,
    GatewayIntentBits,
    messageLink,
    Partials
} from "discord.js";

import { saveMessage } from "./services/postService.js";

const client = new Client ({
    intents : [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],

    partials: [
        Partials.Message
    ]
});

client.once(Events.ClientReady, (bot) => {
    console.log("==============================");
    console.log("UGLeaks iniciado!");
    console.log(`Bot: ${bot.user.tag}`);
    console.log("==============================");
});

client.on(Events.MessageCreate, async (message) => {

    try {
        if(message.author.bot) return;

        if(message.content === "!ping") {
            await message.reply("Pong!")
            return;
        }

        await saveMessage(message);
    } catch (error) {
        console.error ("ERRO AO SALVAR", error);
    }
});

const token = process.env.DISCORD_TOKEN;

if (!token) {
    throw new Error("DISCORD_TOKEN ausente!");
}

client.login(token).catch(console.error);