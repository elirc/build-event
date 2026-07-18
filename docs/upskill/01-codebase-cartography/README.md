# 01 Codebase Cartography

Cartography is the skill of building a useful map before changing code. In this repo, that means knowing the runtime surfaces, public contracts, domain nouns, persistence model, and cross-layer flows.

Work in this order:

1. [01-system-map.md](01-system-map.md)
2. [02-file-reading-order.md](02-file-reading-order.md)
3. [03-domain-glossary.md](03-domain-glossary.md)
4. [04-runtime-and-tooling-map.md](04-runtime-and-tooling-map.md)
5. [05-key-flows.md](05-key-flows.md)

Self-grade:

- Basic: you can name the apps and packages.
- Solid: you can trace one request from UI to route to service to database.
- Strong: you can identify the owning layer for a proposed change and name likely risks.

Verification notes: this module is based on `rg --files`, root metadata, package manifests, Docker config, CI, API routes/services, shared schemas, Prisma schema, worker files, and UI routes.
