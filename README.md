# Bindagt — AGT-9303 Agent Identity Standard

**Verify that an AI agent belongs to the domain it claims.**

Today any agent can *say* it is Apple's. `agt://apple.com/siri` proves it —
cryptographically, anchored on Ethereum L1, with no central authority to trust.

Verification is free, public and permissionless. Forever.

```ts
import { verifyOnChain } from "bindagt";

const result = await verifyOnChain("agt://bindagt.com/hello");
console.log(result.valid); // true — read straight from Ethereum, no API key
```

## This repository

This is the **canonical home of the AGT-9303 standard**. Read it, implement it,
or open an issue to propose a change:

- **[`AGT-9303_Standard.md`](./AGT-9303_Standard.md)** — the standard itself
- **[`examples/agent-to-agent`](./examples/agent-to-agent)** — a runnable demo:
  two agents over real HTTP, verified against Ethereum mainnet. An impostor is
  rejected. `node demo.mjs`

## The standard in one paragraph

An AGT-9303 document has exactly two blocks — `identity` (who the agent claims
to be) and `verification` (the proof). The proof is a hash anchored on Ethereum
L1 under a domain whose owner passed DNS verification. No reputation, no scores,
no judgement: only facts anyone can check without asking us.

```json
{
  "identity": {
    "agent_id": "agt://apple.com/siri",
    "protocol": "AGT-9303:1.4",
    "domain": "apple.com",
    "agent_type": "public"
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "active",
    "onchain_hash": "0x7f3a9b2c…",
    "verify_url": "https://api.bindagt.com/v1/verify/0x7f3a9b2c…"
  }
}
```

## Packages

| Package | What it does |
|---|---|
| [`bindagt`](https://www.npmjs.com/package/bindagt) | SDK + CLI — verify any agent, on-chain or via the API |
| [`@bindagt/openai`](https://www.npmjs.com/package/@bindagt/openai) | Present your identity on outbound calls; verify inbound callers |

SDK source: [javierfajardo85-rgb/bindagt-sdk](https://github.com/javierfajardo85-rgb/bindagt-sdk)

## Reference implementation

[bindagt.com](https://bindagt.com) is the reference implementation. It is not
required: any system that verifies DNS control and anchors hashes on Ethereum L1
can issue valid AGT-9303 documents.

- Registry contract (Ethereum mainnet): [`0x680db4533ef1fdc99bfedd441351d56012e0e7c9`](https://etherscan.io/address/0x680db4533ef1fdc99bfedd441351d56012e0e7c9)
- Verification endpoint: `https://api.bindagt.com/v1/verify/{onchain_hash}`
- Docs: [bindagt.com/docs](https://bindagt.com/docs)

## What v1 does not claim

The AGT-9303 document is a **bearer credential** in v1: it proves an identity
exists and belongs to a verified domain, not that the party presenting it is the
legitimate holder. Sender authentication (EIP-712 signature) is v1.5 of the
standard. We would rather state this plainly than let integrators assume more
than the protocol delivers.

---

Draft — Request for Adoption. Issues and proposals welcome.
