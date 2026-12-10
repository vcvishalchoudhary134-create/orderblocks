import type { Row } from "@/lib/feed";
import { percent } from "@/lib/format";

export default function Sectors({ rows }: { rows: Row[] }) {
  const groups = Object.entries(Object.groupBy(rows, (r) => r.sector))
    .map(([name, list = []]) => ({
      name,
      count: list.length,
      up: list.filter((r) => r.fromOpen > 0).length,
      average: list.reduce((sum, r) => sum + r.fromOpen, 0) / list.length,
    }))
    .sort((a, b) => b.average - a.average);
  const max = Math.max(0.01, ...groups.map((g) => Math.abs(g.average)));

  const half = Math.ceil(groups.length / 2);

  return (
    <div className="grid gap-x-10 lg:grid-cols-2">
      {[groups.slice(0, half), groups.slice(half)].map((part, i) => (
        <table key={i} className="w-full self-start text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="py-1 font-normal">Sector</th>
              <th className="font-normal"><span className="sr-only">Average move, as a bar</span></th>
              <th className="text-right font-normal">Average</th>
              <th className="text-right font-normal">Stocks up</th>
            </tr>
          </thead>
          <tbody>
            {part.map((g) => (
              <tr key={g.name} className="border-t border-line">
                <td className="whitespace-nowrap py-1 pr-3">{g.name}</td>
                <td className="w-1/2">
                  <div className="relative h-2">
                    <div
                      className={`absolute h-2 ${g.average < 0 ? "right-1/2 rounded-l-sm bg-bear" : "left-1/2 rounded-r-sm bg-bull"}`}
                      style={{ width: `${(Math.abs(g.average) / max) * 50}%` }}
                    />
                  </div>
                </td>
                <td className="text-right">{percent(g.average)}</td>
                <td className="text-right text-muted">{g.up} of {g.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}
