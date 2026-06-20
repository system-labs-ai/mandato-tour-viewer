export type Vec3Tuple = [number, number, number];

export type QualityTier = 'high' | 'mobile';

export interface TourHotspot {
  id: string;
  label: string;
  anchor: Vec3Tuple;
  toNodeId: string;
}

export interface TourNode {
  id: string;
  room: string;
  pos: Vec3Tuple;
  lookAt: Vec3Tuple;
  fov: number;
  thumb?: string;
  hotspots: TourHotspot[];
}

export interface TourNodesDocument {
  version: 1;
  startNodeId: string;
  nodes: TourNode[];
}

export interface TourAgent {
  name: string;
  phone: string; // WhatsApp number, international format e.g. +27821234567
  photoUrl?: string;
}

export interface TourProperty {
  price?: string;   // formatted string e.g. "R 4 200 000"
  beds?: number;
  baths?: number;
  sqm?: number;
}

export interface TourProject {
  id: string;
  name: string;
  posterUrl?: string;
  nodesUrl: string;
  splatUrl?: string;
  splatUrlHigh?: string;
  splatUrlMobile?: string;
  defaultQuality?: QualityTier;
  agent?: TourAgent;
  property?: TourProperty;
}

export interface CameraPose {
  pos: Vec3Tuple;
  lookAt: Vec3Tuple;
  fov: number;
}

export interface CameraFrameSnapshot {
  viewMatrix: Float32Array;
  projectionMatrix: Float32Array;
  cameraPos: Float32Array;
}
