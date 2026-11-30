import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { api } from "../services/api";
import type { Folder } from "../types";
import { money } from "../utils/format";

const colors = [
  "#7950df",
  "#247c91",
  "#d58a2e",
  "#c45291",
  "#54895d",
  "#5275c7",
  "#c45d60",
  "#8b6caa",
];

type History = { month: string; folders: Folder[] };

export function FolderPieChart({
  month,
  folders,
  loading,
}: {
  month: string;
  folders: Folder[];
  loading: boolean;
}) {
  const [selectedMonth, setSelectedMonth] = useState(month);
  const [history, setHistory] = useState<History | null>(null);
  const [failedMonth, setFailedMonth] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (selectedMonth === month) return;
    let active = true;
    setHistory(null);
    setFailedMonth("");
    api<Folder[]>(`/folders?month=${encodeURIComponent(selectedMonth)}`)
      .then((result) => {
        if (active) setHistory({ month: selectedMonth, folders: result });
      })
      .catch(() => {
        if (active) setFailedMonth(selectedMonth);
      });
    return () => {
      active = false;
    };
  }, [selectedMonth, month, attempt]);

  const isCurrent = selectedMonth === month;
  const data = (
    isCurrent
      ? folders
      : history?.month === selectedMonth
        ? history.folders
        : []
  )
    .filter((folder) => folder.spentCents > 0)
    .map((folder, index) => ({
      id: folder.id,
      name: folder.name,
      value: folder.spentCents,
      color: colors[index % colors.length],
    }));
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const waiting = isCurrent
    ? loading
    : history?.month !== selectedMonth && failedMonth !== selectedMonth;

  return (
    <section
      className="mt-[29px] rounded-[20px] border border-border bg-glass p-5 sm:p-6"
      aria-labelledby="folder-pie-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="folder-pie-title" className="text-[17px] font-semibold">
            Gastos por pasta
          </h2>
          <p className="mt-1 text-[12px] leading-[1.7] text-muted">
            Distribuição dos valores lançados no mês.
          </p>
        </div>
        <label className="flex items-center gap-2 rounded-[12px] border border-border bg-input px-[13px] py-[10px] text-[12px] text-muted focus-within:border-brand">
          <span className="sr-only">Mês dos gastos por pasta</span>
          <input
            aria-label="Mês dos gastos por pasta"
            className="bg-transparent text-text outline-0"
            type="month"
            required
            value={selectedMonth}
            onChange={(event) => {
              if (event.target.value) setSelectedMonth(event.target.value);
            }}
          />
        </label>
      </div>
      {waiting ? (
        <p className="py-12 text-center text-[12px] text-muted" role="status">
          Carregando gastos…
        </p>
      ) : !isCurrent && failedMonth === selectedMonth ? (
        <p className="py-12 text-center text-[12px] text-muted" role="alert">
          Não foi possível carregar os gastos.{" "}
          <button
            className="text-brand underline"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Tentar novamente
          </button>
        </p>
      ) : !total ? (
        <p className="py-12 text-center text-[12px] text-muted">
          Nenhum valor lançado neste mês.
        </p>
      ) : (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-5">
          <div
            className="h-[260px] w-full max-w-[320px]"
            role="img"
            aria-label={`Gráfico de gastos por pasta. Total lançado: ${money(total)}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius="90%"
                  stroke="var(--surface)"
                  strokeWidth={2}
                >
                  {data.map((item) => (
                    <Cell key={item.id} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => money(Number(value))}
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--text)",
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="min-w-[220px] flex-1 max-w-[420px]">
            <p className="text-[12px] text-muted">Total lançado</p>
            <p className="mt-1 text-[20px] font-semibold">{money(total)}</p>
            <ul className="mt-4 space-y-3">
              {data.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2 text-[12px]"
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: item.color }}
                  />
                  <span className="min-w-0 flex-1 break-words">
                    {item.name}
                  </span>
                  <span className="shrink-0 text-muted">
                    {money(item.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
