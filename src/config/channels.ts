export type Game = "wuwa" | "zzz" | "hsr";
export type Category = "leak" | "media";

interface ChannelConfig {
    game: Game
    defaultCategory: Category | null;
}

function required(name: string): string {
    const value = process.env[name];

    if (!value) {
        throw new Error (`Variável ${name} ausente`);
    }

    return value;
}

export const monitoredChannels: Record<string, ChannelConfig> = {
    [required("CHANNEL_WUWA")]: {
        game: "wuwa",
        defaultCategory: null
    },

    [required("CHANNEL_ZZZ")]: {
        game: "zzz",
        defaultCategory: null
    },

    [required("CHANNEL_HSR")]: {
        game: "hsr",
        defaultCategory: "leak"
    }
}