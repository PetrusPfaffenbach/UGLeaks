import test from "node:test";
import assert from "node:assert/strict";
import {classifyRules} from "../src/services/ClassService"

type ClassificationInput = Parameters<typeof classifyRules>[0];

function createInput(
    content: string =""
): ClassificationInput {

    return {
        caption: content,

        extracted: {
            content,
            attachments: [],
            embeds: [],
            isForwarded: false,
            originalMessageId: null
        },
        links: [],
        defaultCategory: null
    };
}

test ("Deve classificar conteúdo Beta com leak", () => {

    //Criamos os dados necessários para o teste
    const input = createInput(
        "## 3.5 [Beta]: Kit da Cecilia"
    );

    // Chamamos a função que queremos testar
    const result = classifyRules(input);

    // Comparar o resultado recebido com o esperado, comparar de forma recursiva objetos e Arrays
    assert.deepEqual(result, {
    category: "leak",
    status: "classified",
    reason: "beta_indicator"
    });
});

test("Deve priorizar a hashtag manual", () => {

    const input = createInput(
        "#media Imagem da versão [Beta]"
    );

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: "media",
        status: "classified",
        reason: "manual_hashtag"
    });
});

test("Deve identificar anúncio oficial em um embed", () => {

    const input = createInput();

    input.extracted.isForwarded = true;

    input.extracted.embeds = [
        {
            title: "Zenless Zone Zero × Discord",
            description: "Inter-Knot Annual Decoration Showcase"
        }
    ];

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: "official",
        status: "pending",
        reason: "official_indicator"
    });
});

test("Deve identificar indicadores conflitantes", () => {

    const input = createInput(
        "Official trailer [Beta]"
    );

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: "unknown",
        status: "pending",
        reason: "conflicting_indicators"
    });
});

test("Não deve considerar todo forwarded um leak", () => {

    const input = createInput();

    input.extracted.isForwarded = true;
    input.extracted.content = "Confira esta publicação";

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: "unknown",
        status: "pending",
        reason: "insufficient_context"
    });
});

test("Deve deixar links sem contexto pendentes", () => {

    const input = createInput();

    input.links = [
        {
            url: "https://www.youtube.com/watch?v=example",
            platform: "youtube",
            format: "video"
        }
    ];

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: "unknown",
        status: "pending",
        reason: "insufficient_context"
    });
});

test("Deve respeitar a categoria padrão do canal", () => {

    const input = createInput(
        "Nova publicação de personagem"
    );

    input.defaultCategory = "leak";

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: "leak",
        status: "classified",
        reason: "channel_default"
    });
});

test("Deve ignorar conversas comuns", () => {

    const input = createInput(
        "Bom dia pessoal"
    );

    const result = classifyRules(input);

    assert.deepEqual(result, {
        category: null,
        status: "ignored",
        reason: "regular_message"
    });
});