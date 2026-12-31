# Relay

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

**Distributed systems** · Explore how disconnected replicas can agree on the same pair of conflicting values.

![Three reconnected replicas holding both Published and Revised with separate vector clocks](./preview.png)

**[Download app ZIP](https://github.com/bini804/Relay/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a browser. The app runs offline.

> **Try it** — Reconnect **BC** and sync connected nodes. All copies match, yet each holds two versions. Write a resolution and sync again.

## Reproduce a conflict

1. The example isolates C after all three nodes receive Draft. A writes Published and C writes Revised independently.
2. Reconnect BC. Reconnection only enables traffic. Click Sync connected nodes to spread both versions to every replica.
3. All copies now agree that two versions exist. The clocks [2, 0, 0] and [1, 0, 1] are incomparable.
4. Write Confirmed at A and sync connected nodes again. Each replica now has one value with clock [3, 0, 1].
5. Undo rolls back one event by replaying the remaining events. Start empty resets links and data.

## Design

Each write takes the componentwise maximum of local clocks and increments its own node's component. A clock dominates another if all components are at least as large and at least one is larger. Pairwise exchange keeps only distinct undominated versions. Merge is associative, commutative and idempotent on valid events. A full sync performs two passes over open links, enough for a connected component of at most three nodes. Direct pair sync requires a live link.

The register retains concurrent writes even if their strings match. Writing a replacement resolves only locally observed versions. Merge costs O(V² × R) for V candidate versions and R replicas. The example uses simulated connections, one key, fixed replica identities, no real network and no disk persistence. The event cap is 250. JSON exports contain both event history and the final state. Use replay(events) in engine.js to reconstruct it.

## Tests

Run `node --test test.cjs` from the project folder using Node.js 20 or newer.

## Local walkthrough

![Animated walkthrough of Relay showing convergence inspection with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/Relay.git
cd Relay
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Replica writes"] --> B["Causal merge"]
    B --> C["Convergence inspection"]
```

