import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';

const port = 18080 + Math.floor(Math.random() * 1000);
let server;

before(async () => {
  server = spawn(process.execPath, [...process.execArgv, 'src/server.js'], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });

  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      await fetch(`http://127.0.0.1:${port}/health`);
      return;
    } catch {
      await delay(50);
    }
  }

  throw new Error('Server did not start in time');
});

after(() => {
  server?.kill();
});

test('health endpoint returns HTTP 200', async () => {
  const response = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'ok\n');
});

test('items can be created, listed, and fetched', async () => {
  const createResponse = await fetch(`http://127.0.0.1:${port}/api/items`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Keyboard', quantity: 2 }),
  });
  assert.equal(createResponse.status, 201);
  const createdItem = await createResponse.json();
  assert.deepEqual(createdItem, { id: '1', name: 'Keyboard', quantity: 2 });

  const listResponse = await fetch(`http://127.0.0.1:${port}/api/items`);
  assert.deepEqual(await listResponse.json(), [createdItem]);

  const getResponse = await fetch(
    `http://127.0.0.1:${port}/api/items/${createdItem.id}`,
  );
  assert.deepEqual(await getResponse.json(), createdItem);
});

test('invalid items return HTTP 400', async () => {
  const invalidItemResponse = await fetch(`http://127.0.0.1:${port}/api/items`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: '  ', quantity: -1 }),
  });
  assert.equal(invalidItemResponse.status, 400);

  const nullBodyResponse = await fetch(`http://127.0.0.1:${port}/api/items`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: 'null',
  });
  assert.equal(nullBodyResponse.status, 400);
});

test('unknown items return HTTP 404', async () => {
  const response = await fetch(`http://127.0.0.1:${port}/api/items/unknown`);
  assert.equal(response.status, 404);
});

test('unknown paths return HTTP 404', async () => {
  const response = await fetch(`http://127.0.0.1:${port}/missing`);
  assert.equal(response.status, 404);
});
