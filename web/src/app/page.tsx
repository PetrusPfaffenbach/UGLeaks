import { getTestPosts } from "@/lib/repositories/postRepository";

export default async function Home() {

    const posts = await getTestPosts();

    return (

        <main className="min-h-screen bg-zinc-950 p-8 text-white">

            <h1 className="text-3xl font-bold">
                UGLeaks
            </h1>

            <p className="mt-2 text-zinc-400">
                PostgreSQL Integration Test
            </p>

            <p className="mt-4 text-green-400">
                Publicações encontradas: {posts.length}
            </p>

            <section className="mt-8 space-y-4">

                {posts.map(post => (

                    <article
                        key={post.message_id}
                        className="rounded-lg border border-zinc-800
                                   bg-zinc-900 p-5"
                    >

                        <div className="flex items-center gap-3">

                            <span className="font-bold uppercase">
                                {post.game}
                            </span>

                            <span className="text-amber-400">
                                {post.category}
                            </span>

                            {post.is_forwarded && (
                                <span className="text-blue-400">
                                    Forwarded
                                </span>
                            )}

                        </div>

                        <p className="mt-4 whitespace-pre-wrap
                                      wrap-break-word text-zinc-300">
                            {post.content.slice(0, 300)
                                || "Publicação com mídia ou embed."}
                        </p>

                        <p className="mt-4 text-xs text-zinc-500">
                            {new Date(post.created_at).toLocaleString(
                                "pt-BR",
                                { timeZone: "America/Sao_Paulo" }
                            )}
                        </p>

                    </article>

                ))}

            </section>

        </main>
    );
}