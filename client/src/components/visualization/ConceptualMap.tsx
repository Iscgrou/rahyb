import { useEffect, useRef } from "react";
import { VisualData } from "@/types/rahyab";

interface ConceptualMapProps {
  data: VisualData;
  width?: number;
  height?: number;
}

export default function ConceptualMap({ data, width = 400, height = 300 }: ConceptualMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !data.nodes.length) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Set up styling
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Color mapping for node types
    const colors = {
      protocol: '#22d3ee', // primary
      tool: '#fbbf24',     // chart-2
      vulnerability: '#ef4444', // destructive
      concept: '#a855f7',  // accent-like
      solution: '#10b981'  // chart-3
    };

    // Calculate positions for nodes in a circular layout
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.3;

    const nodePositions = new Map();
    data.nodes.forEach((node, index) => {
      const angle = (2 * Math.PI * index) / data.nodes.length;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      nodePositions.set(node.id, { x, y });
    });

    // Draw edges first
    ctx.strokeStyle = '#374151'; // muted
    ctx.lineWidth = 1;
    data.edges.forEach(edge => {
      const fromPos = nodePositions.get(edge.from);
      const toPos = nodePositions.get(edge.to);
      
      if (fromPos && toPos) {
        ctx.beginPath();
        ctx.moveTo(fromPos.x, fromPos.y);
        ctx.lineTo(toPos.x, toPos.y);
        ctx.stroke();
      }
    });

    // Draw nodes
    data.nodes.forEach(node => {
      const pos = nodePositions.get(node.id);
      if (!pos) return;

      const color = colors[node.type as keyof typeof colors] || colors.concept;
      const nodeRadius = 12 + (node.centrality * 8); // Size based on centrality

      // Draw node circle
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, nodeRadius, 0, 2 * Math.PI);
      ctx.fill();

      // Draw node label
      ctx.fillStyle = '#000000'; // Dark text on light background
      ctx.fillText(node.label.substring(0, 3).toUpperCase(), pos.x, pos.y);
    });

  }, [data, width, height]);

  if (!data.nodes.length) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p className="text-sm">منتظر داده‌های نقشه مفهومی...</p>
      </div>
    );
  }

  return (
    <canvas 
      ref={canvasRef} 
      width={width} 
      height={height} 
      className="border border-border rounded-lg bg-muted/20"
      title="نقشه مفهومی RAH-YAB"
    />
  );
}
