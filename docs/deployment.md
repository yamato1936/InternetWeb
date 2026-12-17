# InternetWeb cloud preview

Goal: launch NOWHERE from a remote AI host with the developer PC turned off. No direct game page; the public MCP endpoint is still a network API and can be accessed by other MCP clients. No AI-only security claim.

## Preview workflow

1. Run npm ci, npm audit, npm run build, npm test.
2. Import the GitHub repository in Vercel (Other framework, root directory). Choose a team and project explicitly; use a preview, not a production release.
3. Check that the generated deployment includes the bundled world and HTML in its function, and that its HTTPS /mcp endpoint is reachable by the intended test client. Preview protection may block external clients.
4. Connect via MCP Inspector. List tools, call enter_nowhere, read the returned content-addressed UI resource. Verify the displayed version and all controls in a newly connected ChatGPT custom MCP server.
5. Measure request latency, inspect errors and cost limits. Stop the local server/tunnel and repeat to prove independence.

## Public submission blockers

- Review actual platform hosting terms/limits; confirm the production endpoint, auth strategy, request limits, abuse controls and monitoring. Origin validation is not authentication.
- The current world is a stateless, local-in-UI demo with no user account or persistence. The tool takes no user parameters. Hosting infrastructure may process network metadata and logs. No claim of zero data collection.
- Supply reviewed publisher identity, support contact, privacy policy and terms, logo, directory listing, test prompts, and verify domain/metadata as required by the submission portal.
- Public submission requires review and publication. Directory search/installation is not universal natural-language discovery. Test this distinction with independent users.
- Public deployment is not performed by this branch.
