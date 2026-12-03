import "server-only";

import { createServerClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/types/post";

// informa que haverá um array de publicações
export async function getTestPosts(): Promise<Post[]> {

    // Consulta temporária (development Exclusive)
    if (process.env.NODE_ENV !== "development") {
        return [];
    }

    const supabase = createServerClient();

    const { data, error } = await supabase //aguarda a resposta do supa
        .from("posts")
        .select(`
            message_id,
            game,
            category,
            content,
            game_version,
            created_at,
            is_forwarded,
            is_test
        `)
        .eq("is_test", true)
        .is("deleted_at", null)
        .or(
            `expires_at.is.null,expires_at.gt.${new Date().toISOString()}`
        )
        .order("created_at", {
            ascending: false
        })
        .limit(20);

    if (error) {
        console.error("[POST REPOSITORY]", error.message);

        throw new Error(
            "Não foi possível consultar as publicações."
        );
    }

    return data as Post[];
}