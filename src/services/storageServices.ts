
import { supabase } from "../database/supabase.js";
import type { Attachment } from "discord.js";
import type { Game } from "../config/channels.js";

const BUCKET = "leaks-media";
const MAX_SIZE = 5 * 1024 * 1024; //constante para definir as regras do serviço

const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif"
];
/*
Função retorna:
String
*/
export async function uploadAttachment(
    attachment: Attachment,
    game: Game,
    messageId: string
): Promise<string | null> {

    const contentType = attachment.contentType ?? "";

    // Validação do tipo de arquivo
    if (!allowedTypes.includes(contentType)) {
        console.log("[STORAGE] Tipo não suportado.");
        return null;
    }

    // Validação do tamanho
    if (attachment.size > MAX_SIZE) {
        console.log("[STORAGE] Arquivo muito grande.");
        return null;
    }

    // Download do arquivo
    const response = await fetch(attachment.url, {
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
        throw new Error("Falha no download do arquivo.");
    }

    // Conversão para dados binários
    const buffer = await response.arrayBuffer();

    if (buffer.byteLength > MAX_SIZE) {
        return null;
    }

    // Caminho no Storage
    const path = `${game}/${messageId}/${attachment.id}`;

    // Upload para o Supabase
    const { data, error } = await supabase.storage
        .from(BUCKET)
        .upload(path, buffer, {
            contentType,
            upsert: true
        });

    if (error) {
        throw new Error(error.message);
    }

    console.log(`[STORAGE] Arquivo salvo: ${data.path}`);

    return data.path;
}
