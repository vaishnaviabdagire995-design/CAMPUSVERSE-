export type FloorLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type WingId = 'A' | 'B' | 'Central';

export type RoomCategory =
  | 'classroom'
  | 'lab'
  | 'office'
  | 'library'
  | 'amenity'
  | 'hall'
  | 'studio'
  | 'utility';

export type VerificationStatus = 'verified' | 'discrepancy-noted' | 'table-only';

export interface SvgPolygonRoom {
  kind: 'polygon';
  points: string;
  labelX: number;
  labelY: number;
  rotation?: number;
}

export interface SvgRectRoom {
  kind: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  labelX: number;
  labelY: number;
}

export type RoomGeometry = SvgPolygonRoom | SvgRectRoom;

export interface CampusRoom {
  id: string;
  roomNumber: string;
  name: string;
  floor: FloorLevel;
  wing: WingId;
  category: RoomCategory;
  department?: string;
  areaSqm?: number;
  description: string;
  timings?: string;
  isAccessible: boolean;
  graphNodeId: string;
  geometry?: RoomGeometry;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
}

export interface FloorMetadata {
  floor: FloorLevel;
  shortLabel: string;
  label: string;
  summary: string;
  corridors: string[];
  stairs: { id: string; label: string; x: number; y: number; width: number; height: number; angle?: number }[];
  lifts: { id: string; label: string; x: number; y: number; width: number; height: number }[];
  toilets: { id: string; label: string; x: number; y: number; width: number; height: number; angle?: number }[];
  entrances?: { id: string; label: string; x: number; y: number }[];
}

export interface GraphNode {
  id: string;
  floor: FloorLevel;
  wing: WingId | 'Outdoor';
  label: string;
  x: number;
  y: number;
  kind: 'corridor' | 'entrance' | 'stairs' | 'lift' | 'checkpoint' | 'outdoor';
}

export interface GraphEdge {
  from: string;
  to: string;
  distanceMeters: number;
  kind: 'walk' | 'stairs' | 'lift' | 'ramp';
  accessible: boolean;
}

export interface QrCheckpoint {
  id: string;
  code: string;
  label: string;
  floor: FloorLevel;
  wing: WingId | 'Outdoor';
  nodeId: string;
  description: string;
  active: boolean;
}

export interface CampusLocation {
  id: string;
  name: string;
  code: string;
  category: string;
  floor: FloorLevel;
  description: string;
  targetRoomId: string;
  featured: boolean;
}

export type AnnouncementCategory =
  | 'announcement'
  | 'event'
  | 'department'
  | 'exam'
  | 'emergency'
  | 'info';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  priority: 'normal' | 'high' | 'urgent';
  locationLabel?: string;
  targetRoomId?: string;
  showOnSignage: boolean;
  isSample?: boolean;
  active: boolean;
  eventDate?: string;
  updatedAt?: string;
}

export interface RouteStep {
  index: number;
  floor: FloorLevel;
  title: string;
  instruction: string;
  distanceMeters: number;
  estimatedSeconds: number;
  maneuver: 'start' | 'straight' | 'left' | 'right' | 'stairs' | 'lift' | 'arrive';
  fromFloor?: FloorLevel;
  toFloor?: FloorLevel;
  nodeId: string;
  x: number;
  y: number;
}

export interface NavigationRoute {
  startNodeId: string;
  startLabel: string;
  destinationRoom: CampusRoom;
  totalDistanceMeters: number;
  estimatedMinutes: number;
  floorsTraversed: FloorLevel[];
  steps: RouteStep[];
  floorPaths: Record<number, { x: number; y: number }[]>;
}

export type AppModule =
  | 'dashboard'
  | 'campus-map'
  | 'indoor-map'
  | 'navigation'
  | 'qr'
  | 'signage'
  | 'admin';
