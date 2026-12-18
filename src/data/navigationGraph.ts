import type {
  CampusRoom,
  FloorLevel,
  GraphEdge,
  GraphNode,
  NavigationRoute,
  RouteStep,
} from '../types/campus';
import { getFloorLabel } from './campusBlueprint';

export type RoutePreference = 'balanced' | 'accessible' | 'stairs-only';

const FLOORS: FloorLevel[] = [0, 1, 2, 3, 4, 5, 6];

function buildGraph(): { nodes: Record<string, GraphNode>; edges: GraphEdge[] } {
  const nodes: Record<string, GraphNode> = {};
  const edges: GraphEdge[] = [];

  const addNode = (n: GraphNode) => {
    nodes[n.id] = n;
  };

  const addBiEdge = (
    a: string,
    b: string,
    distanceMeters: number,
    kind: GraphEdge['kind'] = 'walk',
    accessible = true
  ) => {
    edges.push({ from: a, to: b, distanceMeters, kind, accessible });
    edges.push({ from: b, to: a, distanceMeters, kind, accessible });
  };

  // Outdoor & Ground Floor Entry Nodes
  addNode({
    id: 'ext-main-gate',
    floor: 0,
    wing: 'Outdoor',
    label: 'Main Gate Reception Checkpoint',
    x: 750,
    y: 350,
    kind: 'outdoor',
  });
  addNode({
    id: 'ext-courtyard-ramp',
    floor: 0,
    wing: 'Outdoor',
    label: 'Courtyard Entrance Ramp',
    x: 295,
    y: 392,
    kind: 'entrance',
  });

  for (const f of FLOORS) {
    const p = `f${f}`;
    // Wing B End-Cap Corridor
    addNode({ id: `${p}-b-cap-n`, floor: f, wing: 'B', label: 'Wing B North Passage', x: 192, y: 112, kind: 'corridor' });
    addNode({ id: `${p}-b-cap-mid`, floor: f, wing: 'B', label: 'Wing B West Passage', x: 192, y: 195, kind: 'corridor' });
    addNode({ id: `${p}-b-cap-s`, floor: f, wing: 'B', label: 'Wing B South Passage', x: 192, y: 278, kind: 'corridor' });
    addNode({ id: `${p}-b-bend`, floor: f, wing: 'B', label: 'Wing B Bend Junction', x: 202, y: 315, kind: 'corridor' });

    // Wing B Staircases
    addNode({ id: `${p}-stair-nw`, floor: f, wing: 'B', label: 'Wing B North-West Staircase', x: 235, y: 98, kind: 'stairs' });
    addNode({ id: `${p}-stair-bend`, floor: f, wing: 'B', label: 'Wing B Bend Staircase', x: 202, y: 336, kind: 'stairs' });

    // Wing B Diagonal Corridor
    addNode({ id: `${p}-b-diag-1`, floor: f, wing: 'B', label: 'Wing B Diagonal North', x: 300, y: 170, kind: 'corridor' });
    addNode({ id: `${p}-b-diag-2`, floor: f, wing: 'B', label: 'Wing B Diagonal Mid', x: 382, y: 228, kind: 'corridor' });
    addNode({ id: `${p}-b-diag-3`, floor: f, wing: 'B', label: 'Wing B Diagonal South', x: 465, y: 286, kind: 'corridor' });

    // Central Core
    addNode({ id: `${p}-central`, floor: f, wing: 'Central', label: 'Central Core Lobby', x: 500, y: 324, kind: 'corridor' });
    addNode({ id: `${p}-lifts`, floor: f, wing: 'Central', label: 'Central Lifts (1 & 2)', x: 522, y: 324, kind: 'lift' });
    addNode({ id: `${p}-stair-central`, floor: f, wing: 'Central', label: 'Central Staircase', x: 576, y: 350, kind: 'stairs' });

    // Wing A Corridor
    addNode({ id: `${p}-a-west`, floor: f, wing: 'A', label: 'Wing A West Corridor', x: 602, y: 396, kind: 'corridor' });
    addNode({ id: `${p}-a-mid`, floor: f, wing: 'A', label: 'Wing A Mid Corridor', x: 750, y: 396, kind: 'corridor' });
    addNode({ id: `${p}-a-east`, floor: f, wing: 'A', label: 'Wing A East Corridor', x: 890, y: 396, kind: 'corridor' });

    if (f >= 2) {
      addNode({ id: `${p}-stair-east`, floor: f, wing: 'A', label: 'Wing A East Staircase', x: 956, y: 424, kind: 'stairs' });
      addBiEdge(`${p}-a-east`, `${p}-stair-east`, 11);
    }

    // Horizontal Connections on Floor f (verified from AICTE corridors)
    addBiEdge(`${p}-b-cap-n`, `${p}-b-cap-mid`, 11);
    addBiEdge(`${p}-b-cap-mid`, `${p}-b-cap-s`, 11);
    addBiEdge(`${p}-b-cap-s`, `${p}-b-bend`, 6);
    addBiEdge(`${p}-b-bend`, `${p}-stair-bend`, 4);
    addBiEdge(`${p}-b-cap-n`, `${p}-stair-nw`, 8);
    addBiEdge(`${p}-stair-nw`, `${p}-b-diag-1`, 11);
    addBiEdge(`${p}-b-bend`, `${p}-b-diag-1`, 18);
    addBiEdge(`${p}-b-diag-1`, `${p}-b-diag-2`, 14);
    addBiEdge(`${p}-b-diag-2`, `${p}-b-diag-3`, 14);
    addBiEdge(`${p}-b-diag-3`, `${p}-central`, 8);
    addBiEdge(`${p}-central`, `${p}-lifts`, 4);
    addBiEdge(`${p}-lifts`, `${p}-stair-central`, 8);
    addBiEdge(`${p}-central`, `${p}-a-west`, 16);
    addBiEdge(`${p}-stair-central`, `${p}-a-west`, 7);
    addBiEdge(`${p}-a-west`, `${p}-a-mid`, 20);
    addBiEdge(`${p}-a-mid`, `${p}-a-east`, 19);
  }

  // Ground Floor outdoor-to-indoor links
  addBiEdge('ext-main-gate', 'f0-a-mid', 14, 'walk', true);
  addBiEdge('ext-courtyard-ramp', 'f0-b-bend', 15, 'ramp', true);
  addBiEdge('ext-courtyard-ramp', 'ext-main-gate', 48, 'walk', true);

  // Vertical Connections across Floors 0..6
  for (let i = 0; i < FLOORS.length - 1; i++) {
    const f1 = FLOORS[i];
    const f2 = FLOORS[i + 1];
    addBiEdge(`f${f1}-lifts`, `f${f2}-lifts`, 6, 'lift', true);
    addBiEdge(`f${f1}-stair-central`, `f${f2}-stair-central`, 9, 'stairs', false);
    addBiEdge(`f${f1}-stair-bend`, `f${f2}-stair-bend`, 9, 'stairs', false);
    addBiEdge(`f${f1}-stair-nw`, `f${f2}-stair-nw`, 9, 'stairs', false);
    if (f1 >= 2) {
      addBiEdge(`f${f1}-stair-east`, `f${f2}-stair-east`, 9, 'stairs', false);
    }
  }

  return { nodes, edges };
}

export const CAMPUS_GRAPH = buildGraph();

function getTurnDirection(
  prev: GraphNode,
  curr: GraphNode,
  next: GraphNode
): 'straight' | 'left' | 'right' {
  const v1x = curr.x - prev.x;
  const v1y = curr.y - prev.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1 || mag2 < 1) return 'straight';

  const dot = (v1x * v2x + v1y * v2y) / (mag1 * mag2);
  if (dot > 0.78) return 'straight';

  // Screen coordinates (y increases downward): cross > 0 means right turn, cross < 0 means left turn
  const cross = v1x * v2y - v1y * v2x;
  return cross >= 0 ? 'right' : 'left';
}

export function findIndoorRoute(
  startNodeId: string,
  destinationRoom: CampusRoom,
  preference: RoutePreference = 'balanced',
  customStartLabel?: string
): NavigationRoute | null {
  const { nodes, edges } = CAMPUS_GRAPH;
  const targetNodeId = destinationRoom.graphNodeId;
  if (!nodes[startNodeId] || !nodes[targetNodeId]) {
    return null;
  }

  // Dijkstra with accessibility/preference weights
  const dist: Record<string, number> = {};
  const prevNode: Record<string, string | null> = {};
  const prevEdge: Record<string, GraphEdge | null> = {};
  const unvisited = new Set<string>(Object.keys(nodes));

  for (const id of unvisited) {
    dist[id] = Infinity;
    prevNode[id] = null;
    prevEdge[id] = null;
  }
  dist[startNodeId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        current = id;
      }
    }
    if (!current || best === Infinity || current === targetNodeId) break;
    unvisited.delete(current);

    for (const edge of edges) {
      if (edge.from !== current) continue;
      if (preference === 'accessible' && !edge.accessible) continue;
      if (preference === 'stairs-only' && edge.kind === 'lift') continue;

      let weight = edge.distanceMeters;
      if (preference === 'balanced' && edge.kind === 'lift') {
        // Slight wait penalty for lift on single-floor trips
        weight += 6;
      }

      const alt = dist[current] + weight;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prevNode[edge.to] = current;
        prevEdge[edge.to] = edge;
      }
    }
  }

  if (dist[targetNodeId] === Infinity) return null;

  const pathIds: string[] = [];
  const pathEdges: GraphEdge[] = [];
  let cursor: string | null = targetNodeId;
  while (cursor) {
    pathIds.unshift(cursor);
    const e = prevEdge[cursor];
    if (e) pathEdges.unshift(e);
    cursor = prevNode[cursor];
  }

  const startNode = nodes[startNodeId];
  const steps: RouteStep[] = [];
  const floorPaths: Record<number, { x: number; y: number }[]> = {};
  const floorsSet = new Set<FloorLevel>();

  for (const id of pathIds) {
    const n = nodes[id];
    floorsSet.add(n.floor);
    if (!floorPaths[n.floor]) floorPaths[n.floor] = [];
    floorPaths[n.floor].push({ x: n.x, y: n.y });
  }

  let totalDistance = 0;
  let totalSeconds = 0;

  // Step 0: Start
  steps.push({
    index: 0,
    floor: startNode.floor,
    title: `Start at ${customStartLabel || startNode.label}`,
    instruction: `Begin on ${getFloorLabel(startNode.floor)} (${startNode.wing === 'Outdoor' ? 'Outdoor Campus' : `Wing ${startNode.wing}`}).`,
    distanceMeters: 0,
    estimatedSeconds: 0,
    maneuver: 'start',
    nodeId: startNode.id,
    x: startNode.x,
    y: startNode.y,
  });

  // Coalesce consecutive same-floor straight/corridor segments and keep vertical transitions distinct
  let i = 0;
  while (i < pathEdges.length) {
    const edge = pathEdges[i];
    const fromN = nodes[edge.from];
    const toN = nodes[edge.to];

    if (edge.kind === 'lift' || edge.kind === 'stairs') {
      const startFloor = fromN.floor;
      let segDist = edge.distanceMeters;
      let endNode = toN;
      while (
        i + 1 < pathEdges.length &&
        pathEdges[i + 1].kind === edge.kind
      ) {
        i++;
        segDist += pathEdges[i].distanceMeters;
        endNode = nodes[pathEdges[i].to];
      }

      const floorsDelta = Math.abs(endNode.floor - startFloor);
      const sec = edge.kind === 'lift' ? 20 + floorsDelta * 5 : floorsDelta * 18;
      totalDistance += segDist;
      totalSeconds += sec;

      const directionVerb = endNode.floor > startFloor ? 'up' : 'down';
      steps.push({
        index: steps.length,
        floor: endNode.floor,
        title:
          edge.kind === 'lift'
            ? `Take Central Lifts ${directionVerb} to ${getFloorLabel(endNode.floor)}`
            : `Take ${fromN.label} ${directionVerb} to ${getFloorLabel(endNode.floor)}`,
        instruction:
          edge.kind === 'lift'
            ? `Board the Central Lifts on ${getFloorLabel(startFloor)} and exit at ${getFloorLabel(endNode.floor)}.`
            : `Walk ${directionVerb} ${floorsDelta} floor${floorsDelta > 1 ? 's' : ''} via ${fromN.label} to ${getFloorLabel(endNode.floor)}.`,
        distanceMeters: segDist,
        estimatedSeconds: sec,
        maneuver: edge.kind,
        fromFloor: startFloor,
        toFloor: endNode.floor,
        nodeId: endNode.id,
        x: endNode.x,
        y: endNode.y,
      });
      i++;
      continue;
    }

    // Walk / ramp segment
    const prevNodeObj = i > 0 ? nodes[pathEdges[i - 1].from] : null;
    const maneuver =
      prevNodeObj && prevNodeObj.floor === fromN.floor
        ? getTurnDirection(prevNodeObj, fromN, toN)
        : 'straight';

    let segDist = edge.distanceMeters;
    let endN = toN;
    while (
      i + 1 < pathEdges.length &&
      (pathEdges[i + 1].kind === 'walk' || pathEdges[i + 1].kind === 'ramp') &&
      nodes[pathEdges[i + 1].to].floor === endN.floor &&
      getTurnDirection(nodes[pathEdges[i].from], endN, nodes[pathEdges[i + 1].to]) === 'straight'
    ) {
      i++;
      segDist += pathEdges[i].distanceMeters;
      endN = nodes[pathEdges[i].to];
    }

    const sec = Math.max(8, Math.round(segDist / 1.2));
    totalDistance += segDist;
    totalSeconds += sec;

    const actionText =
      maneuver === 'left'
        ? `Turn left toward ${endN.label}`
        : maneuver === 'right'
        ? `Turn right toward ${endN.label}`
        : edge.kind === 'ramp'
        ? `Use entrance ramp toward ${endN.label}`
        : `Continue straight along ${endN.label}`;

    steps.push({
      index: steps.length,
      floor: endN.floor,
      title: actionText,
      instruction: `${actionText} (${segDist} m on ${getFloorLabel(endN.floor)}).`,
      distanceMeters: segDist,
      estimatedSeconds: sec,
      maneuver,
      nodeId: endN.id,
      x: endN.x,
      y: endN.y,
    });
    i++;
  }

  // Final arrival step
  const destNode = nodes[targetNodeId];
  steps.push({
    index: steps.length,
    floor: destinationRoom.floor,
    title: `Arrive at ${destinationRoom.roomNumber} — ${destinationRoom.name}`,
    instruction: `You have reached ${destinationRoom.name} (${destinationRoom.roomNumber}) on ${getFloorLabel(destinationRoom.floor)}, Wing ${destinationRoom.wing}.`,
    distanceMeters: 0,
    estimatedSeconds: 0,
    maneuver: 'arrive',
    nodeId: destNode.id,
    x: destinationRoom.geometry?.labelX ?? destNode.x,
    y: destinationRoom.geometry?.labelY ?? destNode.y,
  });

  return {
    startNodeId,
    startLabel: customStartLabel || startNode.label,
    destinationRoom,
    totalDistanceMeters: totalDistance,
    estimatedMinutes: Math.max(1, Math.ceil(totalSeconds / 60)),
    floorsTraversed: Array.from(floorsSet),
    steps,
    floorPaths,
  };
}
