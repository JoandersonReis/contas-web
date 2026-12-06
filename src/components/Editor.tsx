import { useState } from "react";
import { styles } from "./Editor.styles";
import { Button } from "./ui/Button";
import { Form } from "./ui/Form";

import type { Entry, EntryItem, Folder } from "../types";
import { itemLabel, money, today } from "../utils/format";
import { Modal } from "./Modal";
export function Editor({
  modal,
  close,
  save,
}: {
  modal: {
    kind: "folder" | "entry";
    folder?: Folder;
    entry?: Entry;
    initialEntry?: {
      description?: string;
      amountCents?: number;
      date?: string;
      items?: EntryItem[];
    };
  };
  close: () => void;
  save: (data: unknown) => Promise<void>;
}) {
  const folder = modal.kind === "folder";
  const [name, setName] = useState(
    folder
      ? (modal.folder?.name ?? "")
      : (modal.entry?.description ?? modal.initialEntry?.description ?? ""),
  );
  const [amount, setAmount] = useState(
    ((folder
      ? modal.folder?.budgetCents
      : (modal.entry?.amountCents ?? modal.initialEntry?.amountCents)) ?? 0)
      ? (
          (folder
            ? modal.folder?.budgetCents
            : (modal.entry?.amountCents ?? modal.initialEntry?.amountCents))! /
          100
        ).toFixed(2)
      : "",
  );
  const [items, setItems] = useState<EntryItem[]>(
    modal.entry?.items ?? modal.initialEntry?.items ?? [],
  );
  const total = items.reduce((sum, item) => sum + item.amountCents, 0);
  const [date, setDate] = useState(
      (folder ? modal.folder?.date : (modal.entry?.date ?? modal.initialEntry?.date)) ?? today(),
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Modal
      title={`${(folder ? modal.folder : modal.entry) ? "Editar" : folder ? "Nova" : "Novo"} ${folder ? "pasta" : "lançamento"}`}
      close={() => !busy && close()}
    >
      <Form
        onSubmit={async (e) => {
          e.preventDefault();
          const cents = items.length
            ? total
            : Math.round(Number(amount.replace(",", ".")) * 100);
          if (!Number.isSafeInteger(cents) || cents < 1 || cents > 1000000000) {
            setError("Informe um valor entre R$ 0,01 e R$ 10.000.000,00.");
            return;
          }
          setBusy(true);
          setError("");
          try {
            await save(
              folder
                ? { name: name.trim(), budgetCents: cents, date }
                : { description: name.trim(), amountCents: cents, date, items },
            );
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <p className={styles["modal-copy"]}>
          {folder
            ? "Dê um nome à sua conta e defina quanto pretende gastar."
            : `Adicione um gasto à pasta ${modal.folder?.name}.`}
        </p>
        <label>
          {folder ? "Nome da pasta" : "Descrição"}
          <input
            autoFocus
            required
            maxLength={folder ? 80 : 160}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={folder ? "Ex.: Mercado" : "Ex.: Compra da semana"}
          />
        </label>
        <label>
          {folder ? "Valor previsto (R$)" : "Valor do gasto (R$)"}
          <input
            required
            type="number"
            min="0.01"
            max="10000000"
            step="0.01"
            inputMode="decimal"
            disabled={!folder && items.length > 0}
            value={!folder && items.length ? (total / 100).toFixed(2) : amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
          />
        </label>

        {!folder && items.length > 0 && (
          <details className="rounded-xl border border-border p-3 text-sm mb-2">
            <summary className="cursor-pointer font-semibold">
              Itens da nota ({items.length})
            </summary>
            <ul className="mt-3 space-y-2">
              {items.map((item, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="min-w-0 break-words">{itemLabel(item.name, item.quantity)}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {money(item.amountCents)}
                    <button
                      type="button"
                      aria-label={`Remover ${item.name}`}
                      onClick={() => {
                        const remaining = items.filter((_, i) => i !== index);
                        setItems(remaining);
                        if (!remaining.length) setAmount("");
                      }}
                      className="text-danger underline"
                    >
                      Remover
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <label>
          {folder ? "Data da pasta" : "Data do gasto"}
          <input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>

        {error && (
          <p className={styles["error"]} role="alert">
            {error}
          </p>
        )}
        <div className={styles["form-actions"]}>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={close}
          >
            Cancelar
          </Button>
          <Button variant="primary" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
