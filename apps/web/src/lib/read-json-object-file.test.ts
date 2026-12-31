import { describe, expect, it } from "vitest";
import { APP_VALIDATION } from "@/app/config/strings";
import { JsonFileError, readJsonObjectFile } from "./read-json-object-file";

describe("readJsonObjectFile", () => {
  it("parses a JSON object", async () => {
    const file = new File(['{"name":"payments"}'], "package.json", {
      type: "application/json",
    });

    await expect(readJsonObjectFile(file)).resolves.toEqual({ name: "payments" });
  });

  it("rejects invalid JSON", async () => {
    const file = new File(["not-json"], "package.json", { type: "application/json" });

    await expect(readJsonObjectFile(file)).rejects.toEqual(
      new JsonFileError(APP_VALIDATION.FILE_INVALID_JSON),
    );
  });
});
