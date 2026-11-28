import { ArrowDown, Lightbulb } from 'lucide-react';
import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';

interface TopicNode {
  name: string;
  description: string;
  children?: TopicNode[];
}

interface ConceptMapData {
  mainNode: TopicNode;
}

interface ConceptMapProps {
  data: ConceptMapData;
}

interface PositionedNode extends TopicNode {
  id: string;
  x: number;
  y: number;
  level: number;
  parentId: string | null;
}

interface Connection {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  key: string;
}

interface MousePosition {
  x: number;
  y: number;
}

interface ViewState {
  x: number;
  y: number;
  scale: number;
}

// Layout configuration
const NODE_WIDTH = 180;
const NODE_HEIGHT = 80;
const MAIN_NODE_HEIGHT = 115; // Height for the main (root) node
const HORIZONTAL_GAP = 80; // Gap between levels
const VERTICAL_GAP = 24; // Gap between siblings
const INITIAL_SCALE = 1.0; // Changed from 0.9 to 1.0 (100%)

const ConceptMap: React.FC<ConceptMapProps> = ({ data }) => {
  const [hoveredNode, setHoveredNode] = useState<PositionedNode | null>(null);
  const [mousePosition, setMousePosition] = useState<MousePosition>({ x: 0, y: 0 });
  const [viewState, setViewState] = useState<ViewState>({ x: 0, y: 0, scale: INITIAL_SCALE });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<MousePosition>({ x: 0, y: 0 });
  const viewStartRef = useRef<ViewState>({ x: 0, y: 0, scale: INITIAL_SCALE });
  const containerRef = useRef<HTMLDivElement>(null);

  // Simple hash function for consistent color assignment based on node ID
  const hashString = (str: string): number => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  };

  // Calculate the height of a subtree (for vertical spacing)
  const getSubtreeHeight = useCallback((node: TopicNode, isMain: boolean = false): number => {
    const nodeHeight = isMain ? MAIN_NODE_HEIGHT : NODE_HEIGHT;
    
    if (!node.children || node.children.length === 0) {
      return nodeHeight;
    }
    const childrenHeight = node.children.reduce((sum, child) => {
      return sum + getSubtreeHeight(child, false);
    }, 0);
    const gaps = (node.children.length - 1) * VERTICAL_GAP;
    return Math.max(nodeHeight, childrenHeight + gaps);
  }, []);

  // Generate positioned nodes using a horizontal tree layout
  const { positionedNodes, connections, bounds } = useMemo(() => {
    const nodes: PositionedNode[] = [];
    const conns: Connection[] = [];
    
    let minY = Infinity, maxY = -Infinity, maxX = 0;

    const layoutNode = (
      node: TopicNode,
      parentId: string | null,
      level: number,
      index: number,
      x: number,
      yStart: number,
      yEnd: number
    ): { centerY: number } => {
      const id = parentId === null ? 'main' : `${parentId}-${index}`;
      const isMain = level === 0;
      const nodeHeight = isMain ? MAIN_NODE_HEIGHT : NODE_HEIGHT;
      
      // Center this node in its allocated vertical space
      const centerY = (yStart + yEnd) / 2;
      
      const positionedNode: PositionedNode = {
        ...node,
        id,
        x,
        y: centerY,
        level,
        parentId
      };
      nodes.push(positionedNode);

      // Track bounds
      minY = Math.min(minY, centerY - nodeHeight / 2);
      maxY = Math.max(maxY, centerY + nodeHeight / 2);
      maxX = Math.max(maxX, x + NODE_WIDTH);

      // Layout children
      if (node.children && node.children.length > 0) {
        const childX = x + NODE_WIDTH + HORIZONTAL_GAP;
        
        // Calculate total height needed for all children
        const childHeights = node.children.map(child => getSubtreeHeight(child, false));
        const totalChildHeight = childHeights.reduce((a, b) => a + b, 0) + 
                                  (node.children.length - 1) * VERTICAL_GAP;
        
        // Start children centered around parent's centerY
        let currentY = centerY - totalChildHeight / 2;

        node.children.forEach((child, childIndex) => {
          const childHeight = childHeights[childIndex];
          const childYStart = currentY;
          const childYEnd = currentY + childHeight;
          
          const childResult = layoutNode(
            child,
            id,
            level + 1,
            childIndex,
            childX,
            childYStart,
            childYEnd
          );

          // Create connection
          conns.push({
            fromX: x + NODE_WIDTH,
            fromY: centerY,
            toX: childX,
            toY: childResult.centerY,
            key: `${id}-${id}-${childIndex}`
          });

          currentY = childYEnd + VERTICAL_GAP;
        });
      }

      return { centerY };
    };

    // Start layout from root
    const totalHeight = getSubtreeHeight(data.mainNode, true);
    const startY = 100;
    layoutNode(data.mainNode, null, 0, 0, 100, startY, startY + totalHeight);

    return {
      positionedNodes: nodes,
      connections: conns,
      bounds: { minY, maxY, maxX, width: maxX + 100, height: maxY - minY + 200 }
    };
  }, [data, getSubtreeHeight]);

  // Find max level
  const maxLevel = Math.max(...positionedNodes.map(n => n.level));

  // Center view
  const centerView = useCallback((scale: number) => {
    if (!containerRef.current) return;
    const ch = containerRef.current.clientHeight;
    
    // Center on the root node
    const mainNode = positionedNodes.find(n => n.id === 'main');
    if (!mainNode) return;
    
    const x = 60; // Small left padding
    const y = (ch / 2) - mainNode.y * scale;
    
    setViewState({ x, y, scale });
    viewStartRef.current = { x, y, scale };
  }, [positionedNodes]);

  useEffect(() => {
    centerView(INITIAL_SCALE);
    const handleResize = () => centerView(viewState.scale);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleZoomIn = useCallback(() => {
    setViewState(prev => ({ ...prev, scale: Math.min(prev.scale * 1.2, 2) }));
  }, []);

  const handleZoomOut = useCallback(() => {
    setViewState(prev => ({ ...prev, scale: Math.max(prev.scale / 1.2, 0.3) }));
  }, []);

  const handleResetView = useCallback(() => {
    centerView(INITIAL_SCALE);
  }, [centerView]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;
    setViewState({
      ...viewStartRef.current,
      x: viewStartRef.current.x + deltaX,
      y: viewStartRef.current.y + deltaY
    });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    viewStartRef.current = viewState;
    e.preventDefault();
  }, [viewState]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setViewState(prev => ({
      ...prev,
      scale: Math.min(Math.max(prev.scale * delta, 0.3), 2)
    }));
  }, []);

  // Random color scheme based on node ID (consistent across renders)
  const getNodeColor = (nodeId: string, isMain: boolean): string => {
    if (isMain) {
      return 'bg-[#e1f6fa]'; // Keep main node color consistent
    }
    
    const colors = [
      'bg-rose-100',
      'bg-pink-100',
      'bg-orange-100',
      'bg-fuchsia-100',
      'bg-teal-100',
      'bg-violet-100',
      'bg-indigo-100',
      'bg-blue-100',
      'bg-sky-100',
      'bg-amber-100',
      'bg-cyan-100',
      'bg-purple-100',
      'bg-emerald-100',
      'bg-green-100',
      'bg-lime-100',
      'bg-yellow-100',
      'bg-red-100',
    ];
    
    const hash = hashString(nodeId);
    return colors[hash % colors.length];
  };

  // Generate smooth bezier curve for connections
  const generatePath = (conn: Connection): string => {
    const { fromX, fromY, toX, toY } = conn;
    const midX = (fromX + toX) / 2;
    return `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
  };

  const handleNodeMouseEnter = (node: PositionedNode, event: React.MouseEvent) => {
    setHoveredNode(node);
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  const handleNodeMouseMove = (event: React.MouseEvent) => {
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  const handleNodeMouseLeave = () => setHoveredNode(null);

  return (
    <div className="w-full mx-auto p-8 mt-14">
      <div className="text-center mb-4">
        <h2 className="sm:text-5xl text-3xl font-medium font-serif text-[#635c4b] mb-4">Concept Map</h2>
        <div className="max-w-3xl mx-auto">
          <p className="text-gray-600 text-base leading-relaxed">
            Explore how concepts in this lesson connect and build upon each other.
            {maxLevel > 0 && ` This map has ${maxLevel + 1} levels of depth.`}
          </p>
        </div>
      </div>

      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-600">
          <ArrowDown className="w-4 h-4" />
          <span>Click and drag to navigate • Hover nodes for details • Scroll to zoom</span>
        </div>
      </div>

      <div
        className="mx-auto relative bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] rounded-lg border border-gray-200"
        style={{ maxWidth: '1200px' }}
      >
        {/* Zoom controls */}
        <div className="absolute bg-gray-100 rounded-full top-4 right-4 z-30 flex flex-col gap-1 p-1">
          <button
            onClick={handleZoomIn}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
            title="Zoom In"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button
            onClick={handleZoomOut}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
            title="Zoom Out"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          <button
            onClick={handleResetView}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
            title="Reset View"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {/* Zoom indicator */}
        <div className="absolute top-4 left-4 z-30 bg-gray-100 px-3 py-1 rounded-full text-sm text-gray-600">
          {Math.round(viewState.scale * 100)}%
        </div>

        <div
          ref={containerRef}
          className="relative w-full h-[700px] overflow-hidden rounded-lg"
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onMouseDown={handleMouseDown}
          onWheel={handleWheel}
        >
          <div
            className="absolute pointer-events-none"
            style={{
              transform: `translate(${viewState.x}px, ${viewState.y}px) scale(${viewState.scale})`,
              transformOrigin: '0 0',
              transition: isDragging ? 'none' : 'transform 0.15s ease-out',
              width: bounds.width,
              height: bounds.height
            }}
          >
            {/* Connections */}
            <svg
              className="absolute inset-0"
              width={bounds.width}
              height={bounds.height}
              style={{ overflow: 'visible' }}
            >
              {connections.map((conn) => (
                <path
                  key={conn.key}
                  d={generatePath(conn)}
                  className="stroke-gray-300"
                  fill="none"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              ))}
            </svg>

            {/* Nodes */}
            {positionedNodes.map((node) => {
              const isMain = node.level === 0;
              const bgColor = getNodeColor(node.id, isMain);
              const nodeHeight = isMain ? MAIN_NODE_HEIGHT : NODE_HEIGHT;

              return (
                <div
                  key={node.id}
                  className={`absolute ${bgColor} border border-gray-300 rounded-xl
                             flex flex-col items-center justify-center cursor-pointer
                             transition-all duration-200 hover:scale-105 hover:shadow-lg hover:z-20
                             pointer-events-auto p-3`}
                  style={{
                    left: node.x,
                    top: node.y - nodeHeight / 2,
                    width: NODE_WIDTH,
                    height: nodeHeight,
                    zIndex: hoveredNode?.id === node.id ? 30 : 10
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  onMouseEnter={(e) => handleNodeMouseEnter(node, e)}
                  onMouseMove={handleNodeMouseMove}
                  onMouseLeave={handleNodeMouseLeave}
                >
                  {isMain && (
                    <Lightbulb className="w-5 h-5 text-gray-500 mb-1 flex-shrink-0" />
                  )}
                  <div className={`${isMain ? 'text-sm font-semibold' : 'text-xs font-medium'} text-gray-700 text-center leading-tight`}>
                    {node.name}
                  </div>
                  <div className={`text-[10px] text-gray-500 text-center leading-tight mt-1 ${isMain ? 'line-clamp-3' : 'line-clamp-2'}`}>
                    {node.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {hoveredNode && (
        <div
          className="fixed z-50 bg-gray-800 text-white px-4 py-3 rounded-lg shadow-xl pointer-events-none max-w-xs"
          style={{
            left: Math.min(mousePosition.x + 15, window.innerWidth - 280),
            top: mousePosition.y - 10,
            transform: 'translateY(-100%)'
          }}
        >
          <div className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">
            Level {hoveredNode.level}
          </div>
          <div className="text-sm font-medium mb-1">{hoveredNode.name}</div>
          <div className="text-xs text-gray-300 leading-relaxed">{hoveredNode.description}</div>
        </div>
      )}
    </div>
  );
};

export default ConceptMap;