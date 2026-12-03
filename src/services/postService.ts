import { MessageManager, type Message } from "discord.js"
import { supabase } from "../database/supabase.js"

import {
    monitoredChannels,
    type Category
} from "../config/channels.js";

export async function saveMessage(message: Message) {
    
    const channel = monitoredChannels[message.channelId];

    if(!channel || !message.inGuild()) return;

    if (message.author.bot) return;

    const content = message.content.trim();

    // aqui vamos classificar as publicações dos leaks como os da chel
    let category: Category | null = channel.defaultCategory;

    if(/^#leak(?:\s|$)/i.test(content)) {
        category = "leak";
    } else if (/^#midia(?:\s|$)/i.test(content)) {
        category = "media"
    }

    if (!category) return; // ignora mensagens sem categorias (mensagens comums carai)

    const attachments = message.attachments.map((file) => ({
        id: file.id,
        name: file.name,
        url: file.url,
        contentType: file.contentType,
        size: file.size
    }));

    if (!content && attachments.length === 0) return;

    const post = {
        message_id: message.id,
        channel_id: message.channelId,

        game: channel.game,
        category: category,
        content: content,
        attachments: attachments,
        source_url: message.url,
        created_at: message.createdAt.toISOString()
    };

    const { error } = await supabase
    .from("posts")
    .upsert(post, {
        onConflict: "message_id"
    });

    if(error) {
        throw new Error(error.message);
    }

    console.log(
        `[SALVO] ${channel.game.toUpperCase()} | ${category} | ${message.id}`
    );

}