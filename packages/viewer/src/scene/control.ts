// A narrow bridge from the DOM to the camera, so frame-rate values never touch React state.
export const cameraControl = {
  zoomBy: (_factor: number) => {},
  fit: () => {},
  settle: () => {},
  moving: () => false,
  /** Where a visible part is drawn, in page coordinates. */
  screenOf: (_id: string) => null as null | { x: number; y: number; w: number; h: number },
  onViewport: null as null | ((rect: { x: number; y: number; w: number; h: number }) => void),
  /** Zoom relative to the fitted view, so 100% always means "everything in frame". */
  onZoom: null as null | ((ratio: number) => void),
  /** True once the placed map has drawn: its first frame compiles shaders and can take a while. */
  drawn: false,
  onDrawn: null as null | (() => void),
};
