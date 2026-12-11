import { afterEach, expect, test, vi } from "vitest";
import { deliver, latest } from "./phone";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A server that loses the first `lost` requests, and keeps what it gets. */
function server(lost: number) {
  const got: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_: string, init: RequestInit) => {
      if (lost-- > 0) throw new TypeError("network");
      got.push(JSON.parse(String(init.body)));
      return new Response(null, { status: 204 });
    }),
  );
  return got;
}

test("a view lost on the way is sent again, and only the latest goes once the network is back", async () => {
  vi.useFakeTimers();
  const got = server(2);
  const show = latest("ABCD");
  show(() => ({ view: 1 }));
  show(() => ({ view: 2 }));
  show(() => ({ view: 3 }));
  await vi.runAllTimersAsync();
  expect(got).toEqual([{ view: 3 }]);
  show(() => ({ view: 4 }));
  await vi.runAllTimersAsync();
  expect(got).toEqual([{ view: 3 }, { view: 4 }]);
});

test("an answer lost on the way is sent again, and stops once the server turned it down", async () => {
  vi.useFakeTimers();
  const got = server(1);
  const sent = deliver("ABCD", { id: "a", says: 1 });
  await vi.runAllTimersAsync();
  expect(await sent).toBe(true);
  expect(got).toEqual([{ id: "a", says: 1 }]);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 403 })));
  const refused = deliver("ABCD", { id: "a", says: 1 });
  await vi.runAllTimersAsync();
  expect(await refused).toBe(true);
  expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
});
