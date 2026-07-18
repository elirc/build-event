export type SeatStatus = 'available' | 'held' | 'sold' | 'blocked';

export interface SeatDTO {
  id: string;
  seatNumber: string;
  label: string;
  category: string;
  status: SeatStatus;
  posX: number;
  posY: number;
}

export interface SeatingChartDTO {
  id: string;
  name: string;
  sections: Array<{
    id: string;
    name: string;
    color: string;
    offsetX: number;
    offsetY: number;
    rows: Array<{
      id: string;
      label: string;
      startX: number;
      startY: number;
      seats: SeatDTO[];
    }>;
  }>;
}
