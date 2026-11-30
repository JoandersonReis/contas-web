import { useState } from "react";
import { api, ApiError } from "../services/api";
import type { Folder } from "../types";
import { styles } from "./Editor.styles";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { Form } from "./ui/Form";

export function CopyFolderModal({
  folder,
  close,
  copied,
  handleError,
}: {
  folder: Folder;
  close: () => void;
  copied: (month: string) => void;
  handleError: (error: unknown) => void;
}) {
  const [month, setMonth] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <Modal
      title="Copiar pasta"
      close={() => {
        if (!busy) close();
      }}
    >
      <Form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
            setError("Informe um mês válido.");
            return;
          }
          if (month === folder.date.slice(0, 7)) {
            setError("Escolha um mês diferente do mês original.");
            return;
          }
          setBusy(true);
          setError("");
          try {
            await api("/folders", "POST", {
              name: folder.name,
              budgetCents: folder.budgetCents,
              date: `${month}-01`,
            });
            copied(month);
          } catch (e) {
            if (e instanceof ApiError && e.status === 401) handleError(e);
            else setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <p className={styles["modal-copy"]}>
          A cópia de “{folder.name}” manterá o nome e o valor previsto, sem os
          lançamentos. A data da nova pasta será o primeiro dia do mês
          escolhido.
        </p>
        <label>
          Mês de destino
          <input
            autoFocus
            required
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setError("");
            }}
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
          <Button type="submit" disabled={busy}>
            {busy ? "Copiando…" : "Copiar pasta"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
