// PLACEHOLDER DATA — the backend has no cylinders endpoint yet.
// Replace this with a real API call (e.g. agent.getCylinders + SWR) when it exists.

export type GasType = 'Propane' | 'Butane' | 'LPG mix';

export interface Cylinder {
  id: string;
  name: string;
  location: string;
  gasType: GasType;
  capacityKg: number;
  level: number; // 0–100 %
  lastUpdated: string; // ISO date (UTC)
}

export const mockCylinders: Cylinder[] = [
  { id: 'CYL-001', name: 'Kitchen main', location: 'Restaurant · Kitchen', gasType: 'Propane', capacityKg: 47, level: 82, lastUpdated: '2026-11-29T08:42:00Z' },
  { id: 'CYL-002', name: 'Kitchen backup', location: 'Restaurant · Kitchen', gasType: 'Propane', capacityKg: 47, level: 100, lastUpdated: '2026-11-29T08:40:00Z' },
  { id: 'CYL-003', name: 'Boiler room', location: 'Hotel · Basement', gasType: 'LPG mix', capacityKg: 33, level: 14, lastUpdated: '2026-11-29T08:37:00Z' },
  { id: 'CYL-004', name: 'Patio heater 1', location: 'Restaurant · Terrace', gasType: 'Butane', capacityKg: 11, level: 36, lastUpdated: '2026-11-29T08:31:00Z' },
  { id: 'CYL-005', name: 'Patio heater 2', location: 'Restaurant · Terrace', gasType: 'Butane', capacityKg: 11, level: 58, lastUpdated: '2026-11-29T08:30:00Z' },
  { id: 'CYL-006', name: 'Laundry dryer', location: 'Hotel · Laundry', gasType: 'Propane', capacityKg: 33, level: 7, lastUpdated: '2026-11-29T08:22:00Z' },
  { id: 'CYL-007', name: 'Pool heater', location: 'Hotel · Pool house', gasType: 'LPG mix', capacityKg: 47, level: 64, lastUpdated: '2026-11-29T08:18:00Z' },
  { id: 'CYL-008', name: 'Staff kitchen', location: 'Office · Floor 2', gasType: 'Butane', capacityKg: 11, level: 29, lastUpdated: '2026-11-29T08:05:00Z' },
  { id: 'CYL-009', name: 'Workshop torch', location: 'Warehouse · Bay 3', gasType: 'Propane', capacityKg: 19, level: 91, lastUpdated: '2026-11-29T07:58:00Z' },
  { id: 'CYL-010', name: 'Forklift A', location: 'Warehouse · Dock', gasType: 'LPG mix', capacityKg: 18, level: 47, lastUpdated: '2026-11-29T07:51:00Z' },
  { id: 'CYL-011', name: 'Forklift B', location: 'Warehouse · Dock', gasType: 'LPG mix', capacityKg: 18, level: 19, lastUpdated: '2026-11-29T07:49:00Z' },
  { id: 'CYL-012', name: 'BBQ station', location: 'Restaurant · Garden', gasType: 'Propane', capacityKg: 11, level: 73, lastUpdated: '2026-11-29T07:33:00Z' },
];
