import { useState } from "react";
import { BulkCopyModal } from "../components/BulkCopyModal";
import { Button } from "../components/ui/Button";
import { FolderCard } from "../components/FolderCard";
import { FolderPieChart } from "../components/FolderPieChart";
import { MonthlyChart } from "../components/MonthlyChart";
import { styles } from "./DashboardPage.styles";

import { Copy, Leaf, Plus, Search } from "lucide-react";

import { Empty } from "../components/Empty";
import { useAccounts } from "../contexts/AccountsContext";
export function DashboardPage() {
  const {
    folders,
    month,
    setMonth,
    search,
    setSearch,
    filtered,
    loading,
    setSelected,
    setModal,
    setNotice,
    handleError,
  } = useAccounts();
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copying, setCopying] = useState(false);
  const selectedFolders = folders.filter((folder) =>
    selectedIds.includes(folder.id),
  );

  return (
    <>
      <div className={styles["section-heading"]}>
        <div>
          <h2>
            Minhas pastas
            <span className={styles["count"]}>{folders.length}</span>
            {folders.length > 0 && !loading && !selecting && (
              <Button
                type="button"
                className="!min-h-0 !p-2"
                aria-label="Selecionar pastas para copiar"
                title="Selecionar pastas para copiar"
                onClick={() => setSelecting(true)}
              >
                <Copy size={16} />
              </Button>
            )}
          </h2>
          <p>Agrupe seus gastos e acompanhe cada conta.</p>
        </div>

        <div className="flex gap-2 max-[760px]:w-full max-[760px]:flex-wrap">
          <label className={styles["search"]}>
            <span className="sr-only">Filtrar por mês</span>
            <input
              aria-label="Filtrar por mês"
              type="month"
              required
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setSelectedIds([]);
                  setSelecting(false);
                }
              }}
            />
          </label>

          <label className={styles["search"]}>
            <Search size={18} />
            <input
              aria-label="Buscar pasta"
              placeholder="Buscar pasta…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
      </div>
      {folders.length > 0 && !loading && selecting && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <>
            <Button
              variant="secondary"
              onClick={() =>
                setSelectedIds((ids) => [
                  ...new Set([...ids, ...filtered.map((folder) => folder.id)]),
                ])
              }
            >
              Selecionar pastas visíveis
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setSelecting(false);
                setSelectedIds([]);
              }}
            >
              Cancelar seleção
            </Button>
            <span className="text-[12px] text-muted" role="status">
              {selectedFolders.length} selecionada(s)
            </span>
            <Button
              disabled={!selectedFolders.length}
              onClick={() => setCopying(true)}
            >
              Copiar selecionadas
            </Button>
          </>
        </div>
      )}
      {copying && (
        <BulkCopyModal
          folders={selectedFolders}
          handleError={handleError}
          copiedFolder={(id) =>
            setSelectedIds((ids) => ids.filter((item) => item !== id))
          }
          close={(count, destination) => {
            setCopying(false);
            if (count)
              setNotice(`${count} pasta(s) copiada(s) para ${destination}.`);
          }}
          complete={(destination, count) => {
            setCopying(false);
            setSelecting(false);
            setSelectedIds([]);
            setNotice(`${count} pasta(s) copiada(s) com sucesso.`);
            setMonth(destination);
          }}
        />
      )}
      {loading ? (
        <div className={styles["empty"]} role="status">
          Carregando suas contas…
        </div>
      ) : filtered.length ? (
        <div className={styles["folder-grid"]}>
          {filtered.map((folder, index) => (
            <FolderCard
              key={folder.id}
              folder={folder}
              index={index}
              selected={selecting ? selectedIds.includes(folder.id) : undefined}
              onOpen={() =>
                selecting
                  ? setSelectedIds((ids) =>
                      ids.includes(folder.id)
                        ? ids.filter((id) => id !== folder.id)
                        : [...ids, folder.id],
                    )
                  : setSelected(folder.id)
              }
            />
          ))}
          {!selecting && (
            <button
              className={styles["add-card"]}
              onClick={() => setModal({ kind: "folder" })}
            >
              <span>
                <Plus size={24} />
              </span>
              <strong>Criar uma nova pasta</strong>
              <p>Um lugar para cada conta</p>
            </button>
          )}
        </div>
      ) : (
        <Empty
          title={
            search
              ? "Nenhuma pasta encontrada"
              : "Vamos organizar sua primeira conta?"
          }
          text={
            search
              ? "Experimente buscar por outro nome."
              : "Crie uma pasta como “Mercado”, defina R$ 600 e registre suas compras aos poucos."
          }
          action={search ? "Limpar busca" : "Criar minha primeira pasta"}
          onClick={() =>
            search ? setSearch("") : setModal({ kind: "folder" })
          }
        />
      )}
      <MonthlyChart month={month} folders={folders} loading={loading} />
      <FolderPieChart month={month} folders={folders} loading={loading} />
      <div className={styles["tip"]}>
        <span>
          <Leaf size={20} />
        </span>
        <p>
          <strong>Pequenos registros, grandes mudanças.</strong> Registre seus
          gastos ao longo do dia e veja seu planejamento ganhar forma.
        </p>
      </div>
    </>
  );
}
