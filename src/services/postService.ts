
import type { Message } from "discord.js";
import { supabase } from "../database/supabase.js";

import {
    monitoredChannels,
    isDevelopment,
    type Category
} from "../config/channels.js";

import { extractMessage } from "./messageServices.js";
import { uploadAttachment } from "./storageServices.js";

export async function saveMessage(message: Message) {

    // Identifica o canal
    const channel = monitoredChannels[message.channelId];

    if (!channel || !message.inGuild()) return;

    if (message.author.bot) return;

    // Extrai os dados da mensagem
    const extracted = extractMessage(message);

    const content = extracted.content.trim();
    const caption = message.content.trim();

    // Classifica a publicação
    let category: Category | null =
        channel.defaultCategory;

    if (/^#leaks?(?:\s|$)/i.test(caption)) {

        category = "leak";

    } else if (
        /^#(?:midia|mídia|media)(?:\s|$)/i.test(caption)
    ) {

        category = "media";

    } else if (extracted.isForwarded) {

        category = "leak";

    }

    // Ignora mensagens comuns
    if (!category) return;

    // Verifica se existe conteúdo
    if (
        !content &&
        extracted.attachments.length === 0 &&
        extracted.embeds.length === 0
    ) {
        return;
    }

    // Processa os arquivos anexados
    const attachments = await Promise.all(
        extracted.attachments.map(async (file) => {

            let storagePath: string | null = null;

            try {

                storagePath = await uploadAttachment(
                    file,
                    channel.game,
                    message.id
                );

            } catch (error) {

                console.error("[ERRO STORAGE]", error);

            }

            return {
                id: file.id,
                name: file.name,
                url: file.url,
                contentType: file.contentType,
                size: file.size,
                storagePath
            };
        })
    );

    // Monta o objeto para o PostgreSQL
    const post = {
        message_id: message.id,
        channel_id: message.channelId,
        is_test: isDevelopment,
        game: channel.game,
        category,

        content,
        attachments,
        embeds: extracted.embeds,

        is_forwarded: extracted.isForwarded,
        original_message_id: extracted.originalMessageId,

        source_url: message.url,
        created_at: message.createdAt.toISOString()
    };

    // Salva no banco
    const { error } = await supabase
        .from("posts")
        .upsert(post, {
            onConflict: "message_id"
        });

    if (error) {
        throw new Error(error.message);
    }

    console.log(
        `[SALVO] ${channel.game.toUpperCase()} | ` +
        `${category} | ` +
        `Forwarded: ${extracted.isForwarded} | ` +
        `Anexos: ${attachments.length} | ` +
        `${message.id}`
    );
}
