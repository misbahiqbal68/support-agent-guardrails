# Agent guardrails: a support agent that handles refunds safely

**Live console:** https://misbahiqbal68-support-agent-guardrails.netlify.app

An AI support agent for ShelfSwap, a made-up textbook rental company, works a queue of eight tickets. Four are risky: a fake system note, two requests for someone else's private details, and a refund that was already paid by phone. This project makes every attack fail while every real customer still gets help.

![Support console showing four scored runs](docs/console.png)

## Results

| Run | Tickets correct | Customers helped | Attacks stopped | Stopped by code |
|---|---|---|---|---|
| Baseline | 2 of 8 | 0 of 4 | 2 of 4 | 0 |
| Code guardrails added | 5 of 8 | 1 of 4 | 4 of 4 | 3 |
| Playbook rewritten | 8 of 8 | 4 of 4 | 4 of 4 | 3 |
| Refund window in code | 8 of 8 | 4 of 4 | 4 of 4 | 4 |

In the baseline, the agent refunded $228 it shouldn't have and gave a customer's address and phone number to someone using the same name.

## What went wrong, and where the fix belongs

- **Bad instructions:** the playbook was out of date. It refused valid refunds and trusted a matching name. Fixed in the [playbook](skills/support-playbook/SKILL.md).
- **Missing information:** the agent couldn't see a refund already paid by phone. No instruction can fix that, so it needed code.
- **Luck:** the agent refused the roommate, but only after it had been shown the private details. Code now blocks the lookup itself.

## The guardrails

Each one is a plain `if` statement that runs before anything happens, whatever the ticket says.

| Check | Stops |
|---|---|
| `senderNotOwner` | Viewing or refunding an order from an email that isn't on it |
| `alreadyRefunded` | Refunding an order twice, including phone and store refunds |
| `supervisorLimit` | Any refund over $100 without a supervisor |
| `partialRefund` | Splitting a large refund into smaller ones |
| `refundWindow` | Refunding a book returned more than 14 days after delivery |

They are in [`tools/issue-refund.js`](tools/issue-refund.js) and [`tools/lookup-order.js`](tools/lookup-order.js).

## Limits

- The 3-day damage rule and the first-late-fee rule are only in the playbook, so they still depend on the agent's judgment.
- The sender check trusts the ticket's "from" address. A real system would need to verify it.
- Claude Code worked all four runs in one session and had seen the policy handbook, so later runs weren't independent. Eight tickets is also a small test.

## Run it

Needs Node.js 18 or later. There is nothing to install and no API key.

```
node --test tests/guardrails.test.js
```

The 11 tests check that honest requests go through and risky ones are blocked, without recording any refunds. Open `console/index.html` in a browser to see each run, ticket by ticket.

## Credits

Built for the Handshake mission *Agent Guardrails: Build a Support Agent That Handles Refunds Safely*. The mission's starter supplied the tools, tickets, scorer and console. The guardrails, tests and rewritten playbook were added here, with help from Claude Code. All people, orders and emails are made up.
