# Contato Seguro API

API RESTful para triagem automatizada de tickets de suporte com classificação inteligente via IA (Groq) e fallback determinístico por palavras-chave.

**Deploy:** https://contato-seguro.onrender.com

> A instância gratuita do Render pode levar até 30s para responder após inatividade.

---

## Stack

| Tecnologia                        | Uso                                   |
| --------------------------------- | ------------------------------------- |
| Node.js 22 + TypeScript strict    | Runtime e linguagem                   |
| Express 5                         | Framework HTTP                        |
| Prisma ORM + PostgreSQL 16        | Banco de dados                        |
| Docker Compose                    | Orquestração                          |
| Jest + Supertest                  | Testes unitários e de integração      |
| Zod                               | Validação de requests e output do LLM |
| Groq API (`llama-3.1-8b-instant`) | Inferência LLM em nuvem               |
| Swagger UI                        | Documentação interativa               |

---

## Rodando o projeto

### Pré-requisitos

- Node.js 22+
- Docker + Docker Compose
- API key Groq gratuita — [console.groq.com](https://console.groq.com)

### Com Docker (recomendado)

```bash
git clone <repo-url>
cd contato_seguro
npm install
cp .env.example .env
# Edite o .env e preencha GROQ_API_KEY
docker compose up --build
```

A API estará disponível em `http://localhost:3000`. Migrations são aplicadas automaticamente na inicialização.

### Sem Docker (apenas banco via Docker)

```bash
cp .env.example .env
npm install
docker compose up db -d
npx prisma migrate dev
npm run dev
```

---

## Rodando os testes

Os testes não dependem de banco de dados nem de API key — tudo é mockado.

```bash
npm test                 # todos os testes
npm run test:coverage    # com relatório de cobertura
```

| Suite                               | Tipo       | O que cobre                                             |
| ----------------------------------- | ---------- | ------------------------------------------------------- |
| `user.service.test.ts`              | Unitário   | CRUD de usuários, duplicidade de email                  |
| `ticket.service.test.ts`            | Unitário   | CRUD de tickets, integração com AIClassificationService |
| `ai-classification.service.test.ts` | Unitário   | Retries, fallback, validação semântica pós-LLM          |
| `critical-rules.service.test.ts`    | Unitário   | Assédio, abuso, discriminação → OUVIDORIA HIGH          |
| `classification.service.test.ts`    | Unitário   | Fallback por keywords — todos os canais                 |
| `classification.schema.test.ts`     | Unitário   | Validação Zod do output do LLM                          |
| `groq.provider.test.ts`             | Unitário   | Request HTTP, parsing, timeout, erros                   |
| `users.test.ts`                     | Integração | Endpoints `/users` via Supertest                        |
| `tickets.test.ts`                   | Integração | Endpoints `/tickets` via Supertest                      |

---

## Postman Collection

Importe o arquivo `contato-seguro.postman_collection.json` no Postman. A variável `baseUrl` aponta para o deploy em produção. Para usar localmente, altere para `http://localhost:3000`.

---

## Endpoints

**Documentação interativa:** `http://localhost:3000/api-docs`

### Health

```
GET /health
```

### Usuários

| Método   | Rota         | Descrição                 |
| -------- | ------------ | ------------------------- |
| `POST`   | `/users`     | Criar usuário             |
| `GET`    | `/users`     | Listar usuários           |
| `GET`    | `/users/:id` | Buscar por ID             |
| `PUT`    | `/users/:id` | Atualizar nome e/ou email |
| `DELETE` | `/users/:id` | Remover usuário           |

### Tickets

| Método | Rota                  | Descrição                               |
| ------ | --------------------- | --------------------------------------- |
| `POST` | `/tickets`            | Criar ticket (classificação automática) |
| `GET`  | `/tickets`            | Listar tickets                          |
| `GET`  | `/tickets/:id`        | Buscar por ID                           |
| `PUT`  | `/tickets/:id/status` | Atualizar status                        |

---

## Exemplos de request

### Criar usuário

```http
POST /users
Content-Type: application/json

{
  "name": "Ana Lima",
  "email": "ana.lima@empresa.com"
}
```

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "name": "Ana Lima",
  "email": "ana.lima@empresa.com",
  "createdAt": "2026-05-31T10:00:00.000Z",
  "updatedAt": "2026-05-31T10:00:00.000Z"
}
```

### Criar ticket — problema técnico

```http
POST /tickets
Content-Type: application/json

{
  "description": "Não consigo acessar minha conta no sistema desde ontem",
  "userId": "550e8400-e29b-41d4-a716-446655440001"
}
```

```json
{
  "id": "7b3f1234-e29b-41d4-a716-446655440abc",
  "description": "Não consigo acessar minha conta no sistema desde ontem",
  "channel": "SUPORTE_TECNICO",
  "priority": "MEDIUM",
  "status": "OPEN",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "createdAt": "2026-05-31T10:05:00.000Z",
  "updatedAt": "2026-05-31T10:05:00.000Z"
}
```

### Criar ticket — denúncia de assédio

```http
POST /tickets
Content-Type: application/json

{
  "description": "Quero reportar assédio moral praticado pelo meu supervisor",
  "userId": "550e8400-e29b-41d4-a716-446655440001"
}
```

```json
{
  "id": "9c1a5678-e29b-41d4-a716-446655440def",
  "description": "Quero reportar assédio moral praticado pelo meu supervisor",
  "channel": "OUVIDORIA",
  "priority": "HIGH",
  "status": "OPEN",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "createdAt": "2026-05-31T10:10:00.000Z",
  "updatedAt": "2026-05-31T10:10:00.000Z"
}
```

### Criar ticket — cobrança indevida

```http
POST /tickets
Content-Type: application/json

{
  "description": "Fui cobrado duas vezes no cartão pelo mesmo plano em maio",
  "userId": "550e8400-e29b-41d4-a716-446655440001"
}
```

```json
{
  "id": "3d9e2345-e29b-41d4-a716-446655440ghi",
  "description": "Fui cobrado duas vezes no cartão pelo mesmo plano em maio",
  "channel": "FINANCEIRO",
  "priority": "MEDIUM",
  "status": "OPEN",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "createdAt": "2026-05-31T10:15:00.000Z",
  "updatedAt": "2026-05-31T10:15:00.000Z"
}
```

### Atualizar status do ticket

```http
PUT /tickets/7b3f1234-e29b-41d4-a716-446655440abc/status
Content-Type: application/json

{
  "status": "IN_PROGRESS"
}
```

```json
{
  "id": "7b3f1234-e29b-41d4-a716-446655440abc",
  "description": "Não consigo acessar minha conta no sistema desde ontem",
  "channel": "SUPORTE_TECNICO",
  "priority": "MEDIUM",
  "status": "IN_PROGRESS",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "createdAt": "2026-05-31T10:05:00.000Z",
  "updatedAt": "2026-05-31T10:20:00.000Z"
}
```

### Erro de validação

```http
POST /users
Content-Type: application/json

{ "name": "Ab", "email": "nao-e-email" }
```

```json
{
  "message": "Erro de validação",
  "statusCode": 400,
  "errors": [
    { "field": "name", "message": "Nome deve ter pelo menos 3 caracteres" },
    { "field": "email", "message": "Email inválido" }
  ]
}
```

---

## Classificação automática de tickets

Quando um ticket é criado, o sistema classifica o canal e define a prioridade automaticamente. O fluxo tem três camadas:

```
Texto do ticket
      ↓
1. Regras críticas determinísticas (pré-LLM)
   → assédio, abuso, racismo, discriminação → OUVIDORIA + HIGH imediato
      ↓ (sem match crítico)
2. Groq API (llama-3.1-8b-instant)
   → retry com backoff exponencial em caso de falha
      ↓ (Groq esgotado ou indisponível)
3. Fallback por palavras-chave
   → classificação determinística, sempre disponível
```

| Canal             | Palavras-chave / Contexto                | Prioridade |
| ----------------- | ---------------------------------------- | ---------- |
| `OUVIDORIA`       | fraude, assédio, corrupção, denúncia     | `HIGH`     |
| `SUPORTE_TECNICO` | erro, bug, login, acesso, falha          | `MEDIUM`   |
| `FINANCEIRO`      | pagamento, reembolso, cobrança, PIX      | `MEDIUM`   |
| `SAC`             | dúvida, ajuda, atendimento, cancelamento | `LOW`      |
| `FORA_DO_ESCOPO`  | mensagem vaga ou sem contexto            | `LOW`      |

Status válidos para um ticket: `OPEN` → `IN_PROGRESS` → `RESOLVED` → `CLOSED`

---

## Variáveis de ambiente

| Variável           | Obrigatória | Padrão                 | Descrição                     |
| ------------------ | ----------- | ---------------------- | ----------------------------- |
| `DATABASE_URL`     | Sim         | —                      | URL de conexão PostgreSQL     |
| `GROQ_API_KEY`     | Sim\*       | —                      | Chave da API Groq             |
| `PORT`             | Não         | `3000`                 | Porta do servidor             |
| `NODE_ENV`         | Não         | `development`          | Ambiente de execução          |
| `GROQ_MODEL`       | Não         | `llama-3.1-8b-instant` | Modelo Groq                   |
| `GROQ_TIMEOUT`     | Não         | `5000`                 | Timeout da API Groq (ms)      |
| `GROQ_MAX_RETRIES` | Não         | `2`                    | Retentativas em caso de falha |

> \*Se `GROQ_API_KEY` não estiver configurada, a API inicia com aviso e usa o fallback por palavras-chave em todas as classificações.

---

## Scripts

```bash
npm run dev          # desenvolvimento com hot-reload
npm run build        # compilar TypeScript
npm start            # iniciar build compilado
npm test             # todos os testes
npm run test:coverage  # cobertura
npm run lint         # verificar erros de lint
npm run format       # formatar com Prettier
```

---

## Arquitetura

```
src/
├── controllers/     # Handlers HTTP — recebem request, devolvem response
├── services/        # Regras de negócio e orquestração
├── repositories/    # Acesso ao banco via Prisma
├── providers/llm/   # Interface LLMProvider, GroqProvider, prompts, schemas
├── middlewares/     # Validação Zod e tratamento de erros
├── validations/     # Schemas Zod de entrada
├── routes/          # Definição de rotas Express
├── config/          # Env vars, Prisma client, Swagger, IA config
├── errors/          # AppError com statusCode e errors[]
└── types/           # Interfaces e DTOs
prisma/
├── schema.prisma
└── migrations/
tests/
├── unit/
├── integration/
├── fixtures/
└── mocks/
```

A camada de IA é completamente isolada atrás da interface `LLMProvider`. `AIClassificationService` só depende da interface — trocar o provider de IA exige apenas uma nova implementação sem alterar nenhum serviço existente.
