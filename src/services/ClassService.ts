/* CLASS SERIVCE

começaremos atuando utilizando 4 classificações:

Leak: vazamento.
Official: Anúncios, Trailers e eventos.
Media: imagens, fanarts e e mídias em geral.
Unknown: informação sem classe/desconhecida.

além disso teremos duas informações:

status -> informa se tal dado foi classificado, pendente ou ignorado.
reason -> explica por que o algorítimo tomou tal decisão.

*/

import type {extractMessage} from "./messageServices.js"
import type {ExtractedLink} from "./linkService.js"
import type {Category} from "../config/channels.js"

type ExtractedMessage = ReturnType<typeof extractMessage>;


// utilizando tipos já existentes nos demais Services
export type ClassificationCategory =
    | Category
    | "official"
    | "unknown";

export type ClassificationStatus =
    | "classified"
    | "pending"
    | "ignored";

    export interface ClassificationResult {
        category: ClassificationCategory | null;
        status: ClassificationStatus;
        reason: string;
    }


interface ClassificationInput {
    caption: string;
    extracted: ExtractedMessage;
    links: ExtractedLink[];
    defaultCategory: Category | null;
}

export function classifyRules(
    input: ClassificationInput
): ClassificationResult {

    const {
        caption,
        extracted,
        links,
        defaultCategory
    } = input;

    // Reúne o conteúdo textual da publicação
    const text = [
        extracted.content,

        ...extracted.embeds.flatMap(embed => [
            embed.title ?? "",
            embed.description ?? "",

            ...(embed.fields ?? []).flatMap(field => [
                field.name,
                field.value
            ])
        ])

    ].join("\n");

    // REGRA 1: Classificação manual

    if (/^#leaks?(?:\s|$)/i.test(caption.trim())) {
        return {
            category: "leak",
            status: "classified",
            reason: "manual_hashtag"
        };
    }

    if (/^#(?:midia|mídia|media)(?:\s|$)/i.test(caption.trim())) {
        return {
            category: "media",
            status: "classified",
            reason: "manual_hashtag"
        };
    }

    if (/^#official(?:\s|$)/i.test(caption.trim())) {
        return {
            category: "official",
            status: "classified",
            reason: "manual_hashtag"
        };
    }

    // REGRA 2: Identifica indicadores textuais

    const hasBeta =
        /\[\s*beta\s*\]/i.test(text);

    const hasOfficial =
        /anúncio oficial|official announcement|official trailer|transmissão oficial|special program|programa especial|zenless zone zero\s*[×x]\s*discord/i
            .test(text);

    // REGRA 3: Indicadores conflitantes

    if (hasBeta && hasOfficial) {
        return {
            category: "unknown",
            status: "pending",
            reason: "conflicting_indicators"
        };
    }

    // REGRA 4: Conteúdo beta

    if (hasBeta) {
        return {
            category: "leak",
            status: "classified",
            reason: "beta_indicator"
        };
    }

    // REGRA 5: Possível conteúdo oficial

    if (hasOfficial) {
        return {
            category: "official",
            status: "pending",
            reason: "official_indicator"
        };
    }

    // REGRA 6: Categoria padrão do canal

    if (defaultCategory) {
        return {
            category: defaultCategory,
            status: "classified",
            reason: "channel_default"
        };
    }

    // REGRA 7: Conteúdo sem classificação suficiente

    if (
        extracted.isForwarded ||
        extracted.attachments.length > 0 ||
        extracted.embeds.length > 0 ||
        links.length > 0
    ) {
        return {
            category: "unknown",
            status: "pending",
            reason: "insufficient_context"
        };
    }

    // REGRA 8: Conversa comum

    return {
        category: null,
        status: "ignored",
        reason: "regular_message"
    };
}

