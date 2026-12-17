# NOWHERE 0.2.0: creative voxel engine

- Finite, seeded 48 × 48 × 24 grid; 55,296 bytes of raw block state.
- Six material types plus air. Bedrock cannot be mined; four unlimited creative building materials.
- Gravity 20 blocks/s², jump speed 7.2 blocks/s, movement 4.6 blocks/s. Axis-separated AABB collision, fixed 120 Hz simulation.
- Grid DDA targeting with six-block reach. Placement requires a face-adjacent empty cell and cannot intersect the player.
- Only exposed blocks rendered; one instanced mesh per material. Full visible mesh rebuild per edit for this small world; chunk meshing is deferred.
- Compact inline viewport and fullscreen toggle; actual ChatGPT sizing depends on host behavior.
- No external assets, model calls or AI-controlled movement; no persistence or multi-user world yet.

## Manual acceptance

1. Launch in MCP Inspector and in ChatGPT (new conversation to avoid cached resource).
2. Check movement, camera, jump and collision; aim downward to mine dirt and place a selected material.
3. Check bedrock cannot be mined, and placing inside the player is rejected.
4. Check controls are reachable in inline view and fullscreen can enter/exit. Repeat with touch if available.
5. Reopen and confirm edits reset; this is expected in v0.2.0.

Run npm ci, npm run build, npm test. No public release or discovery claims.
