# Architecture

## Hypothesis

An AI host can replace the user-facing URL and search results page with natural language intent, app discovery, launch and embedded interaction.

```text
User -> AI host -> MCP tool enter_nowhere -> UI resource
                                             |
                                  manually controlled 3D client
```

The AI host is a gateway, not a game controller. Gameplay must not depend on model responses. No external search or asset requests are needed by the prototype.

## Decisions

- Use the standard MCP Apps UI resource and bridge rather than a bespoke protocol for the first experiment.
- Use Node.js and Three.js for the compatibility spike; Rust/WASM can replace the world core later if justified.
- Bundle all client dependencies into one UI resource.
- Serve no public game route; allow local health and robots endpoints only in addition to MCP.
- No production access control yet: MCP is an open development endpoint. A production deployment needs authentication, rate limits, origin/host validation and appropriate host distribution. A non-indexed endpoint is not an authentication mechanism.
- Public source code and any required support/privacy pages are distinct from a public game entry point.

## Acceptance tests

- MCP initialization, tool discovery and resource read succeed.
- A connected host responds to English and Japanese launch prompts with the actual game UI.
- No external page opens; manual controls work inside the embedded UI.
- Game can run with no AI API calls after launch.
- Unconnected new users can discover/install the app through a supported host distribution mechanism. Measure separately from connected-user launch success.
- Public release is blocked until actual host testing, security and submission requirements are satisfied.

No claim of universal discovery or invisible network infrastructure is made.