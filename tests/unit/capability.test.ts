import { expect, test } from "vitest";
import { laneCount } from "@/lib/mograph/capability";

test("one render lane per CPU thread minus two, from 1 to 16, fewer when memory is small", () => {
  expect(laneCount({ hardwareConcurrency: 2 })).toBe(1);
  expect(laneCount({ hardwareConcurrency: 10 })).toBe(8);
  expect(laneCount({ hardwareConcurrency: 22, deviceMemory: 8 })).toBe(16);
  expect(laneCount({ hardwareConcurrency: 22, deviceMemory: 4 })).toBe(4);
  expect(laneCount({ hardwareConcurrency: 4, deviceMemory: 4 })).toBe(2);
  expect(laneCount({})).toBe(2); // browser tells nothing
});
