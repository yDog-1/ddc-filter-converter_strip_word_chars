import { BaseFilter } from "jsr:@shougo/ddc-vim@~10.0.0/filter";
import type { Item } from "jsr:@shougo/ddc-vim@~10.0.0/types";

type Params = {
  patterns: string[];
};

export class Filter extends BaseFilter<Params> {
  override filter(args: {
    filterParams: Params;
    items: Item[];
  }): Promise<Item[]> {
    const regexes = args.filterParams.patterns
      .map((pattern) => parsePattern(pattern))
      .filter((regex): regex is RegExp => regex !== null);

    for (const item of args.items) {
      item.word = applyRegexes(item.word, regexes);
      sanitizeLspItem(item, regexes);
    }

    return Promise.resolve(args.items);
  }

  override params(): Params {
    return {
      patterns: [],
    };
  }
}

function parsePattern(pattern: string): RegExp | null {
  try {
    return new RegExp(pattern, "g");
  } catch (_) {
    return null;
  }
}

function applyRegexes(text: string, regexes: RegExp[]): string {
  for (const regex of regexes) {
    text = text.replace(regex, "");
  }
  return text;
}

function sanitizeLspItem(item: Item, regexes: RegExp[]): void {
  if (!isRecord(item.user_data)) {
    return;
  }

  const lspitemValue = item.user_data["lspitem"];
  if (typeof lspitemValue !== "string") {
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(lspitemValue);
  } catch (_) {
    return;
  }

  if (!isRecord(parsed)) {
    return;
  }

  sanitizeLspItemObject(parsed, regexes);
  item.user_data["lspitem"] = JSON.stringify(parsed);
}

function sanitizeLspItemObject(
  lspitem: Record<string, unknown>,
  regexes: RegExp[],
): void {
  sanitizeRecordStringField(lspitem, "insertText", regexes);
  sanitizeRecordStringField(lspitem, "textEditText", regexes);

  const textEditValue = lspitem["textEdit"];
  if (isRecord(textEditValue)) {
    sanitizeRecordStringField(textEditValue, "newText", regexes);
  }

  const additionalTextEditsValue = lspitem["additionalTextEdits"];
  if (Array.isArray(additionalTextEditsValue)) {
    for (const additionalTextEditValue of additionalTextEditsValue) {
      if (!isRecord(additionalTextEditValue)) {
        continue;
      }
      sanitizeRecordStringField(additionalTextEditValue, "newText", regexes);
    }
  }
}

function sanitizeRecordStringField(
  value: Record<string, unknown>,
  key: string,
  regexes: RegExp[],
): void {
  const fieldValue = value[key];
  if (typeof fieldValue !== "string") {
    return;
  }
  value[key] = applyRegexes(fieldValue, regexes);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
