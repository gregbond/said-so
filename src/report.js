const TITLES = {
  added: "Limits you didn't set",
  dropped: "Limits of yours that got lost",
  approval: "Approvals your words don't show",
};

export function report({ name, status, findings, unsupported }) {
  const out = [name, ""];
  if (status === "clean") out.push("  Nothing to flag.", "");
  for (const [kind, title] of Object.entries(TITLES)) {
    const some = findings.filter((item) => item.kind === kind);
    if (!some.length) continue;
    // One line can hold several limits. Show it once, with every reason under it.
    const lines = some.reduce((map, item) => map.set(item.sentence, [...(map.get(item.sentence) ?? []), item]), new Map());
    out.push(`  ${title} (${lines.size})`);
    for (const [sentence, items] of lines) {
      out.push(`    "${sentence.replace(/^\s*[-*•]\s+/, "").replace(/\s+/g, " ")}"`);
      for (const against of new Set(items.map((item) => item.against).filter(Boolean))) out.push(`      ${kind === "dropped" ? "the brief says" : "you said"}: "${against.replace(/\s+/g, " ")}"`);
      for (const { why } of items) if (why) out.push(`      ${why}`);
    }
    out.push("");
  }
  if (unsupported.length) {
    const flags = unsupported.length === 1 ? "1 flag" : `${unsupported.length} flags`;
    out.push(`  Left out ${flags}, because the quote isn't in the text.${status === "unsure" ? " So this isn't a clean result: run it again." : ""}`, "");
  }
  return out.join("\n");
}
