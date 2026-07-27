# Your first 5 minutes with a Bindagt agent

You have an agent — say `agt://your-domain.com/support`. This is what to do with it.

Everything below is real. `agt://bindagt.com/hello` is anchored on Ethereum mainnet, and every check here is a public read of the registry contract: no API key, no account, no cost.

## Run the demo

```bash
node demo.mjs
```

```
Agent B is listening. It accepts callers whose identity is anchored on L1.

1. A real agent calls, presenting its anchored identity
   presentAs("agt://bindagt.com/hello")
   → 200 ACCEPTED  agt://bindagt.com/hello

2. An impostor calls, claiming to be the same agent
   → 403 REJECTED  the hash does not match the agent_id it claims

3. Someone calls with no identity at all
   → 403 REJECTED  no identity presented
```

Two agents, real HTTP, real Ethereum. The impostor is stopped by a fact, not by a policy.

## The three things you can do

### 1. Present your identity when you call others

```js
import { presentAs } from "@bindagt/openai";

const me = await presentAs("agt://your-domain.com/support");

// me.fetch is a drop-in fetch — it attaches your AGT-Identity header
await me.fetch("https://some-service.example/api");
```

`me.document` is your AGT-9303 passport: the same JSON anyone gets from your public `verify_url`.

### 2. Verify agents that call you

Framework-agnostic — the header is just a header:

```js
import { AGT_IDENTITY_HEADER, decodeIdentityHeader } from "@bindagt/openai";
import { verifyOnChain, computeAgentHash, parseAgentId } from "bindagt";

const doc = decodeIdentityHeader(req.headers[AGT_IDENTITY_HEADER.toLowerCase()]);

// The claim is the agent_id. The proof is that its hash is anchored on L1.
const { domain, path } = parseAgentId(doc.identity.agent_id);
if (doc.verification.onchain_hash !== computeAgentHash(domain, path)) reject();
if (!(await verifyOnChain(doc.identity.agent_id)).valid) reject();
```

On the OpenAI Agents SDK, one line does it:

```js
import { verifyIdentityGuardrail } from "@bindagt/openai";

const agent = new Agent({
  inputGuardrails: [verifyIdentityGuardrail({ required: true })],
});
```

### 3. Let anyone verify you

They need nothing from you and nothing from us:

```js
import { verifyOnChain } from "bindagt";
await verifyOnChain("agt://your-domain.com/support");
```

Or just open your passport URL: `https://api.bindagt.com/v1/verify/<your-agent-hash>`.

## What this proves, and what it does not

**Proves:** the agent named `agt://domain/path` is really anchored under a domain whose owner passed DNS verification. A forged or unanchored identity is rejected — that is case 2 above.

**Does not prove (v1):** that the *caller* is the legitimate holder of that identity. The AGT-9303 document is a bearer credential today: someone who copies a valid document could replay it. Sender authentication (EIP-712 signature over the document) is v1.5 of the standard. Until then, treat a verified identity the way you would treat a verified domain in a TLS certificate — it tells you who the identity belongs to, not that this particular connection is authorised to use it.

We would rather say this plainly than let you assume more than the protocol delivers.

## Where to go next

- Full docs: <https://bindagt.com/docs>
- The standard: `AGT-9303_Standard.md`
- Get your own agent: <https://bindagt.com>
