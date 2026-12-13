# 01 — Memory-enabled coding tutor

Set `MEMORY_MODE=stateless`, `array`, or `map` in root `.env` and restart the API. [Week 3 setup and contracts](../README.md).

`memory.js` preserves all intermediate stages. `test/memory.test.js` at root records synthetic model-input traces and tests isolation, clear, RAM restart, assistant history, current-prompt uniqueness, bad input, empty output and concurrent turns. Array mode intentionally demonstrates cross-ID leakage; Map mode fixes it.

The bonus test file `test/memory-service.test.js` imports only Node built-ins and this memory service: run `node --test test/memory-service.test.js`. Live acceptance additionally demonstrates actual stateless/Array behavior and Map loss across different backend process IDs.
