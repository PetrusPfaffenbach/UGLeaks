import "dotenv/config"
import { createClient } from "@supabase/supabase-js"

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if(!url || !key) {
    throw new Error("Credenciais inválidas");
}

export const supabase = createClient(url,key, {
    auth: {
        persistSession: false,
        autoRefreshToken: false
    }
});

const { data, error } = await supabase.storage.listBuckets();

if (error) {
    console.error("[BUCKET ERROR]", error.message);
} else {
    console.log("[BUCKETS]", data.map(bucket => bucket.name));
}

// basicamente mostra os buckets disponíveis diretamente no terminal