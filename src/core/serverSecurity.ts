import type { NikolaChatMessage } from '../types/transmission.ts';

function isTrustedRemoteOriginHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower.endsWith('.run.app') ||
    lower.endsWith('.google.com') ||
    lower.endsWith('.usercontent.goog') ||
    lower.endsWith('.googleusercontent.com') ||
    lower === 'aistudio.google.com'
  );
}

export function isTrustedLocalWebSocketOrigin(
  origin: string,
  host: string | undefined,
  port: number,
  forwardedHost?: string | string[]
): boolean {
  if (!origin || !host) {
    return false;
  }

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const originProtocol = originUrl.protocol;
  if (originProtocol !== 'http:' && originProtocol !== 'https:') {
    return false;
  }

  const originHostname = originUrl.hostname.toLowerCase();
  const originHost = originUrl.host.toLowerCase();

  // 1. Local loopback dev environment & Cloud Run / AI Studio reverse-proxy loopback forwarding
  const localHosts = new Set([
    `localhost:${port}`,
    `127.0.0.1:${port}`,
    `0.0.0.0:${port}`,
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
  ]);

  const cleanHostHeader = host.toLowerCase().trim();
  const cleanHostName = cleanHostHeader.split(':')[0];
  const rawForwarded = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost;
  const cleanForwardedHost = rawForwarded?.split(',')[0]?.trim().toLowerCase().split(':')[0] ?? '';

  if (localHosts.has(cleanHostHeader)) {
    if (
      origin === `http://${cleanHostHeader}` ||
      origin === `https://${cleanHostHeader}` ||
      origin === `http://localhost:${port}` ||
      origin === `http://127.0.0.1:${port}`
    ) {
      return true;
    }
    if (originProtocol === 'https:' && isTrustedRemoteOriginHost(originHostname)) {
      return true;
    }
    return false;
  }

  // 2. Cloud Run container ingress and AI Studio preview domains
  const isTrustedTargetHost =
    isTrustedRemoteOriginHost(cleanHostName) ||
    (cleanForwardedHost.length > 0 && isTrustedRemoteOriginHost(cleanForwardedHost));

  if (isTrustedTargetHost) {
    return isTrustedRemoteOriginHost(originHostname) || originHost === cleanHostHeader;
  }

  return false;
}

export function sanitizeServerChatHistory(
  messages: NikolaChatMessage[],
  maxMessages = 30
): NikolaChatMessage[] {
  if (!Array.isArray(messages)) return [];
  const recent = messages.slice(-maxMessages);
  // Keep base64 image data only on the latest turn (last 2 messages: user prompt + AI reply).
  // All older turns retain metadata (name, mimeType, sizeBytes, kind: 'image') but release
  // heavy dataUrl buffers to prevent mobile WebView OOM crashes (e.g. Huawei P Smart 2019 / Opera).
  const preserveDataUrlThreshold = Math.max(0, recent.length - 2);

  return recent.map((msg, idx) => {
    if (!msg.attachments || msg.attachments.length === 0) return msg;
    const isOlderTurn = idx < preserveDataUrlThreshold;
    const sanitizedAttachments = msg.attachments.map((att) => {
      if (att.kind === 'image' && att.dataUrl) {
        if (isOlderTurn || att.dataUrl.length > 95_000) {
          const stripped = { ...att };
          delete stripped.dataUrl;
          return stripped;
        }
      }
      return att;
    });
    return {
      ...msg,
      attachments: sanitizedAttachments,
    };
  });
}

