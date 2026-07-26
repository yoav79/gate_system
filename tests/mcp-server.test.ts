import { describe, it, expect, afterAll } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function request(proc: ChildProcess, msg: object): Promise<unknown> {
  return new Promise((resolvePromise, reject) => {
    const onData = (data: Buffer) => {
      proc.stdout?.off('data', onData);
      try {
        resolvePromise(JSON.parse(data.toString().trim()));
      } catch (e) { reject(e); }
    };
    proc.stdout?.once('data', onData);
    proc.stdin?.write(JSON.stringify(msg) + '\n');
    setTimeout(() => { proc.stdout?.off('data', onData); reject(new Error('timeout')); }, 3000);
  });
}

const serverPath = resolve(__dirname, '../dist/gate-engine/mcp-server.js');
let proc: ChildProcess;

describe('MCP Server', () => {
  it('responds to initialize', async () => {
    proc = spawn('node', [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    const res = await request(proc, { jsonrpc: '2.0', id: 1, method: 'initialize' }) as Record<string, unknown>;
    expect(res.jsonrpc).toBe('2.0');
    expect(res.id).toBe(1);
    expect((res.result as Record<string, unknown>).serverInfo).toBeDefined();
  });

  it('lists tools', async () => {
    const res = await request(proc, { jsonrpc: '2.0', id: 2, method: 'tools/list' }) as Record<string, unknown>;
    const tools = (res.result as Record<string, unknown>).tools as Array<Record<string, unknown>>;
    const names = tools.map(t => t.name);
    expect(names).toContain('evaluate');
    expect(names).toContain('validate_definition');
    expect(names).toContain('validate_request');
    expect(names).toContain('register_definition');
    expect(names).toContain('list_definitions');
    expect(names).toContain('get_definition');
    expect(names).toContain('block_eval');
  });

  it('registers and lists definitions', async () => {
    await request(proc, {
      jsonrpc: '2.0', id: 3, method: 'tools/call',
      params: { name: 'register_definition', arguments: { definition: { id: 'demo', version: '1.0.0' } } },
    });
    const list = await request(proc, {
      jsonrpc: '2.0', id: 4, method: 'tools/call',
      params: { name: 'list_definitions', arguments: {} },
    }) as Record<string, unknown>;
    const content = (list.result as Record<string, unknown>).content as Array<Record<string, unknown>>;
    expect(content[0].text).toContain('demo');
  });

  it('returns error for unknown tool', async () => {
    const res = await request(proc, {
      jsonrpc: '2.0', id: 5, method: 'tools/call',
      params: { name: 'nonexistent', arguments: {} },
    }) as Record<string, unknown>;
    expect(res.error).toBeDefined();
    expect((res.error as Record<string, unknown>).code).toBe(-32601);
  });
});

afterAll(() => {
  if (proc && !proc.killed) proc.kill();
});
