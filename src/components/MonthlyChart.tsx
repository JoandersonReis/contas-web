import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../services/api";
import type { Folder } from "../types";
import { money } from "../utils/format";

type Point = {
  month: string;
  label: string;
  previsto: number;
  lancado: number;
};

function monthsEndingAt(month: string) {
  const [year, number] = month.split("-").map(Number);
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(year, number - 1 - (11 - index), 1));
    return {
      month: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("pt-BR", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      })
        .format(date)
        .replace(".", ""),
    };
  });
}

function totals(folders: Folder[]) {
  return folders.reduce(
    (total, folder) => ({
      previsto: total.previsto + folder.budgetCents,
      lancado: total.lancado + folder.spentCents,
    }),
    { previsto: 0, lancado: 0 },
  );
}

export function MonthlyChart({
  month,
  folders,
  loading,
}: {
  month: string;
  folders: Folder[];
  loading: boolean;
}) {
  const [history, setHistory] = useState<{
    month: string;
    points: Point[];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setHistory(null);
    setFailed(false);
    const months = monthsEndingAt(month).slice(0, -1);
    Promise.all(
      months.map(async (item) => ({
        ...item,
        ...totals(
          await api<Folder[]>(
            `/folders?month=${encodeURIComponent(item.month)}`,
          ),
        ),
      })),
    )
      .then((points) => {
        if (active) setHistory({ month, points });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [month, attempt]);

  const current = monthsEndingAt(month)[11];
  const points =
    history?.month === month
      ? [...history.points, { ...current, ...totals(folders) }]
      : [];
  return (
    <section
      className="mt-[29px] rounded-[20px] border border-border bg-glass p-5 sm:p-6"
      aria-labelledby="monthly-chart-title"
    >
      <h2 id="monthly-chart-title" className="text-[17px] font-semibold">
        Evolução mensal
      </h2>
      <p className="mt-1 text-[12px] leading-[1.7] text-muted">
        Valor previsto e total lançado nas pastas dos últimos 12 meses.
      </p>
      {failed ? (
        <p className="py-12 text-center text-[12px] text-muted" role="alert">
          Não foi possível carregar o histórico.{" "}
          <button
            className="text-brand underline"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Tentar novamente
          </button>
        </p>
      ) : loading || !points.length ? (
        <p className="py-12 text-center text-[12px] text-muted" role="status">
          Carregando histórico…
        </p>
      ) : (
        <div
          className="mt-5 h-[280px] w-full"
          role="img"
          aria-label="Gráfico de linhas comparando o valor previsto e o total lançado nos últimos 12 meses"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={points}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={75}
                tickFormatter={(value: number) =>
                  (value / 100).toLocaleString("pt-BR", {
                    notation: "compact",
                    style: "currency",
                    currency: "BRL",
                  })
                }
              />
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
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
              <Line
                type="monotone"
                dataKey="previsto"
                name="Valor previsto"
                stroke="var(--brand)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="lancado"
                name="Total lançado"
                stroke="var(--cyan)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
