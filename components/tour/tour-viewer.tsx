'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Gauge, MapPinned, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { PlayCanvasSplatScene } from '@/components/tour/playcanvas-splat-scene';
import { HotspotOverlay } from '@/components/tour/hotspot-overlay';
import { LoadingOverlay } from '@/components/tour/loading-overlay';
import { TourThumbnailStrip } from '@/components/tour/tour-thumbnail-strip';
import { tourNodesSchema } from '@/lib/tour/schema';
import { detectPreferredQuality, resolveSplatUrl } from '@/lib/tour/project-utils';
import { CameraFrameSnapshot, CameraPose, QualityTier, TourNode, TourProject, Vec3Tuple } from '@/lib/tour/types';
import { cn } from '@/lib/utils/cn';
import { AgentCard } from '@/components/tour/agent-card';
import { PropertyBar } from '@/components/tour/property-bar';
import { ShareButton } from '@/components/tour/share-button';

interface TourViewerProps {
  project: TourProject;
}

interface NavigationRequest {
  nonce: number;
  pose: CameraPose;
  durationMs?: number;
}

function nodeToPose(node: TourNode): CameraPose {
  return {
    pos: node.pos,
    lookAt: node.lookAt,
    fov: node.fov,
  };
}

function createEmptyCameraFrame(): CameraFrameSnapshot {
  const identity = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);

  return {
    viewMatrix: identity,
    projectionMatrix: identity.slice(),
    cameraPos: new Float32Array([0, 0, 0]),
  };
}

function clampFov(value: number): number {
  return Math.max(20, Math.min(120, value));
}

function roundVec3(vec: Vec3Tuple): Vec3Tuple {
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return [round(vec[0]), round(vec[1]), round(vec[2])];
}

function createAutoNodeId(nodes: TourNode[]): string {
  const existingIds = new Set(nodes.map((node) => node.id));

  for (let index = 1; index <= 9999; index += 1) {
    const id = `point_${String(index).padStart(3, '0')}`;

    if (!existingIds.has(id)) {
      return id;
    }
  }

  return `point_${Date.now()}`;
}

export function TourViewer({ project }: TourViewerProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const fadeLayerRef = useRef<HTMLDivElement | null>(null);
  const cameraFrameRef = useRef<CameraFrameSnapshot>(createEmptyCameraFrame());
  const livePoseRef = useRef<CameraPose | null>(null);
  const navNonceRef = useRef(0);

  const [quality, setQuality] = useState<QualityTier>(project.defaultQuality ?? 'high');
  const [freeExplore, setFreeExplore] = useState(false);
  const [editorMode, setEditorMode] = useState(false);
  const [fadeEnabled, setFadeEnabled] = useState(true);
  const [documentLoading, setDocumentLoading] = useState(true);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [initialPose, setInitialPose] = useState<CameraPose | null>(null);
  const [navigationRequest, setNavigationRequest] = useState<NavigationRequest | null>(null);
  const [nodes, setNodes] = useState<TourNode[]>([]);
  const [startNodeId, setStartNodeId] = useState<string | null>(null);
  const [editorNodeId, setEditorNodeId] = useState('');
  const [editorRoom, setEditorRoom] = useState('');
  const [editorFov, setEditorFov] = useState('60');
  const [editorSourceNodeId, setEditorSourceNodeId] = useState('');
  const [editorHotspotId, setEditorHotspotId] = useState('');
  const [editorHotspotLabel, setEditorHotspotLabel] = useState('');
  const [editorHotspotToNodeId, setEditorHotspotToNodeId] = useState('');
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [splatState, setSplatState] = useState<{ pending: boolean; progress: number; error: string | null }>({
    pending: true,
    progress: 0,
    error: null,
  });

  useEffect(() => {
    setQuality(project.defaultQuality ?? detectPreferredQuality());
  }, [project.defaultQuality, project.id]);

  useEffect(() => {
    let disposed = false;
    const abortController = new AbortController();

    const loadNodes = async () => {
      setDocumentLoading(true);
      setDocumentError(null);

      try {
        const response = await fetch(project.nodesUrl, {
          signal: abortController.signal,
          cache: 'force-cache',
        });

        if (!response.ok) {
          throw new Error(`Failed to load nodes.json (${response.status}).`);
        }

        const json = await response.json();
        const parsed = tourNodesSchema.parse(json);

        if (disposed) {
          return;
        }

        setNodes(parsed.nodes);
        setStartNodeId(parsed.startNodeId);

        const startNode = parsed.nodes.find((node) => node.id === parsed.startNodeId);

        if (!startNode) {
          throw new Error('startNodeId is missing from node list.');
        }

        setActiveNodeId(startNode.id);
        setInitialPose(nodeToPose(startNode));
        setNavigationRequest(null);
        setEditorNodeId(startNode.id);
        setEditorRoom(startNode.room);
        setEditorFov(String(Math.round(startNode.fov)));
        setEditorSourceNodeId(startNode.id);
      } catch (error) {
        if (disposed || abortController.signal.aborted) {
          return;
        }

        setDocumentError(error instanceof Error ? error.message : 'Failed to load tour nodes.');
      } finally {
        if (!disposed) {
          setDocumentLoading(false);
        }
      }
    };

    loadNodes();

    return () => {
      disposed = true;
      abortController.abort();
    };
  }, [project.nodesUrl]);

  const nodeMap = useMemo(() => {
    return new Map(nodes.map((node) => [node.id, node]));
  }, [nodes]);

  const activeNode = activeNodeId ? nodeMap.get(activeNodeId) ?? null : null;

  const roomList = useMemo(() => {
    return [...new Set(nodes.map((node) => node.room))];
  }, [nodes]);

  const splatResolution = useMemo(() => {
    try {
      return {
        url: resolveSplatUrl(project, quality),
        error: null,
      };
    } catch (error) {
      return {
        url: '',
        error: error instanceof Error ? error.message : 'Splat URL is not configured.',
      };
    }
  }, [project, quality]);

  useEffect(() => {
    if (!splatResolution.url) {
      return;
    }

    setSplatState({
      pending: true,
      progress: 0,
      error: null,
    });
  }, [splatResolution.url]);

  useEffect(() => {
    if (!editorMode) {
      return;
    }

    setFreeExplore(true);
  }, [editorMode]);

  useEffect(() => {
    if (!activeNodeId || editorSourceNodeId) {
      return;
    }

    setEditorSourceNodeId(activeNodeId);
  }, [activeNodeId, editorSourceNodeId]);

  useEffect(() => {
    if (!editorMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => setEditorMessage(null), 2200);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [editorMessage]);

  const navigateToNode = useCallback(
    (nodeId: string, durationMs = 720) => {
      const node = nodeMap.get(nodeId);

      if (!node) {
        return;
      }

      setActiveNodeId(nodeId);

      if (!initialPose) {
        setInitialPose(nodeToPose(node));
        return;
      }

      navNonceRef.current += 1;
      setNavigationRequest({
        nonce: navNonceRef.current,
        pose: nodeToPose(node),
        durationMs,
      });
    },
    [initialPose, nodeMap],
  );

  const onRoomChange = (room: string) => {
    const node = nodes.find((item) => item.room === room);

    if (!node) {
      return;
    }

    navigateToNode(node.id);
  };

  const onTransitionValue = useCallback(
    (progress: number, active: boolean) => {
      const fadeLayer = fadeLayerRef.current;

      if (!fadeLayer) {
        return;
      }

      if (!fadeEnabled || !active) {
        fadeLayer.style.opacity = '0';
        return;
      }

      const fadePulse = 1 - Math.abs(progress * 2 - 1);
      const opacity = Math.min(0.45, fadePulse * 0.45);
      fadeLayer.style.opacity = opacity.toFixed(3);
    },
    [fadeEnabled],
  );

  const onSplatLoadState = useCallback(
    (state: { pending: boolean; progress: number; error: string | null }) => {
      setSplatState(state);
    },
    [],
  );

  const onPoseUpdate = useCallback((pose: CameraPose) => {
    livePoseRef.current = pose;
  }, []);

  const hasHighTier = Boolean(project.splatUrlHigh || project.splatUrl);
  const hasMobileTier = Boolean(project.splatUrlMobile || project.splatUrl);

  const loadProgress = useMemo(() => {
    const nodesProgress = documentLoading ? 0.2 : 0.35;
    const splatProgress = Number.isFinite(splatState.progress) ? splatState.progress : 0;

    return Math.max(0, Math.min(1, nodesProgress + splatProgress * 0.65));
  }, [documentLoading, splatState.progress]);

  const showLoading = documentLoading || splatState.pending;
  const errorMessage = documentError || splatResolution.error || splatState.error;
  const exportNodesJson = useMemo(
    () =>
      JSON.stringify(
        {
          version: 1,
          startNodeId: startNodeId ?? nodes[0]?.id ?? '',
          nodes,
        },
        null,
        2,
      ),
    [nodes, startNodeId],
  );

  const captureNodeFromCamera = () => {
    const pose = livePoseRef.current ?? initialPose;
    const nodeId = editorNodeId.trim();

    if (!pose) {
      setEditorMessage('Camera pose is not available yet.');
      return;
    }

    if (!nodeId) {
      setEditorMessage('Set a Node ID first.');
      return;
    }

    const targetFov = clampFov(Number(editorFov) || pose.fov || 60);

    setNodes((prevNodes) => {
      const existing = prevNodes.find((node) => node.id === nodeId);
      const nextNode: TourNode = {
        id: nodeId,
        room: editorRoom.trim() || existing?.room || nodeId,
        pos: roundVec3(pose.pos),
        lookAt: roundVec3(pose.lookAt),
        fov: targetFov,
        thumb: existing?.thumb,
        hotspots: existing?.hotspots ?? [],
      };

      if (existing) {
        return prevNodes.map((node) => (node.id === nodeId ? nextNode : node));
      }

      return [...prevNodes, nextNode];
    });

    if (!startNodeId) {
      setStartNodeId(nodeId);
    }

    setEditorSourceNodeId(nodeId);
    setActiveNodeId(nodeId);
    setEditorMessage(`Saved node "${nodeId}".`);
  };

  const addHotspotFromView = () => {
    const sourceId = editorSourceNodeId.trim() || activeNodeId || '';
    const destinationNodeId = editorHotspotToNodeId.trim();
    const pose = livePoseRef.current ?? initialPose;

    if (!sourceId || !destinationNodeId) {
      setEditorMessage('Select source and destination nodes.');
      return;
    }

    if (!pose) {
      setEditorMessage('Camera pose is not available yet.');
      return;
    }

    if (!nodeMap.has(sourceId) || !nodeMap.has(destinationNodeId)) {
      setEditorMessage('Source or destination node does not exist.');
      return;
    }

    const generatedId = `to_${destinationNodeId}_${Date.now().toString().slice(-4)}`;
    const hotspotId = editorHotspotId.trim() || generatedId;
    const destinationNode = nodeMap.get(destinationNodeId);
    const hotspotLabel = editorHotspotLabel.trim() || destinationNode?.room || destinationNodeId;
    const hotspotAnchor = roundVec3(pose.lookAt);

    setNodes((prevNodes) =>
      prevNodes.map((node) => {
        if (node.id !== sourceId) {
          return node;
        }

        const filteredHotspots = node.hotspots.filter((hotspot) => hotspot.id !== hotspotId);
        return {
          ...node,
          hotspots: [
            ...filteredHotspots,
            {
              id: hotspotId,
              label: hotspotLabel,
              anchor: hotspotAnchor,
              toNodeId: destinationNodeId,
            },
          ],
        };
      }),
    );

    setEditorMessage(`Saved hotspot "${hotspotId}" on "${sourceId}".`);
  };

  const copyNodesJson = async () => {
    try {
      await navigator.clipboard.writeText(exportNodesJson);
      setEditorMessage('Copied nodes JSON to clipboard.');
    } catch {
      setEditorMessage('Clipboard permission denied. Use Download JSON.');
    }
  };

  const downloadNodesJson = () => {
    const blob = new Blob([exportNodesJson], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${project.id}.nodes.json`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
    setEditorMessage('Downloaded nodes JSON.');
  };

  const addNodeFromPlusCard = () => {
    const pose = livePoseRef.current ?? initialPose;

    if (!pose) {
      setEditorMessage('Camera pose is not available yet.');
      return;
    }

    const nodeId = createAutoNodeId(nodes);
    const roomName = `Tour Point ${nodes.length + 1}`;
    const fov = clampFov(pose.fov || 60);
    const nextNode: TourNode = {
      id: nodeId,
      room: roomName,
      pos: roundVec3(pose.pos),
      lookAt: roundVec3(pose.lookAt),
      fov,
      hotspots: [],
    };

    setNodes((prevNodes) => [...prevNodes, nextNode]);

    if (!startNodeId) {
      setStartNodeId(nodeId);
    }

    setActiveNodeId(nodeId);
    setEditorSourceNodeId(nodeId);
    setEditorNodeId(nodeId);
    setEditorRoom(roomName);
    setEditorFov(String(Math.round(fov)));
    setEditorMessage(`Added "${nodeId}" at current camera position.`);
  };

  const removeNodeFromStrip = (nodeId: string) => {
    if (nodes.length <= 1) {
      setEditorMessage('At least one tour point is required.');
      return;
    }

    const nextNodes = nodes
      .filter((node) => node.id !== nodeId)
      .map((node) => ({
        ...node,
        hotspots: node.hotspots.filter((hotspot) => hotspot.toNodeId !== nodeId),
      }));

    const fallbackNode = nextNodes[0];
    setNodes(nextNodes);

    if (activeNodeId === nodeId) {
      setActiveNodeId(fallbackNode?.id ?? null);
    }

    if (startNodeId === nodeId) {
      setStartNodeId(fallbackNode?.id ?? null);
    }

    if (editorSourceNodeId === nodeId) {
      setEditorSourceNodeId(fallbackNode?.id ?? '');
    }

    if (editorHotspotToNodeId === nodeId) {
      setEditorHotspotToNodeId('');
    }

    if (editorNodeId === nodeId) {
      setEditorNodeId(fallbackNode?.id ?? '');
      setEditorRoom(fallbackNode?.room ?? '');
      setEditorFov(fallbackNode ? String(Math.round(fallbackNode.fov)) : '60');
    }

    setEditorMessage(`Removed "${nodeId}".`);
  };

  return (
    <main ref={viewportRef} className="relative h-screen w-full overflow-hidden bg-ink text-white">
      <div className="absolute inset-0">
        {splatResolution.url ? (
          <PlayCanvasSplatScene
            splatUrl={splatResolution.url}
            initialPose={initialPose}
            navigationRequest={navigationRequest}
            freeExplore={freeExplore}
            interactionRef={viewportRef}
            cameraFrameRef={cameraFrameRef}
            onTransitionValue={onTransitionValue}
            onSplatLoadState={onSplatLoadState}
            onPoseUpdate={onPoseUpdate}
          />
        ) : null}
      </div>

      <div ref={fadeLayerRef} className="pointer-events-none absolute inset-0 z-10 bg-black opacity-0 transition-opacity duration-120" />

      {activeNode ? (
        <HotspotOverlay
          hotspots={activeNode.hotspots}
          viewportRef={viewportRef}
          cameraFrameRef={cameraFrameRef}
          onNavigate={navigateToNode}
          disabled={showLoading || Boolean(errorMessage)}
        />
      ) : null}

      <div className="viewer-overlay flex items-start justify-center p-4 sm:p-5">
        <div className="glass-panel flex w-full max-w-[1200px] flex-col gap-3 rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" data-ui-interactive="true" className="flex-shrink-0">
              <img src="/mandato-logo.svg" alt="Mandato" width={96} height={20} />
            </Link>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-mist/70">
                {project.property ? 'Property' : 'Tour'}
              </p>
              <p className="text-base font-semibold text-white">{project.name}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <label className="sr-only" htmlFor="room-selector">
              Room selector
            </label>
            <div className="relative">
              <MapPinned className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist/75" />
              <select
                id="room-selector"
                data-ui-interactive="true"
                value={activeNode?.room ?? ''}
                onChange={(event) => onRoomChange(event.target.value)}
                className="rounded-full border border-white/25 bg-black/35 py-2 pl-8 pr-8 text-sm text-white outline-none transition-colors hover:border-accentSoft focus-visible:border-accentSoft"
              >
                {roomList.map((room) => (
                  <option key={room} value={room}>
                    {room}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex rounded-full border border-white/20 bg-black/35 p-1">
              <button
                type="button"
                data-ui-interactive="true"
                onClick={() => setQuality('high')}
                disabled={!hasHighTier}
                className={cn(
                  'rounded-full px-3 py-1 text-xs uppercase tracking-[0.1em] transition-colors',
                  quality === 'high' ? 'bg-accent text-white' : 'text-mist/85 hover:text-white',
                )}
              >
                High
              </button>
              <button
                type="button"
                data-ui-interactive="true"
                onClick={() => setQuality('mobile')}
                disabled={!hasMobileTier}
                className={cn(
                  'rounded-full px-3 py-1 text-xs uppercase tracking-[0.1em] transition-colors',
                  quality === 'mobile' ? 'bg-accent text-white' : 'text-mist/85 hover:text-white',
                )}
              >
                Mobile
              </button>
            </div>

            <button
              type="button"
              data-ui-interactive="true"
              onClick={() => setFreeExplore((value) => !value)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.1em] transition-colors',
                freeExplore
                  ? 'border-accentSoft bg-accent/20 text-white'
                  : 'border-white/25 bg-black/30 text-mist/85 hover:text-white',
              )}
            >
              <Compass className="h-3.5 w-3.5" />
              {freeExplore ? 'Free' : 'Tour'}
            </button>

            <button
              type="button"
              data-ui-interactive="true"
              onClick={() => setFadeEnabled((value) => !value)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.1em] transition-colors',
                fadeEnabled
                  ? 'border-accentSoft bg-accent/20 text-white'
                  : 'border-white/25 bg-black/30 text-mist/85 hover:text-white',
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Fade
            </button>

            {process.env.NODE_ENV !== 'production' && (
              <button
                type="button"
                data-ui-interactive="true"
                onClick={() => setEditorMode((value) => !value)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.1em] transition-colors',
                  editorMode
                    ? 'border-emerald-300/80 bg-emerald-400/20 text-white'
                    : 'border-white/25 bg-black/30 text-mist/85 hover:text-white',
                )}
              >
                {editorMode ? 'Editing' : 'Editor'}
              </button>
            )}
            <ShareButton />
          </div>
        </div>
      </div>

      <TourThumbnailStrip
        nodes={nodes}
        activeNodeId={activeNodeId}
        onNavigate={navigateToNode}
        editorMode={editorMode}
        onAddNode={addNodeFromPlusCard}
        onRemoveNode={removeNodeFromStrip}
      />

      {process.env.NODE_ENV === 'development' && activeNode ? (
        <div className="viewer-overlay flex items-end justify-start p-4">
          <div className="rounded-xl border border-white/25 bg-black/45 px-3 py-2 text-xs text-mist/85">
            <p className="inline-flex items-center gap-1 uppercase tracking-[0.11em]">
              <Gauge className="h-3.5 w-3.5" />
              Node: {activeNode.id}
            </p>
            <p className="mt-1 text-[11px] text-mist/70">Start: {startNodeId ?? '-'}</p>
          </div>
        </div>
      ) : null}

      {editorMode ? (
        <div className="viewer-overlay flex items-start justify-end p-4 sm:p-5">
          <section
            data-ui-interactive="true"
            className="glass-panel pointer-events-auto mt-20 w-[min(390px,94vw)] rounded-2xl p-4 text-sm"
          >
            <p className="text-xs uppercase tracking-[0.18em] text-mist/75">Editor Mode</p>
            <p className="mt-1 text-xs text-mist/75">Navigate in Free mode, then capture nodes from current camera.</p>

            <div className="mt-3 space-y-2">
              <label className="block text-xs uppercase tracking-[0.1em] text-mist/75">Node ID</label>
              <input
                value={editorNodeId}
                onChange={(event) => setEditorNodeId(event.target.value)}
                className="w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                placeholder="living_02"
              />
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs uppercase tracking-[0.1em] text-mist/75">Room</label>
                <input
                  value={editorRoom}
                  onChange={(event) => setEditorRoom(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                  placeholder="Living Room"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.1em] text-mist/75">FOV</label>
                <input
                  value={editorFov}
                  onChange={(event) => setEditorFov(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                  inputMode="decimal"
                  placeholder="60"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={captureNodeFromCamera}
                className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-white"
              >
                Save Node At Camera
              </button>
              <button
                type="button"
                onClick={() => {
                  const node = nodeMap.get(editorNodeId.trim());
                  if (!node) {
                    return;
                  }

                  navigateToNode(node.id);
                }}
                className="rounded-full border border-white/30 px-3 py-1.5 text-xs uppercase tracking-[0.1em] text-mist/90"
              >
                Go To Node
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editorNodeId.trim()) {
                    return;
                  }

                  setStartNodeId(editorNodeId.trim());
                  setEditorMessage(`Set "${editorNodeId.trim()}" as start node.`);
                }}
                className="rounded-full border border-white/30 px-3 py-1.5 text-xs uppercase tracking-[0.1em] text-mist/90"
              >
                Set As Start
              </button>
            </div>

            <div className="mt-4 border-t border-white/15 pt-3">
              <p className="text-xs uppercase tracking-[0.12em] text-mist/75">Add Hotspot</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-mist/75">Source Node</label>
                  <select
                    value={editorSourceNodeId}
                    onChange={(event) => setEditorSourceNodeId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                  >
                    <option value="">Select...</option>
                    {nodes.map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-mist/75">To Node</label>
                  <select
                    value={editorHotspotToNodeId}
                    onChange={(event) => setEditorHotspotToNodeId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                  >
                    <option value="">Select...</option>
                    {nodes.map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input
                  value={editorHotspotId}
                  onChange={(event) => setEditorHotspotId(event.target.value)}
                  className="w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                  placeholder="hotspot id (optional)"
                />
                <input
                  value={editorHotspotLabel}
                  onChange={(event) => setEditorHotspotLabel(event.target.value)}
                  className="w-full rounded-lg border border-white/25 bg-black/30 px-3 py-2 text-sm outline-none focus-visible:border-accentSoft"
                  placeholder="label (optional)"
                />
              </div>
              <button
                type="button"
                onClick={addHotspotFromView}
                className="mt-2 rounded-full border border-white/30 px-3 py-1.5 text-xs uppercase tracking-[0.1em] text-mist/90"
              >
                Add Hotspot At Current Look Target
              </button>
            </div>

            <div className="mt-4 border-t border-white/15 pt-3">
              <p className="text-xs uppercase tracking-[0.12em] text-mist/75">Export</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={copyNodesJson}
                  className="rounded-full border border-white/30 px-3 py-1.5 text-xs uppercase tracking-[0.1em] text-mist/90"
                >
                  Copy JSON
                </button>
                <button
                  type="button"
                  onClick={downloadNodesJson}
                  className="rounded-full border border-white/30 px-3 py-1.5 text-xs uppercase tracking-[0.1em] text-mist/90"
                >
                  Download JSON
                </button>
              </div>
            </div>

            {editorMessage ? <p className="mt-3 text-xs text-accentSoft">{editorMessage}</p> : null}
          </section>
        </div>
      ) : null}

      <div className="viewer-overlay flex items-end justify-between gap-4 p-4 sm:p-5">
        <div>
          {project.agent ? <AgentCard agent={project.agent} /> : null}
        </div>
        <div>
          {project.property ? <PropertyBar property={project.property} /> : null}
        </div>
      </div>

      <LoadingOverlay
        projectName={project.name}
        posterUrl={project.posterUrl}
        progress={loadProgress}
        visible={showLoading}
        error={errorMessage}
      />
    </main>
  );
}
