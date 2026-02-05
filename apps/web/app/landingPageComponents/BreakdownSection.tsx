"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { FileText, Clock, Check, Maximize2, PlayCircle, Lightbulb, ArrowDown, Plus, Minus, RotateCcw } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function BreakdownSection() {
  const topicBreakdownData = [
    { name: "Core Concepts", value: 38, color: "#f59e0b" },
    { name: "Applications", value: 35, color: "#22c55e" },
    { name: "Examples", value: 19, color: "#3b82f6" },
    { name: "Summary", value: 8, color: "#ef4444" },
  ];

  // State for zoom and drag
  const [viewState, setViewState] = useState({ x: 0, y: 0, scale: 1.0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const viewStartRef = useRef({ x: 0, y: 0, scale: 1.0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Center view on mount and resize
  const centerView = useCallback((scale?: number) => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    
    // Use responsive scale for mobile
    const isMobile = cw < 640;
    const initialScale = scale ?? (isMobile ? 2.0 : 1.0);
    
    // For mobile, focus on left side of the map (where main node is)
    // For desktop, center the entire map
    const x = isMobile ? -40 : (cw - 920 * initialScale) / 2;
    const y = (ch - 500 * initialScale) / 2;
    
    setViewState({ x, y, scale: initialScale });
    viewStartRef.current = { x, y, scale: initialScale };
  }, []);

  useEffect(() => {
    centerView();
    const handleResize = () => centerView();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zoom handlers
  const handleZoomIn = useCallback(() => {
    setViewState(prev => ({ ...prev, scale: Math.min(prev.scale * 1.2, 3) }));
  }, []);

  const handleZoomOut = useCallback(() => {
    setViewState(prev => ({ ...prev, scale: Math.max(prev.scale / 1.2, 0.3) }));
  }, []);

  const handleResetView = useCallback(() => {
    centerView();
  }, [centerView]);

  // Drag handlers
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
      scale: Math.min(Math.max(prev.scale * delta, 0.3), 3)
    }));
  }, []);

  return (
    <AnimatedSection className="py-20 mx-auto">
      <div className="max-w-6xl mx-auto px-6">
        <div className="">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" >
                <FileText className="w-4 h-4" style={{ color: COLORS.button }} />
              </div>
              <span className="text-sm font-medium" style={{ color: COLORS.button }}>AI-Powered Feature</span>
            </div>
            <h2 className="text-3xl font-serif text-stone-900 mb-4">AI Video Breakdown</h2>
            <p className="text-stone-600 mb-6 sm:w-[60%]">
              Our AI breaks down any video into its main topics and creates organized
              learning cards you can expand to dive deeper. Visualize how concepts
              connect with an interactive mind map. Use it for revision,
              reinforcing key ideas, or getting a quick overview.
            </p>
            <ul className="space-y-3">
              {[
                "Main topics extracted from the video",
                "Subtopics organized as learning cards with brief explanations",
                "Expandable cards to dive deeper into any topic",
                "Interactive concept map showing how topics connect",
                "Timestamps and durations for each topic",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-stone-600">
                  <Check className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: COLORS.button }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Breakdown Demo */}
          <div className="sm:space-y-6 space-y-10 border rounded-2xl py-6 sm:px-8 px-6">
            {/* Lesson Overview */}
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-stone-500 text-sm mb-4">
                <Clock className="w-4 h-4" />
                42:30
              </div>
              <h3 className="text-2xl font-serif text-stone-700 mb-2">Introduction to Psychology</h3>
              <div className="w-12 h-1 mx-auto rounded-full" style={{ backgroundColor: COLORS.button }} />
            </div>

            <div className="">
              <h4 className="text-lg font-serif text-stone-600 mb-3">Lesson Overview</h4>
              <p className="text-sm text-stone-600 leading-relaxed mb-3">
                This lesson introduces the fundamental concepts of psychology and how it helps us understand human behavior and mental processes. 
                You&apos;ll learn about key psychological theories, major branches of psychology, and how psychological research is conducted. 
                We&apos;ll explore memory formation, behavioral patterns, cognitive biases, and the biological basis of behavior.
              </p>
            </div>

            {/* Topic Breakdown Chart */}
            <div className="text-center">
              <h4 className="text-xl font-serif text-stone-600 mb-1">Topic Breakdown</h4>
              <p className="text-sm text-stone-500 mb-4">How time is distributed across different concepts</p>

              <div className="w-full sm:w-[80%] mx-auto sm:h-[20rem] h-[20rem]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topicBreakdownData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      innerRadius={50}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ value }) => `${value}%`}
                      labelLine={false}
                      style={{ fontWeight: '600' }}
                      className="sm:text-base text-xs"
                    >
                      {topicBreakdownData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb' }} 
                      formatter={(value: number, name: string) => [`${value}%`, name]}
                    />
                    <Legend 
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      iconSize={10}
                      wrapperStyle={{ fontSize: 'clamp(12px, 2.5vw, 14px)' }}
                      formatter={(value: string) => {
                        const entry = topicBreakdownData.find((t) => t.name === value);
                        const color = entry ? entry.color : COLORS.button;
                        return <span style={{ color, fontWeight: 600, marginRight: 8 }}>{value}</span>;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Core Concepts Section */}
            <div className="w-full">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-6 rounded-full bg-emerald-500" />
                <h4 className="text-xl font-serif text-stone-700">Understanding Human Behavior</h4>
              </div>
              <p className="text-sm text-stone-600 mb-4 sm:w-[70%] w-[85%]">
                Exploring the fundamental principles of how the mind works and why people behave the way they do. 
                Psychology combines scientific research with real-world applications to help us understand ourselves 
                and others better.
              </p>

              <div className="grid md:grid-cols-2 gap-4 justify-center">
                <div className="rounded-2xl border border-stone-200 p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h5 className="font-medium font-serif text-stone-700">How Memory Works</h5>
                    <Maximize2 className="w-4 h-4 text-stone-400" />
                  </div>
                  <div className="flex items-center gap-2 text-xs mb-3" style={{ color: COLORS.button }}>
                    <PlayCircle className="w-3 h-3" />
                    <span>2:15</span>
                    <span>•</span>
                    <Clock className="w-3 h-3" />
                    <span>8min</span>
                  </div>
                  <p className="text-sm text-stone-600 mb-3">
                    Understanding the three-stage model of memory: sensory, short-term, and long-term memory systems.
                  </p>
                  <ul className="sm:text-sm text-xs text-stone-600 space-y-1 mb-3">
                    <li><span className="text-emerald-500">•</span> <strong>Sensory memory:</strong> brief storage of sensory information</li>
                    <li><span className="text-emerald-500">•</span> <strong>Short-term memory:</strong> temporary holding (7±2 items)</li>
                    <li><span className="text-emerald-500">•</span> <strong>Long-term memory:</strong> permanent storage through encoding</li>
                  </ul>
                  <div className="flex gap-2">
                    <span className="px-2 py-0.5 bg-[#10b98116] rounded-full border border-[#10b98134] text-xs text-gray-500">Memory</span>
                    <span className="px-2 py-0.5 bg-[#10b98116] rounded-full border border-[#10b98134] text-xs text-gray-500">Cognition</span>
                    <span className="px-2 py-0.5 bg-[#10b98116] rounded-full border border-[#10b98134] text-xs text-gray-500">Brain Science</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-stone-200 p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h5 className="font-medium font-serif text-stone-700">Classical Conditioning</h5>
                    <Maximize2 className="w-4 h-4 text-stone-400" />
                  </div>
                  <div className="flex items-center gap-2 text-xs mb-3" style={{ color: COLORS.button }}>
                    <PlayCircle className="w-3 h-3" />
                    <span>12:30</span>
                    <span>•</span>
                    <Clock className="w-3 h-3" />
                    <span>6min</span>
                  </div>
                  <p className="text-sm text-stone-600 mb-3">
                    How we learn associations between stimuli through Pavlov&apos;s groundbreaking experiments.
                  </p>
                  <ul className="sm:text-sm text-xs text-stone-600 space-y-1 mb-3">
                    <li><span className="text-emerald-500">•</span> <strong>Unconditioned stimulus:</strong> naturally triggers a response</li>
                    <li><span className="text-emerald-500">•</span> <strong>Conditioned stimulus:</strong> learned association develops</li>
                    <li><span className="text-emerald-500">•</span> Used in therapy, advertising, and <strong>habit formation</strong></li>
                  </ul>
                  <div className="flex gap-2">
                    <span className="px-2 py-0.5 bg-[#10b98116] rounded-full border border-[#10b98134] text-xs text-gray-500">Learning</span>
                    <span className="px-2 py-0.5 bg-[#10b98116] rounded-full border border-[#10b98134] text-xs text-gray-500">Behavior</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Concept Map Subsection */}
        <div className="mt-16">
          <div className="text-center mb-4">
            <h3 className="sm:text-4xl text-2xl font-medium font-serif text-gray-600 mb-3">Concept Map</h3>
            <div className="max-w-2xl mx-auto">
              <p className="text-gray-600 text-sm leading-relaxed">
                Explore how concepts in this lesson connect and build upon each other.
                
              </p>
            </div>
          </div>

          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200/40 rounded-full text-sm text-gray-500">
              <ArrowDown className="w-4 h-4" />
              <span>Click and drag to navigate • Hover nodes for details • Scroll to zoom</span>
            </div>
          </div>

          <div
            className="relative bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] rounded-2xl border border-gray-200"
          >
            {/* Zoom Controls */}
            <div className="absolute bg-gray-100 rounded-full top-4 right-4 z-10 flex flex-col gap-1 p-1">
              <button
                onClick={handleZoomIn}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors cursor-pointer"
                title="Zoom In"
              >
                <Plus className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={handleZoomOut}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors cursor-pointer"
                title="Zoom Out"
              >
                <Minus className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={handleResetView}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors cursor-pointer"
                title="Reset View"
              >
                <RotateCcw className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            {/* Zoom Indicator */}
            <div className="absolute top-4 left-4 z-10 bg-gray-100 px-3 py-1 rounded-full text-sm text-gray-600">
              {Math.round(viewState.scale * 100)}%
            </div>

            <div 
              ref={containerRef}
              className="w-full sm:h-[550px] h-[380px] overflow-hidden rounded-lg p-6 flex items-center justify-center"
              style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              onMouseDown={handleMouseDown}
              onWheel={handleWheel}
            >
              <div
                className="pointer-events-none"
                style={{
                  transform: `translate(${viewState.x}px, ${viewState.y}px) scale(${viewState.scale})`,
                  transformOrigin: '0 0',
                  transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                  width: 920,
                  height: 580
                }}
              >
              <svg className="w-full h-full" viewBox="0 0 920 580" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Level 0 → Level 1 */}
                <path d="M 200 326 C 235 326, 235 135, 270 135" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 200 326 C 235 326, 235 324, 270 324" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 200 326 C 235 326, 235 519, 270 519" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Human Behavior → Level 2 */}
                <path d="M 430 135 C 465 135, 465 59, 500 59" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 430 135 C 465 135, 465 144, 500 144" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 430 135 C 465 135, 465 203, 500 203" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Memory & Cognition → Level 2 */}
                <path d="M 430 324 C 465 324, 465 268, 500 268" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 430 324 C 465 324, 465 379, 500 379" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Research Methods → Level 2 */}
                <path d="M 430 519 C 465 519, 465 519, 500 519" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Classical Conditioning → Level 3 */}
                <path d="M 650 59 C 685 59, 685 33, 720 33" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 650 59 C 685 59, 685 85, 720 85" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Social Influence → Level 3 */}
                <path d="M 650 203 C 685 203, 685 203, 720 203" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Long-term Memory → Level 3 */}
                <path d="M 650 379 C 685 379, 685 327, 720 327" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 650 379 C 685 379, 685 379, 720 379" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 650 379 C 685 379, 685 431, 720 431" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Experimental Design → Level 3 */}
                <path d="M 650 519 C 685 519, 685 493, 720 493" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />
                <path d="M 650 519 C 685 519, 685 545, 720 545" stroke="#d6d3d1" strokeWidth="2" strokeDasharray="6 4" />

                {/* Level 0 - Root */}
                <rect x="20" y="289" width="180" height="74" rx="12" fill="#e1f6fa" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="20" y="289" width="180" height="74">
                  <div className="flex flex-col items-center justify-center h-full px-3">
                    <Lightbulb className="w-4 h-4 text-gray-500 mb-1" />
                    <p className="text-[11px] font-semibold text-gray-700 text-center leading-tight">Introduction to Psychology</p>
                    <p className="text-[9px] text-gray-500 text-center leading-tight mt-0.5">Fundamentals of the mind</p>
                  </div>
                </foreignObject>

                {/* Level 1 - Human Behavior */}
                <rect x="270" y="105" width="160" height="60" rx="12" fill="#ffe4e6" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="270" y="105" width="160" height="60">
                  <div className="flex flex-col items-center justify-center h-full px-3">
                    <p className="text-[11px] font-medium text-gray-700 text-center leading-tight">Human Behavior</p>
                    <p className="text-[9px] text-gray-500 text-center leading-tight mt-1">Why people act the way they do</p>
                  </div>
                </foreignObject>

                {/* Level 1 - Memory & Cognition */}
                <rect x="270" y="294" width="160" height="60" rx="12" fill="#fef3c7" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="270" y="294" width="160" height="60">
                  <div className="flex flex-col items-center justify-center h-full px-3">
                    <p className="text-[11px] font-medium text-gray-700 text-center leading-tight">Memory &amp; Cognition</p>
                    <p className="text-[9px] text-gray-500 text-center leading-tight mt-1">How the brain processes info</p>
                  </div>
                </foreignObject>

                {/* Level 1 - Research Methods */}
                <rect x="270" y="489" width="160" height="60" rx="12" fill="#dbeafe" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="270" y="489" width="160" height="60">
                  <div className="flex flex-col items-center justify-center h-full px-3">
                    <p className="text-[11px] font-medium text-gray-700 text-center leading-tight">Research Methods</p>
                    <p className="text-[9px] text-gray-500 text-center leading-tight mt-1">How psychological studies work</p>
                  </div>
                </foreignObject>

                {/* Level 2 - Classical Conditioning */}
                <rect x="500" y="33" width="150" height="52" rx="10" fill="#fce7f3" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="500" y="33" width="150" height="52">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">Classical Conditioning</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Learning through associations</p>
                  </div>
                </foreignObject>

                {/* Level 2 - Behavioral Patterns (leaf) */}
                <rect x="500" y="118" width="150" height="52" rx="10" fill="#f3e8ff" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="500" y="118" width="150" height="52">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">Behavioral Patterns</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Habits and repeated actions</p>
                  </div>
                </foreignObject>

                {/* Level 2 - Social Influence */}
                <rect x="500" y="177" width="150" height="52" rx="10" fill="#ffedd5" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="500" y="177" width="150" height="52">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">Social Influence</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">How others shape behavior</p>
                  </div>
                </foreignObject>

                {/* Level 2 - Sensory Memory (leaf) */}
                <rect x="500" y="242" width="150" height="52" rx="10" fill="#ecfccb" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="500" y="242" width="150" height="52">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">Sensory Memory</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Brief storage of stimuli</p>
                  </div>
                </foreignObject>

                {/* Level 2 - Long-term Memory */}
                <rect x="500" y="353" width="150" height="52" rx="10" fill="#cffafe" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="500" y="353" width="150" height="52">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">Long-term Memory</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Permanent knowledge storage</p>
                  </div>
                </foreignObject>

                {/* Level 2 - Experimental Design */}
                <rect x="500" y="493" width="150" height="52" rx="10" fill="#e0e7ff" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="500" y="493" width="150" height="52">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">Experimental Design</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Structuring valid studies</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Pavlov's Dogs */}
                <rect x="720" y="10" width="140" height="46" rx="8" fill="#fef3c7" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="10" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Pavlov&apos;s Dogs</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Stimulus-response learning</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Phobia Treatment */}
                <rect x="720" y="62" width="140" height="46" rx="8" fill="#ffe4e6" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="62" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Phobia Treatment</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Systematic desensitization</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Conformity */}
                <rect x="720" y="180" width="140" height="46" rx="8" fill="#dbeafe" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="180" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Conformity</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Adjusting to group norms</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Encoding */}
                <rect x="720" y="304" width="140" height="46" rx="8" fill="#fce7f3" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="304" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Encoding</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Converting info to memory</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Retrieval */}
                <rect x="720" y="356" width="140" height="46" rx="8" fill="#f3e8ff" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="356" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Retrieval</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Accessing stored memories</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Storage */}
                <rect x="720" y="408" width="140" height="46" rx="8" fill="#ffedd5" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="408" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Storage</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Maintaining information</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Variables */}
                <rect x="720" y="470" width="140" height="46" rx="8" fill="#ecfccb" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="470" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Variables</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Independent &amp; dependent</p>
                  </div>
                </foreignObject>

                {/* Level 3 - Control Groups */}
                <rect x="720" y="522" width="140" height="46" rx="8" fill="#cffafe" stroke="#d1d5db" strokeWidth="1" />
                <foreignObject x="720" y="522" width="140" height="46">
                  <div className="flex flex-col items-center justify-center h-full px-2">
                    <p className="text-[9px] font-medium text-gray-700 text-center leading-tight">Control Groups</p>
                    <p className="text-[8px] text-gray-500 text-center leading-tight mt-0.5">Baseline comparisons</p>
                  </div>
                </foreignObject>
              </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
