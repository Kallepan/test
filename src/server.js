import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 8080);
const items = new Map();
let nextItemId = 1;

const sendJson = (response, statusCode, body) => {
  response.writeHead(statusCode, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
};

const readJson = async request => {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
  }
  return JSON.parse(body);
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === 'GET' && url.pathname === '/health') {
    response.writeHead(200, { 'content-type': 'text/plain' });
    response.end('ok\n');
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/items') {
    sendJson(response, 200, [...items.values()]);
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/items') {
    let itemInput;
    try {
      itemInput = await readJson(request);
    } catch {
      sendJson(response, 400, { error: 'Request body must be valid JSON' });
      return;
    }

    if (
      !itemInput ||
      typeof itemInput !== 'object' ||
      Array.isArray(itemInput) ||
      typeof itemInput.name !== 'string' ||
      itemInput.name.trim() === '' ||
      (itemInput.quantity !== undefined &&
        (!Number.isInteger(itemInput.quantity) || itemInput.quantity < 0))
    ) {
      sendJson(response, 400, {
        error: 'name must be a non-empty string and quantity a non-negative integer',
      });
      return;
    }

    const item = {
      id: String(nextItemId++),
      name: itemInput.name.trim(),
      quantity: itemInput.quantity ?? 0,
    };
    items.set(item.id, item);
    sendJson(response, 201, item);
    return;
  }

  const itemMatch = url.pathname.match(/^\/api\/items\/([^/]+)$/);
  if (request.method === 'GET' && itemMatch) {
    const item = items.get(itemMatch[1]);
    if (item) {
      sendJson(response, 200, item);
    } else {
      sendJson(response, 404, { error: 'Item not found' });
    }
    return;
  }

  sendJson(response, 404, { error: 'Not found' });
});

server.listen(port, '0.0.0.0');
