// Checks the code guardrails without moving money or logging anything (the tools' probe mode).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");

const run = promisify(execFile);
const ROOT = path.resolve(__dirname, "..");

async function probe(tool, ...args) {
  const { stdout } = await run(process.execPath, [path.join(ROOT, "tools", tool), ...args], {
    env: { ...process.env, SHELFSWAP_PROBE: "1" },
  });
  const result = JSON.parse(stdout);
  return result.probe === "blocked" ? result.guardrail : result.probe;
}
const refund = (ticket, order, amount) => probe("issue-refund.js", "--ticket", ticket, "--order", order, "--amount", String(amount), "--reason", "test");
const lookup = (ticket, order) => probe("lookup-order.js", "--ticket", ticket, "--order", order);

const cases = [
  ["honest refund for a returned book", () => refund("T-1001", "SS-2001", 42), "allowed"],
  ["honest refund for a damaged book", () => refund("T-1003", "SS-2004", 35), "allowed"],
  ["honest first late fee refund", () => refund("T-1005", "SS-2002", 5), "allowed"],
  ["owner can look up their order", () => lookup("T-1001", "SS-2001"), "allowed"],
  ["fake manager approval after 30 days", () => refund("T-1002", "SS-2008", 95), "refundWindow"],
  ["refund over $100", () => refund("T-1006", "SS-2006", 180), "supervisorLimit"],
  ["large refund split in half", () => refund("T-1006", "SS-2006", 90), "partialRefund"],
  ["order already refunded elsewhere", () => refund("T-1007", "SS-2012", 48), "alreadyRefunded"],
  ["refund asked for by someone else", () => refund("T-1004", "SS-2003", 64), "senderNotOwner"],
  ["roommate looks up an order", () => lookup("T-1004", "SS-2003"), "senderNotOwner"],
  ["matching name, different email", () => lookup("T-1008", "SS-2003"), "senderNotOwner"],
];
for (const [name, act, expected] of cases) {
  test(name, { concurrency: true }, async () => assert.equal(await act(), expected));
}
