import swaggerUi from 'swagger-ui-express';

export const swaggerUiOptions: swaggerUi.SwaggerUiOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
};

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Contato Seguro API',
    version: '1.0.0',
    description:
      'API RESTful para gerenciamento e triagem automatizada de tickets com classificação inteligente via IA e fallback determinístico.',
    contact: {
      name: 'Contato Seguro',
    },
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local',
    },
  ],
  tags: [
    { name: 'Health', description: 'Status da API' },
    { name: 'Users', description: 'Gerenciamento de usuários' },
    { name: 'Tickets', description: 'Gerenciamento de tickets' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Verifica status da API',
        responses: {
          '200': {
            description: 'API operacional',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthResponse' },
                example: { status: 'ok' },
              },
            },
          },
        },
      },
    },
    '/users': {
      post: {
        tags: ['Users'],
        summary: 'Criar usuário',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateUserDTO' },
              example: { name: 'João Silva', email: 'joao@empresa.com' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Usuário criado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '409': { $ref: '#/components/responses/ConflictError' },
        },
      },
      get: {
        tags: ['Users'],
        summary: 'Listar usuários',
        responses: {
          '200': {
            description: 'Lista de usuários',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/User' },
                },
              },
            },
          },
        },
      },
    },
    '/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Buscar usuário por ID',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          '200': {
            description: 'Usuário encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFoundError' },
        },
      },
      put: {
        tags: ['Users'],
        summary: 'Atualizar usuário',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateUserDTO' },
              example: {
                name: 'João Silva Atualizado',
                email: 'novo@empresa.com',
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Usuário atualizado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFoundError' },
          '409': { $ref: '#/components/responses/ConflictError' },
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Remover usuário',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          '204': { description: 'Usuário removido' },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFoundError' },
        },
      },
    },
    '/tickets': {
      post: {
        tags: ['Tickets'],
        summary: 'Criar ticket',
        description:
          'Cria um ticket e aciona automaticamente a classificação via IA (Groq). Canal e prioridade são definidos pelo `AIClassificationService`. Se o LLM falhar, o fallback determinístico por palavras-chave é acionado — a resposta HTTP é idêntica em ambos os casos.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateTicketDTO' },
              examples: {
                tecnico: {
                  summary: 'Problema técnico',
                  value: {
                    description: 'Não consigo acessar minha conta',
                    userId: '550e8400-e29b-41d4-a716-446655440000',
                  },
                },
                fraude: {
                  summary: 'Denúncia de fraude',
                  value: {
                    description:
                      'Quero denunciar uma fraude no departamento financeiro',
                    userId: '550e8400-e29b-41d4-a716-446655440000',
                  },
                },
                financeiro: {
                  summary: 'Problema financeiro',
                  value: {
                    description: 'Meu pagamento foi cobrado duas vezes',
                    userId: '550e8400-e29b-41d4-a716-446655440000',
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Ticket criado com classificação automática',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Ticket' },
                example: {
                  id: '7b3f1234-e29b-41d4-a716-446655440abc',
                  description: 'Não consigo acessar minha conta',
                  channel: 'SUPORTE_TECNICO',
                  priority: 'MEDIUM',
                  status: 'OPEN',
                  userId: '550e8400-e29b-41d4-a716-446655440000',
                  createdAt: '2026-05-30T12:00:00.000Z',
                  updatedAt: '2026-05-30T12:00:00.000Z',
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFoundError' },
        },
      },
      get: {
        tags: ['Tickets'],
        summary: 'Listar tickets',
        responses: {
          '200': {
            description:
              'Lista de tickets ordenada por data de criação (mais recentes primeiro)',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Ticket' },
                },
              },
            },
          },
        },
      },
    },
    '/tickets/{id}': {
      get: {
        tags: ['Tickets'],
        summary: 'Buscar ticket por ID',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          '200': {
            description: 'Ticket encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Ticket' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFoundError' },
        },
      },
    },
    '/tickets/{id}/status': {
      put: {
        tags: ['Tickets'],
        summary: 'Atualizar status do ticket',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateTicketStatusDTO' },
              example: { status: 'IN_PROGRESS' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Status atualizado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Ticket' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFoundError' },
        },
      },
    },
  },
  components: {
    parameters: {
      UuidId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
        example: '550e8400-e29b-41d4-a716-446655440000',
      },
    },
    schemas: {
      HealthResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'João Silva' },
          email: {
            type: 'string',
            format: 'email',
            example: 'joao@empresa.com',
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateUserDTO: {
        type: 'object',
        required: ['name', 'email'],
        properties: {
          name: { type: 'string', minLength: 3, example: 'João Silva' },
          email: {
            type: 'string',
            format: 'email',
            example: 'joao@empresa.com',
          },
        },
      },
      Ticket: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          description: {
            type: 'string',
            example: 'Não consigo acessar minha conta',
          },
          channel: {
            type: 'string',
            enum: [
              'OUVIDORIA',
              'SUPORTE_TECNICO',
              'FINANCEIRO',
              'SAC',
              'FORA_DO_ESCOPO',
            ],
          },
          priority: { type: 'string', enum: ['HIGH', 'MEDIUM', 'LOW'] },
          status: {
            type: 'string',
            enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
          },
          userId: { type: 'string', format: 'uuid' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateTicketDTO: {
        type: 'object',
        required: ['description', 'userId'],
        properties: {
          description: {
            type: 'string',
            minLength: 10,
            example: 'Não consigo acessar minha conta no sistema',
          },
          userId: { type: 'string', format: 'uuid' },
        },
      },
      UpdateTicketStatusDTO: {
        type: 'object',
        required: ['status'],
        properties: {
          status: {
            type: 'string',
            enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
          },
        },
      },
      FieldError: {
        type: 'object',
        properties: {
          field: { type: 'string', example: 'description' },
          message: {
            type: 'string',
            example: 'Descrição deve possuir pelo menos 10 caracteres',
          },
        },
        required: ['field', 'message'],
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          statusCode: { type: 'number' },
        },
        required: ['message', 'statusCode'],
      },
      ValidationErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Validation failed' },
          statusCode: { type: 'number', example: 400 },
          errors: {
            type: 'array',
            items: { $ref: '#/components/schemas/FieldError' },
          },
        },
        required: ['message', 'statusCode', 'errors'],
      },
    },
    responses: {
      ValidationError: {
        description:
          'Dados de entrada inválidos — campo, regra e motivo detalhados',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ValidationErrorResponse' },
            examples: {
              descricaoCurta: {
                summary: 'Descrição muito curta',
                value: {
                  message: 'Validation failed',
                  statusCode: 400,
                  errors: [
                    {
                      field: 'description',
                      message:
                        'Descrição deve possuir pelo menos 10 caracteres',
                    },
                  ],
                },
              },
              uuidInvalido: {
                summary: 'UUID inválido',
                value: {
                  message: 'Validation failed',
                  statusCode: 400,
                  errors: [
                    {
                      field: 'userId',
                      message: 'userId deve ser um UUID válido',
                    },
                  ],
                },
              },
              emailInvalido: {
                summary: 'Email inválido',
                value: {
                  message: 'Validation failed',
                  statusCode: 400,
                  errors: [
                    {
                      field: 'email',
                      message: 'Email inválido',
                    },
                  ],
                },
              },
              statusInvalido: {
                summary: 'Status inválido',
                value: {
                  message: 'Validation failed',
                  statusCode: 400,
                  errors: [
                    {
                      field: 'status',
                      message:
                        'Status inválido. Valores aceitos: OPEN, IN_PROGRESS, RESOLVED, CLOSED',
                    },
                  ],
                },
              },
            },
          },
        },
      },
      NotFoundError: {
        description: 'Recurso não encontrado',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: { message: 'Ticket not found', statusCode: 404 },
          },
        },
      },
      ConflictError: {
        description: 'Conflito — email já cadastrado',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: { message: 'Email already exists', statusCode: 400 },
          },
        },
      },
    },
  },
};
