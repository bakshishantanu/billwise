# No Redis/BullMQ: Mongo-backed import jobs run by one in-process serial queue

Uploads create a `shipmentfiles` document (`queued`) and return 202; a single in-process promise chain processes jobs **one at a time in upload order**. Serial processing is required for correctness, not just simplicity: deduplication reads earlier counted lines, and two concurrent transactions under snapshot isolation would each miss the other's rows and count an outage resend twice. Redis, BullMQ, NGINX, multiple API instances and caching are out of scope.

## Consequences
- Exactly one API instance may run. Documented as a limitation; the scaling path is a real queue with a single consumer per supplier.
- Jobs left `queued`/`processing` by a restart are marked `failed` on boot ("please re-upload").
