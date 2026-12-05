import { describe, expect, it } from "vitest";

import {
  DELETE as apiDelete,
  GET as apiGet,
} from "@/app/api/[[...path]]/route";
import {
  GET as registryGet,
  POST as registryPost,
} from "@/app/r/[[...path]]/route";

describe("JSON error routes", () => {
  it.each([
    ["GET", registryGet],
    ["POST", registryPost],
  ])(
    "returns a JSON 404 for %s on a missing registry item",
    async (_, handler) => {
      const response = handler(
        new Request("https://diceui.com/r/styles/base-nova/missing.json"),
      );

      expect(response.status).toBe(404);
      expect(response.headers.get("content-type")).toContain(
        "application/json",
      );
      expect(await response.json()).toEqual({
        error: "not_found",
        message: expect.stringMatching(
          /^No registry item at \/r\/styles\/base-nova\/missing\.json\. .*\/r\/index\.json/,
        ),
      });
    },
  );

  it.each([
    ["GET", apiGet],
    ["DELETE", apiDelete],
  ])(
    "returns a JSON 404 for %s on an unknown API route",
    async (_, handler) => {
      const response = handler(new Request("https://diceui.com/api/missing"));

      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: "not_found",
        message: expect.stringContaining("No API route at /api/missing."),
      });
    },
  );
});
