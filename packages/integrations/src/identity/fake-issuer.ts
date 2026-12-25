/**
 * A small OpenID Connect server on localhost for tests: it signs real
 * tokens for whichever claims the test chooses. Never import it from an app.
 */
import { createHash, randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';

const KEY_ID = 'fake-issuer-key';

export type FakeClaims = JWTPayload;

type PendingCode = { claims: FakeClaims; nonce: string; challenge: string; clientId: string };

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

export async function startFakeIssuer() {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const publicJwk = { ...(await exportJWK(publicKey)), kid: KEY_ID, alg: 'RS256', use: 'sig' };
  const pendingCodes = new Map<string, PendingCode>();
  let issuer = '';

  async function redeemCode(request: IncomingMessage, response: ServerResponse) {
    const form = new URLSearchParams(await text(request));
    const code = form.get('code') ?? '';
    const pending = pendingCodes.get(code);
    pendingCodes.delete(code);
    const challenge = createHash('sha256')
      .update(form.get('code_verifier') ?? '')
      .digest('base64url');
    if (pending?.challenge !== challenge) {
      sendJson(response, 400, { error: 'invalid_grant' });
      return;
    }
    const idToken = await new SignJWT({ nonce: pending.nonce, ...pending.claims })
      .setProtectedHeader({ alg: 'RS256', kid: KEY_ID })
      .setIssuer(issuer)
      .setAudience(pending.clientId)
      .setIssuedAt()
      .setExpirationTime('5 minutes')
      .sign(privateKey);
    sendJson(response, 200, {
      access_token: randomUUID(),
      token_type: 'Bearer',
      id_token: idToken,
    });
  }

  const server = createServer((request, response) => {
    if (request.url === '/.well-known/openid-configuration') {
      sendJson(response, 200, {
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        jwks_uri: `${issuer}/keys`,
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
      });
    } else if (request.url === '/keys') {
      sendJson(response, 200, { keys: [publicJwk] });
    } else if (request.url === '/token') {
      void redeemCode(request, response);
    } else {
      sendJson(response, 404, {});
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  issuer = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;

  return {
    issuer,
    /** Plays the person approving the sign-in; returns the URL the browser is sent back to. */
    approve(authorizationUrl: string, claims: FakeClaims) {
      const parameters = new URL(authorizationUrl).searchParams;
      const code = randomUUID();
      pendingCodes.set(code, {
        claims,
        nonce: parameters.get('nonce') ?? '',
        challenge: parameters.get('code_challenge') ?? '',
        clientId: parameters.get('client_id') ?? '',
      });
      const callbackUrl = new URL(parameters.get('redirect_uri') ?? '');
      callbackUrl.searchParams.set('code', code);
      callbackUrl.searchParams.set('state', parameters.get('state') ?? '');
      return callbackUrl.href;
    },
    stop: () => new Promise((resolve) => server.close(resolve)),
  };
}
