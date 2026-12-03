import type { extractMessage } from "./messageServices.js"

type ExtractedMessage = ReturnType<typeof extractMessage>;

// Plataformas de teste em que o bot consegue reconhecer
export type Platform =
    | "discord"
    | "reddit"
    | "hoyolab"
    | "youtube"
    | "twitter"
    | "other";

export type LinkFormat =
    | "image"
    | "video"
    | "page";

export interface ExtractedLink {
    url: string;
    platform: Platform;
    format: LinkFormat;
}


// basicamente uma função que detecta a plataforma utilizando ifs
function detectPlatform(url: URL): Platform {

    const host = url.hostname.toLowerCase();

    const isDomain = (domain: string) =>
        host === domain ||
    host.endsWith(`.${domain}`);

    if (
        isDomain("discord.com") ||
        isDomain("discordapp.com") ||
        isDomain("discordapp.net") ||
        isDomain("discord.gg")
    ) {
        return "discord";
    }

    if (
        isDomain("reddit.com") ||
        isDomain("redd.it")
    ) {
        return "reddit";
    }

    if (isDomain("hoyolab.com")) {
        return "hoyolab";
    }

    if (
        isDomain("youtube.com") ||
        isDomain("youtu.be")
    ) {
        return "youtube";
    }

    if (
        isDomain("twitter.com") ||
        isDomain("x.com")
    ) {
        return "twitter";
    }

    return "other";
}

// detecta o formato da mídia utilizando REGEX

function detectFormat(url: URL): LinkFormat {

    const path = url.pathname.toLowerCase();

        if (/\.(png|jpg|jpeg|webp|gif)$/.test(path)) {
        return "image";
    }

    if (/\.(mp4|webm|mov)$/.test(path)) {
        return "video";
    }

    if (detectPlatform(url) === "youtube") {
        return "video";
    }

    return "page";
}


/* Utilizando um mapa para impedir duplo registro de endereço,
essa função interpreta os endereços, não acessa nada e nem baixa nada.*/
export function extractLinks(
    message: ExtractedMessage
): ExtractedLink[] {

    const links = new Map<string, ExtractedLink>();

    function addLink(value?: string) {

        if (!value) return;

        try {

            const url = new URL(value);

            if (
                url.protocol !== "https:" &&
                url.protocol !== "http:"
            ) return;

            links.set(url.href, {
                url: url.href,
                platform: detectPlatform(url),
                format: detectFormat(url)
            });

        } catch {
            // Ignora endereços inválidos.
        }
    }

    function scanText(text?: string) {

        const matches = text?.match(
            /https?:\/\/[^\s<>"'()\[\]]+/gi
        ) ?? [];

        for (const link of matches) {
            addLink(link.replace(/[.,;!]+$/, ""));
        }
    }

    // Links presentes no texto.
    scanText(message.content);

    // Links presentes nos embeds.
    for (const embed of message.embeds) {

        addLink(embed.url);
        addLink(embed.video?.url);
        addLink(embed.image?.url);
        addLink(embed.thumbnail?.url);

        scanText(embed.title);
        scanText(embed.description);

        for (const field of embed.fields ?? []) {
            scanText(field.name);
            scanText(field.value);
        }
    }

    return [...links.values()];
}