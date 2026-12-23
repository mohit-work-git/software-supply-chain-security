import { parseJsonObject } from "./parse-json-object";

export async function readJsonFileText(file: File): Promise<string> {
  const text = await file.text();
  parseJsonObject(text);
  return text;
}
