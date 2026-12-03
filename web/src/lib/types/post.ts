export type Game =
    | "zzz"
    | "wuwa"
    | "hsr";

export type Category =
    | "leak"
    | "media";

export interface Post {

    message_id: string;

    game: Game;
    category: Category;

    content: string;

    game_version: string | null;

    created_at: string;

    is_forwarded: boolean;
    is_test: boolean;
}