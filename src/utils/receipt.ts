import type { EntryItem } from "../types";

export function extractReceipt(html: string): {
  description?: string;
  amountCents?: number;
  date?: string;
  items: EntryItem[];
} {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc
    .querySelectorAll("script, style, noscript")
    .forEach((element) => element.remove());
  const text = (doc.body?.textContent ?? "").replace(/\s+/g, " ");
  const patterns = [
    /valor\s+a\s+pagar\s*[:\-]?\s*(?:R\$\s*)?[:\-]?\s*([\d.]+,\d{2})/i,
    /valor\s+total(?:\s+da\s+nota(?:\s+fiscal)?)?(?:\s+R\$)?\s*[:\-]?\s*(?:R\$\s*)?[:\-]?\s*([\d.]+,\d{2})/i,
    /total\s+(?:da\s+nota|a\s+pagar)\s*[:\-]?\s*(?:R\$\s*)?[:\-]?\s*([\d.]+,\d{2})/i,
  ];
  // Adjacent elements often have no whitespace in textContent; add a separator for each element.
  const separated = Array.from(doc.body?.querySelectorAll("*") ?? [])
    .filter((el) => !el.children.length)
    .map((el) => el.textContent?.trim() ?? "")
    .join(" ");
  const dateMatch =
    separated.match(
      /\b(?:data\s+(?:de\s+)?emiss[aã]o|emiss[aã]o)\s*[:\-]?\s*(\d{2})\/(\d{2})\/(\d{4})\b/i,
    ) ??
    text.match(
      /\b(?:data\s+(?:de\s+)?emiss[aã]o|emiss[aã]o)\s*[:\-]?\s*(\d{2})\/(\d{2})\/(\d{4})\b/i,
    );
  let date: string | undefined;
  if (dateMatch) {
    const [, day, month, year] = dateMatch;
    const parsed = new Date(`${year}-${month}-${day}T12:00:00Z`);
    if (
      year !== "0000" &&
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === `${year}-${month}-${day}`
    )
      date = `${year}-${month}-${day}`;
  }
  const totalLine = Array.from(
    doc.querySelectorAll("div.linhaTotal, div#linhaTotal"),
  ).find((line) =>
    /valor\s+(?:a\s+pagar|total)/i.test(
      line.querySelector("label")?.textContent ?? "",
    ),
  );
  const receiptValue = totalLine
    ?.querySelector("span.totalNumb")
    ?.textContent?.trim();
  const bahiaValue = doc
    .querySelectorAll("#NFe .col-6")[0]
    ?.querySelectorAll("span")[5]
    ?.textContent?.trim();
  const value =
    (/^[\d.]+,\d{2}$/.test(receiptValue ?? "") ? receiptValue : undefined) ??
    (/^[\d.]+,\d{2}$/.test(bahiaValue ?? "") ? bahiaValue : undefined) ??
    patterns
      .map(
        (pattern) => separated.match(pattern)?.[1] ?? text.match(pattern)?.[1],
      )
      .find(Boolean);
  const amount = value
    ? Math.round(Number(value.replace(/\./g, "").replace(",", ".")) * 100)
    : undefined;
  const issuerSpans = doc
    .querySelectorAll("#Emitente .col-2")[0]
    ?.querySelectorAll("span");
  const nfeIssuer = Array.from(doc.querySelectorAll("#NFe label"))
    .find(
      (label) =>
        /nome\s*\/\s*raz[aã]o social/i.test(label.textContent ?? "") &&
        !!label.parentElement?.parentElement?.querySelector(
          ".fixo-nfe-cpf-cnpj",
        ),
    )
    ?.parentElement?.querySelector("span")
    ?.textContent?.trim();
  const description =
    (
      doc.querySelector("#u20, .txtTopo")?.textContent?.trim() ||
      nfeIssuer ||
      issuerSpans?.[1]?.textContent?.trim() ||
      issuerSpans?.[0]?.textContent?.trim()
    )?.slice(0, 160) || undefined;
  const rows = Array.from(doc.querySelectorAll("[id]")).filter((row) =>
    /^Item\s*\+\s*\d+$/i.test(row.id),
  );
  const items = rows.map((row) => {
    const name = row.querySelector(".txtTit")?.textContent?.trim();
    const price = row.querySelector(".valor")?.textContent?.trim();
    if (!name || name.length > 160 || !price || !/^[\d.]+,\d{2}$/.test(price))
      throw new Error("Não foi possível ler todos os itens da nota.");
    const amountCents = Math.round(
      Number(price.replace(/\./g, "").replace(",", ".")) * 100,
    );
    if (
      !Number.isSafeInteger(amountCents) ||
      amountCents < 0 ||
      amountCents > 1000000000
    )
      throw new Error("Não foi possível ler o valor de um item.");
    const quantityText = row
      .querySelector(".Rqtd")
      ?.textContent?.replace(/^\s*qtde\.?\s*:?\s*/i, "")
      .trim();
    let quantity = 1;
    if (quantityText) {
      if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,6})?$/.test(quantityText))
        throw new Error("Não foi possível ler a quantidade de um item.");
      quantity = Number(quantityText.replace(/\./g, "").replace(",", "."));
      if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000000)
        throw new Error("Não foi possível ler a quantidade de um item.");
    }
    return { name, amountCents, quantity };
  });
  return {
    items,
    description,
    date,
    amountCents:
      amount && Number.isSafeInteger(amount) && amount <= 1000000000
        ? amount
        : undefined,
  };
}
