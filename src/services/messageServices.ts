import { MessageSearchEmbedType, type Message } from "discord.js";
import { snapshot } from "node:test";

export function extractMessage(message: Message) {
    
    // obtem as snapshots de mensagens encaminhadas
    const snapshots = [
        ...message.messageSnapshots.values()
    ];

    const isForwarded = snapshots.length > 0;

    const content = [
        message.content,
        ...snapshots.map(snapshot => snapshot.content)
    ]
        .filter(text => Boolean(text?.trim()))
        .join("\n\n");

    const attachments = [
        ...message.attachments.values(),
        ...snapshots.flatMap(snapshot =>
        [...snapshot.attachments.values()]
        )
    ];

    const embeds = [
        ...message.embeds,
        
        ...snapshots.flatMap(snapshot =>
            snapshot.embeds
        )
    ].map(embed => embed.toJSON());

    return {
        content,
        attachments,
        embeds,
        isForwarded,

        originalMessageId: isForwarded
            ? message.reference?.messageId ?? null : null
    };
}

/*
OBS: esse sistema ele serve para padronizar o sistema de mensagem devido
as diferentes estruturas de uma mensagem convencional e uma encaminhada
*/