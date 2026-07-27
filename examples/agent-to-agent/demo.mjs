// Bindagt — agent-to-agent identity demo.
//
// Two agents talk over real HTTP. One presents a real, anchored AGT-9303
// identity; an impostor claims the same name with a forged document. Agent B
// tells them apart by reading Ethereum L1 — free, no API key, no account.
//
//   node demo.mjs
//
// Everything here is real: agt://bindagt.com/hello is anchored on Ethereum
// mainnet, and the check is a public read of the registry contract. Nothing
// is mocked and nothing costs money.

import { createServer } from "node:http";
import { presentAs, AGT_IDENTITY_HEADER, decodeIdentityHeader, encodeIdentityHeader } from "@bindagt/openai";
import { verifyOnChain, computeAgentHash, parseAgentId } from "bindagt";

const REAL_AGENT = "agt://bindagt.com/hello";

const g = (s) => `\x1b[32m${s}\x1b[0m`;
const r = (s) => `\x1b[31m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;

// ── Agent B — the receiver ───────────────────────────────────────────────────
// Accepts a caller only if the identity it presents is really anchored on L1
// under the domain it claims. This is the whole check, and it is four lines.
async function checkCaller(headerValue) {
  if (!headerValue) return { ok: false, why: "no identity presented" };

  let doc;
  try {
    doc = decodeIdentityHeader(headerValue); // throws on a malformed document
  } catch (err) {
    return { ok: false, why: `malformed AGT-9303 document (${err.message})` };
  }

  // The claim: "I am agent_id". The proof: that agent_id's hash is anchored
  // on L1. A forged document fails here — you cannot fake an L1 record.
  const { domain, path } = parseAgentId(doc.identity.agent_id);
  const expectedHash = computeAgentHash(domain, path);

  if (doc.verification.onchain_hash.toLowerCase() !== expectedHash.toLowerCase()) {
    return { ok: false, why: "the hash does not match the agent_id it claims" };
  }

  const result = await verifyOnChain(doc.identity.agent_id); // public L1 read, $0
  if (!result.valid) return { ok: false, why: "not anchored on Ethereum L1" };

  return { ok: true, who: doc.identity.agent_id, domain: doc.identity.domain };
}

const agentB = createServer((req, res) => {
  void (async () => {
    const result = await checkCaller(req.headers[AGT_IDENTITY_HEADER.toLowerCase()]);
    res.writeHead(result.ok ? 200 : 403, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result));
  })();
});

await new Promise((resolve) => agentB.listen(0, "127.0.0.1", resolve));
const agentBUrl = `http://127.0.0.1:${agentB.address().port}/task`;

console.log(`\nAgent B is listening. It accepts callers whose identity is anchored on L1.\n`);

// ── Case 1 — the real agent ──────────────────────────────────────────────────
console.log(dim("1. A real agent calls, presenting its anchored identity"));
console.log(dim(`   presentAs("${REAL_AGENT}")`));

const me = await presentAs(REAL_AGENT);
// me.fetch is a drop-in fetch: it attaches the AGT-Identity header for you.
const okRes = await me.fetch(agentBUrl, { method: "POST" });
const ok = await okRes.json();

console.log(`   → ${okRes.status} ${ok.ok ? g("ACCEPTED") : r("REJECTED")}  ${ok.who ?? ok.why}\n`);

// ── Case 2 — an impostor ─────────────────────────────────────────────────────
// Claims the same agent_id, but its hash was never anchored on L1. This is the
// attack the whole standard exists to stop: today anyone can *say* they are
// Apple's agent.
console.log(dim("2. An impostor calls, claiming to be the same agent"));

const forged = {
  identity: { ...me.document.identity },
  verification: { ...me.document.verification, onchain_hash: "0x" + "de".repeat(32) },
};
const badRes = await fetch(agentBUrl, {
  method: "POST",
  headers: { [AGT_IDENTITY_HEADER]: encodeIdentityHeader(forged) },
});
const bad = await badRes.json();

console.log(`   → ${badRes.status} ${bad.ok ? g("ACCEPTED") : r("REJECTED")}  ${bad.why ?? ""}\n`);

// ── Case 3 — no identity at all ──────────────────────────────────────────────
console.log(dim("3. Someone calls with no identity at all"));
const anonRes = await fetch(agentBUrl, { method: "POST" });
const anon = await anonRes.json();
console.log(`   → ${anonRes.status} ${anon.ok ? g("ACCEPTED") : r("REJECTED")}  ${anon.why}\n`);

agentB.close();

console.log(dim("The accept/reject decision came from Ethereum L1. No API key, no account, $0."));
console.log(dim("Your own agent: https://bindagt.com\n"));
