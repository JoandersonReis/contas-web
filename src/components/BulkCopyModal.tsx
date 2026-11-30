import { useState } from "react";
import { api, ApiError } from "../services/api";
import type { Folder } from "../types";
import { styles } from "./Editor.styles";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { Form } from "./ui/Form";

export function BulkCopyModal({
  folders,
  close,
  copiedFolder,
  complete,
  handleError,
}: {
  folders: Folder[];
  close: (count: number, destination: string) => void;
  copiedFolder: (id: string) => void;
  complete: (month: string, count: number) => void;
  handleError: (error: unknown) => void;
}) {
  const [original] = useState(folders);
  const [pending, setPending] = useState(folders);
  const [month, setMonth] = useState("");
  const [done, setDone] = useState(0);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [busy, setBusy] = useState(false);
  function dismiss() {
    if (!busy) close(done, month);
  }
  return (
    <Modal title="Copiar pastas" close={dismiss}>
      <Form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
            setError("Informe um mês válido.");
            return;
          }
          if (original.some((folder) => folder.date.slice(0, 7) === month)) {
            setError("Escolha um mês diferente do mês original.");
            return;
          }
          setBusy(true);
          setError("");
          let completed = done;
          for (let index = 0; index < pending.length; index++) {
            const folder = pending[index];
            try {
              await api("/folders", "POST", {
                name: folder.name,
                budgetCents: folder.budgetCents,
                date: `${month}-01`,
              });
              completed++;
              setDone(completed);
              setPending(pending.slice(index + 1));
              copiedFolder(folder.id);
            } catch (e) {
              if (e instanceof ApiError && e.status === 401) {
                handleError(e);
                setBusy(false);
                return;
              }
              if (
                !(e instanceof ApiError) ||
                e.status === 0 ||
                e.status >= 500
              ) {
                setUncertain(true);
                setError(
                  `Não foi possível confirmar a cópia de “${folder.name}”. Confira o mês de destino antes de tentar novamente.`,
                );
              } else {
                setError(
                  `Não foi possível copiar “${folder.name}”. ${(e as Error).message}`,
                );
              }
              setBusy(false);
              return;
            }
          }
          setBusy(false);
          complete(month, completed);
        }}
      >
        <p className={styles["modal-copy"]}>
          As {original.length} pastas selecionadas serão copiadas com nome e
          valor previsto, sem lançamentos. A data das cópias será o primeiro dia
          do mês escolhido.
        </p>
        <label>
          Mês de destino
          <input
            autoFocus
            required
            type="month"
            value={month}
            disabled={done > 0 || busy || uncertain}
            onChange={(event) => {
              setMonth(event.target.value);
              setError("");
            }}
          />
        </label>
        {done > 0 && (
          <p className="mb-3 text-[12px] text-muted" role="status">
            {done} de {original.length} pastas copiadas.
          </p>
        )}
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
            onClick={dismiss}
          >
            {uncertain ? "Fechar" : "Cancelar"}
          </Button>
          {!uncertain && (
            <Button type="submit" disabled={busy}>
              {busy ? "Copiando…" : done ? "Copiar restantes" : "Copiar pastas"}
            </Button>
          )}
        </div>
      </Form>
    </Modal>
  );
}
