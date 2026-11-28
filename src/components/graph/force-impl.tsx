"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import ForceGraph2D from "react-force-graph-2d";

/** next/dynamic doesn't forward refs, so the ref travels as a prop. */
export default function ForceImpl({ fgRef, ...props }: any) {
  return <ForceGraph2D ref={fgRef} {...props} />;
}
