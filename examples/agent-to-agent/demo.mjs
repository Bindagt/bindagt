#!/usr/bin/env node
// Agent-to-agent identity, end to end, against Ethereum mainnet.
//
// Agent A calls Agent B. B accepts callers whose identity is anchored on L1
// AND who prove they hold the domain's key (AGT-9303 §7.3). Then two attacks
// run against B — the ones a real adversary would actually try.
//
// TWO MODES, same code path:
//   • default        — signs with a generated test key; the registry lookup
//                      for that key is stubbed, and it says so on screen.
//   • with a real key — set BINDAGT_KEY_PASSWORD (and BINDAGT_KEY_FILE if the
//                      key is not at ~/.bindagt/key.enc). Everything, including
//                      the key lookup, then comes from mainnet.

import { createServer } from "node:http";
import { generateKeyPairSync } from "node:crypto";
import { presentAs, verifyIdentityGuardrail, AGT_IDENTITY_HEADER } from "@bindagt/openai";
import { loadSigningKey } from "bindagt";

const g = (s) => `\x1b[32m${s}\x1b[0m`;
const r = (s) => `\x1b[31m${s}\x1b[0m`;
const y = (s) => `\x1b[33m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;

// aiaam.xyz, not bindagt.com/hello, and the difference is not cosmetic: this
// demo's headline case is "the owner signs and is accepted", and
// agt://bindagt.com/hello CANNOT sign. Its control key is a Passkey (keyType 1)
// whose private half never leaves the authenticator that made it — the registry
// says so itself, canSignPossessionProofs: false. With that default the case 1
// line only ever printed ACCEPTED because TEST MODE stubs the key lookup, so the
// demo showed a signature that is impossible on mainnet. aiaam.xyz holds an
// exportable secp256k1 key (keyType 0) and is the only domain that can really
// sign today, which makes case 1 true with the real key and honest without it.
const AGENT_ID = process.env.BINDAGT_DEMO_AGENT ?? "agt://aiaam.xyz/id";

// ── Signing key ──────────────────────────────────────────────────────────────
let signer, keyType, testControlKey = null;
try {
  const loaded = loadSigningKey();
  signer = loaded.key;
  keyType = loaded.keyType;
  console.log(`\n${g("Real key loaded.")} Signing as the actual owner of ${AGENT_ID}.\n`);
} catch {
  const kp = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = kp.publicKey.export({ format: "jwk" });
  testControlKey =
    "0x" + Buffer.concat([Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("hex");
  signer = kp.privateKey;
  keyType = 1;
  console.log(
    `\n${y("TEST MODE.")} Signing with a generated key, and the key lookup for it is stubbed.\n` +
      dim("Identity and domain status still come from mainnet. Only the domain owner holds\n") +
      dim("the real key; with BINDAGT_KEY_PASSWORD set, this same demo runs unmodified.\n")
  );
}

// ── Agent B ──────────────────────────────────────────────────────────────────
// Its whole identity policy is the guardrail. Possession is required by default.
const seen = new Set();
const guardrail = verifyIdentityGuardrail({
  // This endpoint demands identity. The library default treats a missing
  // header as anonymous, the way most of the web treats optional auth.
  required: true,
  seenNonce: (n) => (seen.has(n) ? true : (seen.add(n), false)),
  ...(testControlKey
    ? {
        resolveKey: async () => ({
          registered: true,
          controlKey: testControlKey,
          keyType: 1,
          status: "active",
          keyChangedAt: null,
        }),
      }
    : {}),
});

const agentB = createServer((req, res) => {
  void (async () => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks).toString("utf8");
    const h = (n) => req.headers[n.toLowerCase()] ?? null;

    const out = await guardrail.execute({
      agent: {},
      input: "hello",
      context: {
        context: {
          agtIdentityHeader: h(AGT_IDENTITY_HEADER),
          agtRequest: {
            method: req.method,
            url: `${agentBUrl}${req.url}`,
            signatureInput: h("Signature-Input"),
            signature: h("Signature"),
            ...(body ? { body } : {}),
          },
        },
      },
    });

    res.writeHead(out.tripwireTriggered ? 403 : 200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        ok: !out.tripwireTriggered,
        who: out.outputInfo?.identity?.agentId,
        proven: out.outputInfo?.possessionProven,
        why: out.outputInfo?.reason ?? out.outputInfo?.detail,
      })
    );
  })();
});

await new Promise((resolve) => agentB.listen(0, "127.0.0.1", resolve));
const agentBUrl = `http://127.0.0.1:${agentB.address().port}`;
const target = `${agentBUrl}/task`;

console.log("Agent B is listening. It requires a caller to prove it holds the domain's key.\n");

const show = (n, label, res, extra = "") => {
  const mark = res.ok ? g("ACCEPTED") : r("REJECTED");
  console.log(dim(`${n}. ${label}`));
  console.log(`   → ${mark}  ${res.ok ? `${res.who}${res.proven ? " · possession proven" : ""}` : res.why}${extra}\n`);
};

// ── 1. The legitimate owner ──────────────────────────────────────────────────
const me = await presentAs(AGENT_ID, { signer, keyType });
const okRes = await me.fetch(target, { method: "POST", body: JSON.stringify({ task: "hello" }) });
show(1, `The owner calls — presentAs("${AGENT_ID}")`, await okRes.json());

// ── 2. The attack that used to work ──────────────────────────────────────────
// The AGT-9303 document is PUBLIC: verify_url serves it with no authentication,
// by design, so verification stays free. So the attacker does not forge
// anything — they download the genuine document and present it.
const publicDoc = await (await fetch(me.document.verification.verify_url)).json();
const replay = await fetch(target, {
  method: "POST",
  headers: { [AGT_IDENTITY_HEADER]: Buffer.from(JSON.stringify(publicDoc)).toString("base64url") },
  body: JSON.stringify({ task: "hello" }),
});
show(2, "An attacker replays the REAL document, downloaded from the public verify_url", await replay.json());

// ── 3. The next thing they would try ─────────────────────────────────────────
// Capture a genuine signed request and aim it somewhere else.
let captured;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  if (String(input) === target) captured = new Headers(init?.headers);
  return realFetch(input, init);
};
await me.fetch(target, { method: "POST", body: JSON.stringify({ task: "hello" }) });
globalThis.fetch = realFetch;

const elsewhere = await fetch(`${agentBUrl}/admin`, {
  method: "POST",
  headers: captured,
  body: JSON.stringify({ task: "hello" }),
});
show(3, "An attacker captures a signed request and replays it against /admin", await elsewhere.json());

// ── 4. No identity at all ────────────────────────────────────────────────────
show(4, "Someone calls with no identity", await (await fetch(target, { method: "POST" })).json());

console.log(dim("Identity and standing came from Ethereum L1. Possession came from a signature"));
console.log(dim("over this request, valid for 60 seconds. No API key, no account, $0.\n"));
console.log(dim(`Your own agent: https://bindagt.com\n`));

agentB.close();
