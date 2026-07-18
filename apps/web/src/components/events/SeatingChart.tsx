'use client';

import { useCallback, useState } from 'react';
import type { SeatingChartDTO, SeatDTO } from '@ticketing/shared';

export function SeatingChart({
  chart,
  maxSeats,
  onSeatsSelected,
}: {
  chart: SeatingChartDTO;
  maxSeats: number;
  onSeatsSelected: (seatIds: string[]) => void;
}) {
  const [selectedSeats, setSelectedSeats] = useState<Set<string>>(new Set());
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, width: 760, height: 430 });

  const handleSeatClick = useCallback(
    (seat: SeatDTO) => {
      if (seat.status !== 'available') return;
      setSelectedSeats((current) => {
        const next = new Set(current);
        if (next.has(seat.id)) next.delete(seat.id);
        else if (next.size < maxSeats) next.add(seat.id);
        onSeatsSelected(Array.from(next));
        return next;
      });
    },
    [maxSeats, onSeatsSelected],
  );

  return (
    <div className="overflow-hidden rounded-lg border border-ink/10 bg-white">
      <div className="flex flex-wrap gap-4 border-b border-ink/10 bg-paper p-3 text-sm">
        <Legend color="bg-moss" label="Available" />
        <Legend color="bg-marigold" label="Selected" />
        <Legend color="bg-ink/20" label="Sold or held" />
      </div>
      <svg
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        className="h-[420px] w-full"
        onWheel={(event) => {
          event.preventDefault();
          const scale = event.deltaY > 0 ? 1.08 : 0.92;
          setViewBox((current) => ({
            ...current,
            width: current.width * scale,
            height: current.height * scale,
          }));
        }}
      >
        <rect x="220" y="20" width="320" height="36" rx="8" fill="#17201b" />
        <text x="380" y="43" textAnchor="middle" fill="#fff" fontSize="14">
          STAGE
        </text>
        {chart.sections.map((section) => (
          <g key={section.id} transform={`translate(${section.offsetX}, ${section.offsetY})`}>
            <text fontSize="13" fontWeight="700" fill="#3b6d57">
              {section.name}
            </text>
            {section.rows.map((row) => (
              <g key={row.id} transform={`translate(${row.startX}, ${row.startY})`}>
                <text x="-18" y="5" fontSize="11" fill="#17201b99" textAnchor="end">
                  {row.label}
                </text>
                {row.seats.map((seat) => {
                  const isSelected = selectedSeats.has(seat.id);
                  const isAvailable = seat.status === 'available';
                  return (
                    <circle
                      key={seat.id}
                      cx={seat.posX}
                      cy={seat.posY}
                      r="8"
                      fill={isSelected ? '#e7a83f' : isAvailable ? '#3b6d57' : '#c8c8c0'}
                      stroke={isSelected ? '#8b5e12' : 'transparent'}
                      strokeWidth="2"
                      className={isAvailable ? 'cursor-pointer' : 'cursor-not-allowed'}
                      onClick={() => handleSeatClick(seat)}
                    >
                      <title>{seat.label}</title>
                    </circle>
                  );
                })}
              </g>
            ))}
          </g>
        ))}
      </svg>
      <div className="border-t border-ink/10 p-3 text-sm">
        Selected {selectedSeats.size} of {maxSeats} seats
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`h-3 w-3 rounded-full ${color}`} />
      {label}
    </span>
  );
}
