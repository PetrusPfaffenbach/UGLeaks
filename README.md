# UGLeaks — Classification Service

Documentação técnica do serviço `src/services/classService.ts`.

> Estado atual: classificação por regras em fase de validação (Shadow Mode). O resultado novo é exibido no terminal; a lógica anterior ainda decide o que é salvo no PostgreSQL.

## 1. Objetivo

O `classService.ts` interpreta os dados extraídos de uma mensagem do Discord e sugere uma categoria. Ele separa a classificação da publicação de seu formato: uma imagem, um vídeo ou uma mensagem encaminhada podem ser um leak, um anúncio oficial ou outro conteúdo.

A implementação utiliza **Rule-Based Classification**: expressões regulares e condições executadas em ordem de prioridade. Não utiliza inteligência artificial, APIs externas ou consultas ao banco.

## 2. Fluxo de processamento

```mermaid
flowchart TD
    A[Discord: MessageCreate] --> B[postService.ts]
    B --> C[messageServices.ts: extractMessage]
    C --> D[linkService.ts: extractLinks]
    D --> E[classService.ts: classifyMessage]
    E --> F[DEBUG CLASSIFICATION]
    B --> G[Classificação antiga]
    G --> H[Storage e PostgreSQL]
```

| Arquivo | Responsabilidade |
| --- | --- |
| `index.ts` | Recebe os eventos do Discord. |
| `channels.ts` | Define os jogos, canais monitorados e categorias padrão. |
| `messageServices.ts` | Normaliza texto, anexos, embeds e mensagens encaminhadas. |
| `linkService.ts` | Identifica links, plataformas e formatos. |
| `classService.ts` | Analisa os dados e retorna uma decisão de classificação. |
| `postService.ts` | Coordena os serviços e a persistência. |
| `storageServices.ts` | Armazena os anexos de imagem suportados. |

## 3. Entrada do classificador

```ts
interface ClassificationInput {
    caption: string;
    extracted: ExtractedMessage;
    links: ExtractedLink[];
    defaultCategory: Category | null;
}
```

- `caption`: texto da mensagem recebida, usado para detectar hashtags manuais no início da mensagem.
- `extracted`: resultado de `extractMessage()`, incluindo conteúdo, anexos, embeds e informações de encaminhamento.
- `links`: resultado de `extractLinks()`. Nesta versão, a presença de links é um sinal de conteúdo que pode precisar de revisão; a plataforma ainda não determina a categoria.
- `defaultCategory`: categoria padrão configurada para o canal, ou `null` quando não existe.

O tipo `ExtractedMessage` é inferido com `ReturnType<typeof extractMessage>`, evitando duplicar a estrutura definida no serviço de extração.

## 4. Saída do classificador

```ts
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
```

### Categorias

| Categoria | Significado |
| --- | --- |
| `leak` | Informação identificada como vazamento pelas regras. |
| `official` | Conteúdo marcado ou sugerido como oficial. |
| `media` | Mídia classificada manualmente ou pela configuração do canal. |
| `unknown` | Conteúdo sem evidência suficiente para uma categoria. |
| `null` | Mensagem que não recebeu uma categoria. |

### Status

| Status | Significado |
| --- | --- |
| `classified` | O algoritmo tomou uma decisão. Não é uma garantia de autenticidade. |
| `pending` | A categoria precisa de avaliação adicional. |
| `ignored` | A mensagem foi considerada uma conversa comum pelo classificador. |

`reason` registra o motivo da decisão, tornando o comportamento mais fácil de depurar.

## 5. Regras e ordem de prioridade

A função reúne o conteúdo extraído e os títulos, descrições, nomes e valores dos campos dos embeds. Em seguida, percorre as regras abaixo. O primeiro `return` encerra a classificação.

| Prioridade | Condição | Categoria | Status | Reason |
| --- | --- | --- | --- | --- |
| 1 | Legenda inicia com `#leak` ou `#leaks` | `leak` | `classified` | `manual_hashtag` |
| 1 | Legenda inicia com `#media`, `#midia` ou `#mídia` | `media` | `classified` | `manual_hashtag` |
| 1 | Legenda inicia com `#official` | `official` | `classified` | `manual_hashtag` |
| 2 | Indicadores de beta e oficial simultâneos | `unknown` | `pending` | `conflicting_indicators` |
| 3 | Indicador `[Beta]` no conteúdo | `leak` | `classified` | `beta_indicator` |
| 4 | Indicador textual de anúncio oficial | `official` | `pending` | `official_indicator` |
| 5 | Canal possui categoria padrão | Categoria do canal | `classified` | `channel_default` |
| 6 | Encaminhamento, anexo, embed ou link sem classificação anterior | `unknown` | `pending` | `insufficient_context` |
| 7 | Nenhuma condição anterior atendida | `null` | `ignored` | `regular_message` |

Exemplos de indicadores oficiais: `official trailer`, `anúncio oficial`, `special program` e `Zenless Zone Zero × Discord`. Esses indicadores não verificam a origem da publicação; por isso o status automático é `pending`.

A prioridade evita que uma mensagem com hashtag manual seja sobrescrita pelas heurísticas. O encaminhamento por si só não comprova que uma mensagem é um leak.

## 6. Integração com postService.ts

```ts
import { classifyMessage } from "./classService.js";

// Dentro de saveMessage(), após identificar o canal:
const extracted = extractMessage(message);
const links = extractLinks(extracted);

const classification = classifyMessage({
    caption: message.content,
    extracted,
    links,
    defaultCategory: channel.defaultCategory
});

console.log("[DEBUG CLASSIFICATION]", classification);
```

O exemplo usa os nomes dos arquivos e imports propostos. As extensões `.js` nos imports acompanham a configuração ESM do projeto. A capitalização do nome precisa corresponder ao arquivo real, especialmente no Linux.

### Shadow Mode

Nesta etapa, a classificação nova funciona em paralelo à antiga. Ela não substitui a variável `category` utilizada pelo `upsert` no Supabase. Portanto, uma mensagem pode aparecer como `official / pending` no terminal e continuar sendo gravada como `leak` pela regra antiga de encaminhamento.

A tabela `public.posts` ainda aceita somente `leak` e `media`. Os campos `status`, `reason` e os links processados ainda não são persistidos por essa implementação.

## 7. Exemplos e testes manuais

Compile e inicie o bot no ambiente de desenvolvimento:

```bash
npm run build
npm run dev
```

Use o canal de testes já configurado (`BOT_MODE=development`, `TEST_GAME=zzz`, `CHANNEL_TEST` apontando para o canal de teste). Confira a saída `[DEBUG CLASSIFICATION]`.

| Entrada de teste (canal sem categoria padrão, salvo indicação) | Categoria esperada | Status esperado |
| --- | --- | --- |
| `## 3.5 [Beta]: Kit da Cecilia` | `leak` | `classified` |
| `## 3.5 [Beta]: Motor da Cecilia` | `leak` | `classified` |
| Embed `Zenless Zone Zero × Discord` | `official` | `pending` |
| Imagem sem legenda | `unknown` | `pending` |
| Link de gameplay sem contexto | `unknown` | `pending` |
| `#media Fanart` | `media` | `classified` |
| `#leak Kit de personagem` | `leak` | `classified` |
| `#official Trailer` | `official` | `classified` |
| `Official trailer [Beta]` | `unknown` | `pending` |
| `Bom dia pessoal` | `null` | `ignored` |
| `Bom dia pessoal` em canal com padrão `leak` | `leak` | `classified` |

Exemplo de retorno:

```json
{
    "category": "leak",
    "status": "classified",
    "reason": "beta_indicator"
}
```

Os resultados da tabela são expectativas derivadas da implementação, não registros de testes automatizados.

## 8. Limitações e evolução

- Palavras-chave podem aparecer em conversas comuns, notícias ou citações e provocar falsos positivos.
- O classificador não verifica a autenticidade das fontes nem interpreta o conteúdo visual dos anexos.
- Uma hashtag manual tem prioridade, mesmo que existam indicadores contraditórios ou que não haja conteúdo além da hashtag.
- A categoria padrão de um canal pode classificar conversas comuns; essa política deve ser revisada antes da integração definitiva.
- Embeds que chegam depois de `MessageCreate` dependem de tratamento futuro de `MessageUpdate`.
- `pending` ainda é somente um resultado em memória, não uma fila de revisão persistida.

### Próximos passos

1. Criar testes unitários para as regras, prioridades e casos de conflito.
2. Refinar indicadores e critérios de confiança, usando exemplos reais dos canais monitorados.
3. Planejar a migração do PostgreSQL para armazenar links e resultados do classificador.
4. Integrar a nova decisão ao fluxo de persistência e definir o tratamento de mensagens pendentes.
5. Avaliar IA via API ou modelo local como recurso complementar para casos ambíguos, após verificar custo, qualidade e privacidade.

---

**Princípio de arquitetura:** o classificador recebe dados e retorna uma decisão; ele não precisa conhecer o Discord Client, o Supabase ou a implementação de armazenamento.
