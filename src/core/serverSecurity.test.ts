import assert from 'node:assert/strict';
import test from 'node:test';
import { isTrustedLocalWebSocketOrigin, sanitizeServerChatHistory } from './serverSecurity.ts';
import type { NikolaChatMessage } from '../types/transmission.ts';

test('accepts WebSocket origins served from localhost', () => {
  assert.equal(isTrustedLocalWebSocketOrigin('http://localhost:3000', 'localhost:3000', 3000), true);
  assert.equal(isTrustedLocalWebSocketOrigin('http://127.0.0.1:3000', '127.0.0.1:3000', 3000), true);
  assert.equal(isTrustedLocalWebSocketOrigin('http://0.0.0.0:3000', '0.0.0.0:3000', 3000), true);
});

test('accepts WebSocket origins from trusted Cloud Run and AI Studio preview domains (including reverse-proxied loopback Host)', () => {
  const cloudRunHost = '44293082-a3c8-499d-8709-d3fe56290e22.run.app';
  assert.equal(
    isTrustedLocalWebSocketOrigin(`https://${cloudRunHost}`, cloudRunHost, 3000),
    true
  );
  assert.equal(
    isTrustedLocalWebSocketOrigin('https://aistudio.google.com', cloudRunHost, 3000),
    true
  );
  assert.equal(
    isTrustedLocalWebSocketOrigin(
      'https://ais-dev-7ymfjs4c2fgclomydvhw26-873947482948.europe-west2.run.app',
      'localhost:3000',
      3000,
      'ais-dev-7ymfjs4c2fgclomydvhw26-873947482948.europe-west2.run.app'
    ),
    true
  );
  assert.equal(
    isTrustedLocalWebSocketOrigin(
      'https://ais-pre-7ymfjs4c2fgclomydvhw26-873947482948.europe-west2.run.app',
      '127.0.0.1:3000',
      3000
    ),
    true
  );
  assert.equal(
    isTrustedLocalWebSocketOrigin(
      'https://873947482948-frame.scf.usercontent.goog',
      'localhost:3000',
      3000
    ),
    true
  );
  assert.equal(
    isTrustedLocalWebSocketOrigin(
      'https://preview-abc.googleusercontent.com',
      cloudRunHost,
      3000
    ),
    true
  );
});

test('rejects remote, mismatched, or missing WebSocket origins', () => {
  assert.equal(isTrustedLocalWebSocketOrigin('https://evil.example', 'evil.example', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('http://evil.example', 'localhost:3000', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('https://evil.example', 'localhost:3000', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('', 'localhost:3000', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('http://localhost:3001', 'localhost:3000', 3000), false);
  assert.equal(
    isTrustedLocalWebSocketOrigin('https://evil.example', '44293082-a3c8-499d-8709-d3fe56290e22.run.app', 3000),
    false
  );
});

test('sanitizeServerChatHistory limits message count and prunes old/bloated base64 dataUrls', () => {
  const dummyMessages: NikolaChatMessage[] = Array.from({ length: 50 }, (_, i) => ({
    id: `msg-${i}`,
    role: 'user',
    senderName: 'User',
    avatarKey: 'avatar_operator',
    content: `Message ${i}`,
    ts: new Date().toISOString(),
    attachments: [
      {
        id: `att-${i}`,
        name: `test-${i}.png`,
        mimeType: 'image/png',
        sizeBytes: 50000,
        kind: 'image',
        dataUrl: 'data:image/png;base64,AAAA',
      },
    ],
    widgets: [],
  }));

  const sanitized = sanitizeServerChatHistory(dummyMessages, 10);
  assert.equal(sanitized.length, 10);
  // Older messages in the kept 10 slice should have dataUrl stripped
  assert.equal(sanitized[0].attachments[0].dataUrl, undefined);
  assert.equal(sanitized[0].attachments[0].name, 'test-40.png');
  assert.equal(sanitized[7].attachments[0].dataUrl, undefined);
  // Latest turn (last 2 messages) should keep compact dataUrl
  assert.equal(sanitized[8].attachments[0].dataUrl, 'data:image/png;base64,AAAA');
  assert.equal(sanitized[9].attachments[0].dataUrl, 'data:image/png;base64,AAAA');
});
