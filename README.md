# Web Viewer: Gaussian Splat Room Tours

Production-ready Next.js + TypeScript app for apartment virtual tours using a PlayCanvas-based Gaussian Splat renderer with hotspot-driven navigation UX.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- PlayCanvas runtime via:
  - `@playcanvas/react@0.9.1`
  - `playcanvas@2.11.1`
- Runtime schema validation: `zod`

## Features

- Projects dashboard at `/`
- Tour viewer at `/tours/[id]`
- Node-based teleport navigation using hotspots
- Smooth interruptible camera transitions (500-900ms)
- Optional fade-through transitions
- Tour mode (drag look + hotspot movement)
- Optional free explore mode (drag look + WASD/QE)
- Quality tiers (`high` / `mobile`) with auto-detection and manual toggle
- Loading UI with progress and poster image
- Per-node thumbnail strip navigation
- Optional in-viewer editor mode to capture nodes/hotspots and export `nodes.json`
  - In editor mode: use `+` card in thumbnail strip to add a node at current camera position
  - In editor mode: hover node card to reveal `x` and remove a tour point

## Local Setup

```bash
pnpm install
pnpm dev
```

Build for production:

```bash
pnpm build
pnpm start
```

Utility checks:

```bash
pnpm typecheck
pnpm test
```

## Project Structure

- `app/` Next.js routes and layout
- `components/tour/` viewer, overlays, scene integration
- `lib/data/projects.ts` hardcoded project list (v1, no backend)
- `lib/tour/` camera controller, projection math, schema/typing
- `public/data/<project>/nodes.json` tour graph data

## Tour Data Schema (`nodes.json`)

Validated at runtime in `lib/tour/schema.ts`.

```json
{
  "version": 1,
  "startNodeId": "living_01",
  "nodes": [
    {
      "id": "living_01",
      "room": "Living Room",
      "pos": [1.2, 1.6, -0.8],
      "lookAt": [2.1, 1.4, 0.3],
      "fov": 60,
      "thumb": "/images/your-project/thumbs/living_01.jpg",
      "hotspots": [
        {
          "id": "to_kitchen",
          "label": "Kitchen",
          "anchor": [2.4, 1.2, 0.1],
          "toNodeId": "kitchen_01"
        }
      ]
    }
  ]
}
```

## Add a New Project

1. Add project assets:
- Splat files on CDN/object storage (do not bundle large files in Next build)
- `nodes.json` under `public/data/<project>/nodes.json`
- Optional poster and node thumbs under `public/images/<project>/`

2. Register project in `lib/data/projects.ts`:
- `id`, `name`, `nodesUrl`
- `splatUrlHigh` and/or `splatUrlMobile` (or single `splatUrl`)
- optional `posterUrl`, `defaultQuality`

3. Open `/` and launch `/tours/<id>`.

## Quality Modes

Quality selection resolves splat URL by tier:

- `high` -> `splatUrlHigh` (fallback `splatUrl`)
- `mobile` -> `splatUrlMobile` (fallback `splatUrl`)

Auto-selection heuristic defaults to `mobile` for coarse pointers, mobile user agents, low memory, or small viewports.

## Caching Recommendations (Vercel/CDN)

Serve splat and node assets with long-lived immutable caching:

- Splat blobs (`.sog`, `.ply`, etc.):
  - `Cache-Control: public, max-age=31536000, immutable`
- `nodes.json`:
  - versioned filename preferred (`nodes.v1.json`) + long cache
  - or short TTL if edited in place

For Vercel static headers, use `next.config.ts` `headers()` or CDN-level rules.

## Splat Optimization Notes

- Export dedicated mobile variants with reduced point count.
- Keep camera nodes close to likely user paths; avoid overly long jumps.
- Use per-room node spacing for predictable teleport flow.
- Prefer preprocessed/optimized splat formats where supported (for example `.sog`).

## Current Sample Project

- Demo project id: `demo-loft`
- Uses PlayCanvas sample splats (high/mobile URLs) and local `nodes.json`.
