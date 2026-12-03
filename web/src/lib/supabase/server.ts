import {createClient} from "@supabase/supabase-js"

export function createServerClient() {

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

    if(!url || !key) {
        throw new Error(
            "Credenciais do supa ausente."
        );
    }

    return createClient(url, key, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });
}