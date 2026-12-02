import { it, expect } from "vitest";
import { pushEndpoint, voteResult } from "../../src/modules/community/model";
it("calcula mayorías exactas con base explícita y sin coeficientes de expensas", () => {
  expect(voteResult("50", "100", "100", "100", "TOTAL", "50", true)).toBe(
    false,
  );
  expect(
    voteResult("50.000001", "100", "100", "100", "TOTAL", "50", true),
  ).toBe(true);
  expect(voteResult("50", "50", "100", "100", "CAST", "50", true)).toBe(true);
  expect(voteResult("50", "50", "100", "100", "TOTAL", "50", false)).toBe(true);
  expect(voteResult("0", "0", "0", "100", "CAST", "50", false)).toBe(false);
});
it("impide endpoints push internos o con credenciales", () => {
  expect(pushEndpoint("https://fcm.googleapis.com/fcm/send/demo")).toBe(true);
  expect(pushEndpoint("https://127.0.0.1/private")).toBe(false);
  expect(pushEndpoint("https://fcm.googleapis.com.evil.invalid/send")).toBe(
    false,
  );
  expect(pushEndpoint("https://user:pass@fcm.googleapis.com/send")).toBe(false);
  expect(pushEndpoint("http://fcm.googleapis.com/send")).toBe(false);
});
