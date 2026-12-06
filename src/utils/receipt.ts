export function extractReceipt(html: string): {
  description?: string;
  amountCents?: number;
} {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc
    .querySelectorAll("script, style, noscript")
    .forEach((element) => element.remove());
  const text = (doc.body?.textContent ?? "").replace(/\s+/g, " ");
  const patterns = [
    /valor\s+a\s+pagar\s*[:\-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i,
    /valor\s+total(?:\s+da\s+nota)?(?:\s+R\$)?\s*[:\-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i,
    /total\s+(?:da\s+nota|a\s+pagar)\s*[:\-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i,
  ];
  // Adjacent elements often have no whitespace in textContent; add a separator for each element.
  const separated = Array.from(doc.body?.querySelectorAll("*") ?? [])
    .filter((el) => !el.children.length)
    .map((el) => el.textContent?.trim() ?? "")
    .join(" ");
  const value = patterns
    .map((pattern) => separated.match(pattern)?.[1] ?? text.match(pattern)?.[1])
    .find(Boolean);
  const amount = value
    ? Math.round(Number(value.replace(/\./g, "").replace(",", ".")) * 100)
    : undefined;
  const description =
    doc.querySelector("#u20, .txtTopo")?.textContent?.trim().slice(0, 160) ||
    undefined;
  return {
    description,
    amountCents:
      amount && Number.isSafeInteger(amount) && amount <= 1000000000
        ? amount
        : undefined,
  };
}
