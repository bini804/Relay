# Relay

A deterministic three-replica simulator for a single multi-value register. Open index.html offline. Run `node --test test.cjs` using Node 20+ for eight tests.

## Reproduce a conflict

1. The example isolates C after all three nodes receive Draft. A writes Published and C writes Revised independently.
2. Reconnect BC. Reconnection only enables traffic. Click Sync connected nodes to spread both versions to every replica.
3. All copies now agree that two versions exist. The clocks [2, 0, 0] and [1, 0, 1] are incomparable.
4. Write Confirmed at A and sync connected nodes again. Each replica now has one value with clock [3, 0, 1].
5. Undo rolls back one event by replaying the remaining events. Start empty resets links and data.

## Design

Each write takes the componentwise maximum of local clocks and increments its own node's component. A clock dominates another if all components are at least as large and at least one is larger. Pairwise exchange keeps only distinct undominated versions. Merge is associative, commutative and idempotent on valid events. A full sync performs two passes over open links, enough for a connected component of at most three nodes. Direct pair sync requires a live link.

The register retains concurrent writes even if their strings match. Writing a replacement resolves only locally observed versions. Merge costs O(V² × R) for V candidate versions and R replicas. The example uses simulated connections, one key, fixed replica identities, no real network and no disk persistence. The event cap is 250. JSON exports contain both event history and the final state. Use replay(events) in engine.js to reconstruct it.
