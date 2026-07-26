import { stdin, stdout } from 'node:process';
import { evaluate } from './gate-engine.js';
import { validateDefinition } from './definition-validator.js';
import { validateRequest } from './request-validator.js';
import { registerDefinition, listDefinitions } from './registry.js';
import { getDefinition } from './definition-resolver.js';
import { blockEvalInDefinition } from './block-eval.js';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number | string | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

function send(msg: JsonRpcResponse): void {
  stdout.write(JSON.stringify(msg) + '\n');
}

function error(id: number | string | null, code: number, message: string): void {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

const TOOLS = [
  {
    name: 'evaluate',
    description: 'Evaluate a gate request against a registered definition',
    inputSchema: {
      type: 'object',
      properties: {
        input: {
          type: 'object',
          description: 'Gate evaluation request object',
          properties: {
            executionId: { type: 'string' },
            gateId: { type: 'string' },
            gateVersion: { type: 'string' },
            subject: {
              type: 'object',
              properties: { id: { type: 'string' } },
              required: ['id'],
            },
            currentState: { type: 'string', enum: ['pending', 'running', 'completed', 'failed', 'skipped'] },
            context: {},
            evidence: {},
          },
          required: ['executionId', 'gateId', 'gateVersion', 'subject', 'currentState'],
        },
      },
      required: ['input'],
    },
  },
  {
    name: 'validate_definition',
    description: 'Validate a gate definition JSON',
    inputSchema: {
      type: 'object',
      properties: {
        definition: {
          type: 'object',
          description: 'Gate definition object',
          properties: {
            id: { type: 'string' },
            version: { type: 'string' },
            appliesTo: {},
            checks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string' },
                  params: { type: 'object' },
                  required: { type: 'boolean' },
                },
                required: ['type'],
              },
            },
          },
          required: ['id', 'version', 'appliesTo'],
        },
      },
      required: ['definition'],
    },
  },
  {
    name: 'validate_request',
    description: 'Validate a gate evaluation request JSON',
    inputSchema: {
      type: 'object',
      properties: {
        request: {
          type: 'object',
          description: 'Gate evaluation request object',
          properties: {
            executionId: { type: 'string' },
            gateId: { type: 'string' },
            gateVersion: { type: 'string' },
            subject: {
              type: 'object',
              properties: { id: { type: 'string' } },
              required: ['id'],
            },
            currentState: { type: 'string', enum: ['pending', 'running', 'completed', 'failed', 'skipped'] },
            context: {},
            evidence: {},
          },
          required: ['executionId', 'gateId', 'gateVersion', 'subject', 'currentState'],
        },
      },
      required: ['request'],
    },
  },
  {
    name: 'register_definition',
    description: 'Register a gate definition in the registry',
    inputSchema: {
      type: 'object',
      properties: {
        definition: {
          type: 'object',
          description: 'Gate definition to register',
          properties: {
            id: { type: 'string' },
            version: { type: 'string' },
          },
          required: ['id', 'version'],
        },
      },
      required: ['definition'],
    },
  },
  {
    name: 'list_definitions',
    description: 'List all registered gate definitions',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_definition',
    description: 'Get a registered gate definition by id and optional version',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        version: { type: 'string' },
      },
      required: ['id'],
    },
  },
  {
    name: 'block_eval',
    description: 'Check a definition for unsafe eval-like expressions',
    inputSchema: {
      type: 'object',
      properties: {
        definition: {
          type: 'object',
          description: 'Definition to scan',
        },
      },
      required: ['definition'],
    },
  },
];

function handleRequest(req: JsonRpcRequest): void {
  const { id, method, params } = req;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'gate-engine-mcp', version: '0.1.0' },
      },
    });
    return;
  }

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    send({ jsonrpc: '2.0', id: null, result: null });
    return;
  }

  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    const name = params?.name as string | undefined;
    const args = params?.arguments as Record<string, unknown> | undefined;

    if (!name) {
      error(id, -32602, 'Missing tool name');
      return;
    }

    try {
      let result: unknown;

      switch (name) {
        case 'evaluate':
          result = evaluate(args?.input);
          break;
        case 'validate_definition':
          result = validateDefinition(args?.definition);
          break;
        case 'validate_request':
          result = validateRequest(args?.request);
          break;
        case 'register_definition':
          registerDefinition(args?.definition as never);
          result = { success: true };
          break;
        case 'list_definitions':
          result = listDefinitions();
          break;
        case 'get_definition':
          result = getDefinition(args?.id as string, args?.version as string | undefined);
          break;
        case 'block_eval':
          blockEvalInDefinition(args?.definition);
          result = { safe: true };
          break;
        default:
          error(id, -32601, `Unknown tool: ${name}`);
          return;
      }

      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: `Error: ${msg}` }], isError: true },
      });
    }
    return;
  }

  error(id, -32601, `Method not found: ${method}`);
}

let buffer = '';
stdin.setEncoding('utf8');
stdin.on('data', (chunk: string) => {
  buffer += chunk;
  const lines = buffer.split('\n');
  buffer = lines.pop() ?? '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      handleRequest(req);
    } catch {
      error(null, -32700, 'Parse error');
    }
  }
});

stdin.on('end', () => {
  if (buffer.trim()) {
    try {
      const req = JSON.parse(buffer.trim()) as JsonRpcRequest;
      handleRequest(req);
    } catch {
      // ignore
    }
  }
});
