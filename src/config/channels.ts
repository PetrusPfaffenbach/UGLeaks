
import "dotenv/config";

export type Game = "wuwa" | "zzz" | "hsr";
export type Category = "leak" | "media";

interface ChannelConfig {
    game: Game;
    defaultCategory: Category | null;
}

function required(name: string): string {
    const value = process.env[name]?.trim();

    if (!value) {
        throw new Error(`Variável ${name} ausente!`);
    }

    return value;
}

// Define o modo de execução
const mode = required("BOT_MODE");

if (mode !== "development" && mode !== "production") {
    throw new Error("BOT_MODE inválido!");
}

export const isDevelopment = mode === "development";

// Define qual jogo será simulado
function getTestGame(): Game {
    const game = required("TEST_GAME");

    if (game === "zzz" || game === "wuwa" || game === "hsr") {
        return game;
    }

    throw new Error("TEST_GAME inválido!");
}

// Seleciona os canais de acordo com o ambiente
export const monitoredChannels: Record<
    string,
    ChannelConfig | undefined
> = isDevelopment

    ? {
        [required("CHANNEL_TEST")]: {
            game: getTestGame(),
            defaultCategory: null
        }
    }

    : {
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
    };

console.log(`[AMBIENTE] ${mode.toUpperCase()}`);
