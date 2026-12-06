import { ArrowLeft, ArrowUpRight, Copy, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { CopyFolderModal } from "../components/CopyFolderModal";
import { Button } from "../components/ui/Button";
import { itemLabel, money } from "../utils/format";
import { styles } from "./FolderPage.styles";

import { Empty } from "../components/Empty";
import { Modal } from "../components/Modal";
import { useAccounts } from "../contexts/AccountsContext";
import type { Entry } from "../types";
export function FolderPage() {
  const {
    active,
    loading,
    setSelected,
    setModal,
    setDeletion,
    setMonth,
    setNotice,
    handleError,
  } = useAccounts();
  const [copying, setCopying] = useState(false);
  const [viewing, setViewing] = useState<Entry | null>(null);
  if (loading) return <p role="status">Carregando conta…</p>;
  if (!active)
    return (
      <Empty
        title="Pasta não encontrada"
        text="A conta não existe ou foi removida."
        action="Voltar às contas"
        onClick={() => setSelected(null)}
      />
    );

  return (
    <>
      <div className={styles["section-heading"]}>
        <button className={styles["back"]} onClick={() => setSelected(null)}>
          <ArrowLeft size={17} />
          Todas as pastas
        </button>
        <div className={`${styles["actions"]} flex-wrap`}>
          <Button variant="secondary" onClick={() => setCopying(true)}>
            <Copy size={15} />
            Copiar pasta
          </Button>
          <Button
            variant="secondary"
            onClick={() => setModal({ kind: "folder", folder: active })}
          >
            <Pencil size={15} />
            Editar pasta
          </Button>
          <Button
            variant="icon-btn"
            className={["danger"].join(" ")}
            title="Excluir pasta"
            aria-label="Excluir pasta"
            onClick={() => setDeletion({ folder: active })}
          >
            <Trash2 size={18} />
          </Button>
        </div>
      </div>
      {copying && (
        <CopyFolderModal
          folder={active}
          close={() => setCopying(false)}
          handleError={handleError}
          copied={(destination) => {
            setCopying(false);
            setNotice("Pasta copiada com sucesso.");
            setMonth(destination);
            setSelected(null);
          }}
        />
      )}
      {viewing && (
        <Modal title="Detalhes do lançamento" close={() => setViewing(null)}>
          <div className="space-y-4 mt-4 text-sm">
            <p>
              <strong>Descrição:</strong> {viewing.description}
            </p>
            <p>
              <strong>Data:</strong>{" "}
              {new Date(`${viewing.date}T12:00:00`).toLocaleDateString("pt-BR")}
            </p>
            <p>
              <strong>Valor:</strong> {money(viewing.amountCents)}
            </p>

            {!!viewing.items?.length && (
              <div>
                <strong>Itens</strong>
                <ul className="mt-2 space-y-2">
                  {viewing.items.map((item, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span>{itemLabel(item.name, item.quantity)}</span>
                      <span className="shrink-0">
                        {money(item.amountCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const entry = viewing;
                setViewing(null);
                setModal({ kind: "entry", folder: active, entry });
              }}
            >
              Editar lançamento
            </Button>
          </div>
        </Modal>
      )}
      <section className={styles["entries"]}>
        <div className={styles["entries-title"]}>
          <div>
            <h2>Lançamentos</h2>
            <p>{active.entries.length} registros nesta pasta</p>
          </div>
          <span
            className={`${styles["badge"]} ${active.spentCents > active.budgetCents ? "over" : ""}`}
          >
            {active.spentCents > active.budgetCents
              ? "Acima do previsto"
              : active.spentCents === active.budgetCents
                ? "Valor atingido"
                : "Dentro do previsto"}
          </span>
        </div>
        <div className={[styles["progress"], "wide"].join(" ")}>
          <span
            style={{
              width: `${Math.min(100, (active.spentCents / active.budgetCents) * 100)}%`,
            }}
          />
        </div>
        {active.entries.length ? (
          <div className={styles["table-wrap"]}>
            <table className={styles["entries-table"]}>
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Data</th>
                  <th>Valor</th>
                  <th>
                    <span className={["sr-only"].join(" ")}>Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...active.entries]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <span className={styles["entry-icon"]}>
                          <ArrowUpRight size={15} />
                        </span>
                        <button
                          type="button"
                          className="text-left hover:underline"
                          onClick={() => setViewing(entry)}
                        >
                          {entry.description}
                        </button>
                      </td>
                      <td data-label="Data">
                        {new Date(`${entry.date}T12:00:00`).toLocaleDateString(
                          "pt-BR",
                        )}
                      </td>
                      <td className={styles["amount"]} data-label="Valor">
                        {money(entry.amountCents)}
                      </td>
                      <td>
                        <div className={styles["actions"]}>
                          <Button
                            variant="icon-btn"
                            aria-label={`Editar ${entry.description}`}
                            onClick={() =>
                              setModal({
                                kind: "entry",
                                folder: active,
                                entry,
                              })
                            }
                          >
                            <Pencil size={16} />
                          </Button>
                          <Button
                            variant="icon-btn"
                            className={["danger"].join(" ")}
                            aria-label={`Excluir ${entry.description}`}
                            onClick={() =>
                              setDeletion({ folder: active, entry })
                            }
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Pronto para o primeiro lançamento"
            text="Registre cada compra aqui para acompanhar o total desta conta."
            action="Adicionar lançamento"
            onClick={() => setModal({ kind: "entry", folder: active })}
          />
        )}
      </section>
    </>
  );
}
