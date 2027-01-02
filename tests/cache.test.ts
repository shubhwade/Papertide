import { beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { cached, clearCache } from "@/lib/cache";

beforeEach(clearCache);

test("requests that arrive during a load share it", async () => {
  const load = mock.fn(async () => {
    await new Promise((resolve) => setImmediate(resolve));
    return 42;
  });
  assert.deepEqual(await Promise.all([1, 2, 3].map(() => cached("a", 1000, load))), [42, 42, 42]);
  assert.equal(load.mock.callCount(), 1);
});

test("a value is kept for its time and then loaded again", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  let loads = 0;
  const read = () => cached("b", 1000, async () => ++loads);
  assert.equal(await read(), 1);
  t.mock.timers.setTime(999);
  assert.equal(await read(), 1);
  t.mock.timers.setTime(1000);
  assert.equal(await read(), 2);
});

test("a failed load is not kept", async () => {
  await assert.rejects(cached("c", 1000, async () => { throw new Error("down"); }), /down/);
  assert.equal(await cached("c", 1000, async () => "up"), "up");
});
