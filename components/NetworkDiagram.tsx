import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { Activity, CPMResult, CalculatedActivity } from '../types';

interface NetworkDiagramProps {
    activities: Activity[];
    cpmResult: CPMResult;
}

const VIRTUAL_START_ID = 'Start';
const VIRTUAL_FINISH_ID = 'Finish';


const NetworkDiagram: React.FC<NetworkDiagramProps> = ({ activities, cpmResult }) => {
    const d3Container = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        if (!activities.length || !cpmResult.activities.size || !d3Container.current) return;

        const container = d3.select(d3Container.current);
        const width = d3Container.current.clientWidth;
        const height = 500;

        container.selectAll("*").remove(); // Clear previous render

        const svg = container
            .attr('viewBox', `0 0 ${width} ${height}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        
        const g = svg.append("g");
        
        // Fix: Define a type for nodes to help with D3 type inference.
        type Node = { id: string };

        const nodes: Node[] = Array.from(cpmResult.activities.values()).map(a => ({ id: a.id }));
        const links: { source: string; target: string; }[] = [];
        cpmResult.activities.forEach(a => {
            a.dependencies.forEach(dep => {
                links.push({ source: dep, target: a.id });
            });
        });

        // --- Start of Layout Calculation ---

        // 1. Calculate the level of each node for hierarchical layout
        const levels = new Map<string, number>();
        cpmResult.calculationOrder.forEach(nodeId => {
            const node = cpmResult.activities.get(nodeId);
            if (!node) return;

            if (node.dependencies.length === 0) { // Should be the virtual start node
                levels.set(nodeId, 0);
            } else {
                const maxParentLevel = Math.max(0, ...node.dependencies.map(depId => levels.get(depId) ?? -1));
                levels.set(nodeId, maxParentLevel + 1);
            }
        });
        
        // Ensure finish node gets the highest level
        const finishNode = cpmResult.activities.get(VIRTUAL_FINISH_ID);
        if (finishNode) {
            const maxParentLevel = Math.max(0, ...finishNode.dependencies.map(depId => levels.get(depId) ?? -1));
            levels.set(VIRTUAL_FINISH_ID, maxParentLevel + 1);
        }

        const maxLevel = Math.max(0, ...Array.from(levels.values()));

        // 2. Determine the x-position for each node based on its level
        const horizontalMargin = 100;
        const drawingWidth = width - (horizontalMargin * 2);
        const horizontalSpacing = maxLevel > 0 ? drawingWidth / maxLevel : 0;

        const getXPosition = (d: { id: string }) => {
            const level = levels.get(d.id) ?? 0;
            return horizontalMargin + (level * horizontalSpacing);
        };
        
        // --- End of Layout Calculation ---

        // Fix: Provide a generic type to forceSimulation to ensure correct type inference for nodes.
        const simulation = d3.forceSimulation<Node>(nodes)
            .force("link", d3.forceLink(links).id(d => d.id).distance(180).strength(0.6))
            .force("charge", d3.forceManyBody().strength(-700))
            .force("collide", d3.forceCollide().radius(80).strength(1)) // Strong collision to prevent overlap
            .force("x", d3.forceX<Node>(d => getXPosition(d)).strength(1)) // Strong force to arrange horizontally
            .force("y", d3.forceY(height / 2).strength(0.08)) // Weaker force to center vertically
            .on("tick", ticked);

        // Arrowhead marker
        const defs = svg.append("defs");
        defs.append("marker")
            .attr("id", "arrow")
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 10) // Adjusted for new node sizes
            .attr("refY", 0)
            .attr("markerWidth", 6)
            .attr("markerHeight", 6)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", "#6b7280");
        
        defs.append("linearGradient")
            .attr("id", "start-finish-gradient")
            .attr("x1", "0%").attr("y1", "0%")
            .attr("x2", "100%").attr("y2", "100%")
            .html(`<stop offset="0%" style="stop-color:#14b8a6;stop-opacity:0.5" />
                   <stop offset="100%" style="stop-color:#3b82f6;stop-opacity:0.5" />`);


        const link = g.append("g")
            .attr("stroke-opacity", 0.7)
            .selectAll("path")
            .data(links)
            .join("path")
            .attr("stroke-width", d => {
                 const sourceNode = cpmResult.activities.get(((d.source as unknown) as Node).id);
                 const targetNode = cpmResult.activities.get(((d.target as unknown) as Node).id);
                 return sourceNode?.isCritical && targetNode?.isCritical ? 3 : 1.5;
            })
            .attr("stroke", d => {
                const sourceNode = cpmResult.activities.get(((d.source as unknown) as Node).id);
                const targetNode = cpmResult.activities.get(((d.target as unknown) as Node).id);
                return sourceNode?.isCritical && targetNode?.isCritical ? "#f472b6" : "#6b7280";
            })
            .attr("marker-end", "url(#arrow)");


        const node = g.append("g")
            .selectAll("g")
            .data(nodes)
            .join("g")
            .call(drag(simulation) as any);

        const isVirtualNode = (d: { id: string }) => d.id === VIRTUAL_START_ID || d.id === VIRTUAL_FINISH_ID;

        // Regular Activity Nodes
        const activityNodes = node.filter(d => !isVirtualNode(d));
        activityNodes.append("rect")
            .attr("width", 140).attr("height", 80)
            .attr("x", -70).attr("y", -40)
            .attr("rx", 8).attr("ry", 8)
            .attr("fill", d => cpmResult.activities.get(d.id)?.isCritical ? "rgb(134 25 143 / 0.5)" : "rgb(31 41 55 / 0.7)")
            .attr("stroke", d => cpmResult.activities.get(d.id)?.isCritical ? "#db2777" : "#4b5563")
            .attr("stroke-width", 2.5);
        
        // AON Layout for regular nodes
        const addText = (selection: any, text: (d: any) => string, x: number, y: number, anchor = "middle", size = "12px", weight = "normal", color = "#cbd5e1") => {
            selection.append("text")
                .attr("x", x).attr("y", y)
                .attr("text-anchor", anchor)
                .attr("fill", color)
                .attr("font-size", size)
                .attr("font-weight", weight)
                .text(text);
        };
        
        const actData = (d: { id: string }) => cpmResult.activities.get(d.id) as CalculatedActivity;

        addText(activityNodes, d => `ES: ${actData(d).es}`, -60, -25, "start");
        addText(activityNodes, d => `D: ${actData(d).duration}`, 0, -25);
        addText(activityNodes, d => `EF: ${actData(d).ef}`, 60, -25, "end");

        addText(activityNodes, d => actData(d).id, 0, 5, "middle", "16px", "bold", "#fff");

        addText(activityNodes, d => `LS: ${actData(d).ls}`, -60, 30, "start");
        addText(activityNodes, d => `S: ${actData(d).slack}`, 0, 30);
        addText(activityNodes, d => `LF: ${actData(d).lf}`, 60, 30, "end");
        

        // Virtual Start/Finish Nodes
        const virtualNodes = node.filter(isVirtualNode);
        virtualNodes.append("ellipse")
            .attr("rx", 60).attr("ry", 30)
            .attr("fill", "url(#start-finish-gradient)")
            .attr("stroke", "#14b8a6")
            .attr("stroke-width", 2.5);
        
        virtualNodes.append("text")
             .attr("text-anchor", "middle")
             .attr("dy", "0.3em")
             .attr("fill", "#e5e7eb")
             .attr("font-size", "16px")
             .attr("font-weight", "bold")
             .text(d => d.id);


        function ticked() {
            link.attr("d", d => {
                const source = d.source as d3.SimulationNodeDatum & Node;
                const target = d.target as d3.SimulationNodeDatum & Node;

                const dx = target.x! - source.x!;
                const dy = target.y! - source.y!;
                const dr = Math.sqrt(dx * dx + dy * dy);

                // For virtual nodes (ovals), we need to find the intersection point
                const isSourceVirtual = isVirtualNode({id: source.id});
                const isTargetVirtual = isVirtualNode({id: target.id});

                let sourceX, sourceY, targetX, targetY;

                if (isSourceVirtual) {
                    const angle = Math.atan2(dy, dx);
                    sourceX = source.x! + 60 * Math.cos(angle);
                    sourceY = source.y! + 30 * Math.sin(angle);
                } else {
                    sourceX = source.x! + Math.max(-70, Math.min(70, dx * 70 / dr));
                    sourceY = source.y! + Math.max(-40, Math.min(40, dy * 40 / dr));
                }

                if (isTargetVirtual) {
                    const angle = Math.atan2(-dy, -dx);
                    targetX = target.x! + 60 * Math.cos(angle);
                    targetY = target.y! + 30 * Math.sin(angle);
                } else {
                    targetX = target.x! - Math.max(-70, Math.min(70, dx * 70 / dr));
                    targetY = target.y! - Math.max(-40, Math.min(40, dy * 40 / dr));
                }
                
                return `M${sourceX},${sourceY}L${targetX},${targetY}`;
            });

            node.attr("transform", d => `translate(${(d as any).x},${(d as any).y})`);
        }
        
        function drag(simulation: d3.Simulation<d3.SimulationNodeDatum, undefined>) {
            function dragstarted(event: d3.D3DragEvent<Element, any, any>, d: any) {
                if (!event.active) simulation.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            }
            
            function dragged(event: d3.D3DragEvent<Element, any, any>, d: any) {
                d.fx = event.x;
                d.fy = event.y;
            }
            
            function dragended(event: d3.D3DragEvent<Element, any, any>, d: any) {
                if (!event.active) simulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            }
            
            return d3.drag()
                .on("start", dragstarted)
                .on("drag", dragged)
                .on("end", dragended);
        }

        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.1, 4])
            .on('zoom', (event) => {
                g.attr('transform', event.transform);
            });

        svg.call(zoom);

    }, [activities, cpmResult]);

    return (
        <div className="bg-gray-800/50 p-6 rounded-lg shadow-lg border border-gray-700">
            <h2 className="text-2xl font-bold mb-4 text-purple-300">Project Network Diagram</h2>
            <div className="w-full h-[500px] bg-gray-900/50 rounded-md overflow-hidden">
                <svg ref={d3Container} className="w-full h-full"></svg>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-sm text-gray-400">
                <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-sm bg-purple-900/50 border border-pink-500"></div>
                    <span>Critical Activity</span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-sm bg-gray-800/70 border border-gray-600"></div>
                    <span>Non-Critical Activity</span>
                </div>
                 <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-full bg-teal-500/20 border border-teal-400"></div>
                    <span>Start/Finish</span>
                </div>
            </div>
        </div>
    );
};

export default NetworkDiagram;