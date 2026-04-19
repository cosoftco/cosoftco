/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { 
  Calculator, 
  ArrowUp, 
  Activity, 
  Copy, 
  CheckCircle2, 
  AlertCircle,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { 
  calculateBeam, 
  pythonCode, 
  csharpCode, 
  javaCode, 
  BeamInputs, 
  PointLoad, 
  DistributedLoad, 
  MomentLoad 
} from './lib/beamLogic';
import { motion, AnimatePresence } from 'motion/react';

const INITIAL_LOADS: BeamInputs = {
  L: 10,
  pointLoads: [
    { id: '1', x: 8, magnitude: -10 } // Negative for upwards P
  ],
  distLoads: [
    { id: '2', startX: 2, endX: 6, qStart: 5, qEnd: 5 }
  ],
  momentLoads: [],
  dx: 0.1
};

const BeamSketch = ({ inputs }: { inputs: BeamInputs }) => {
  const L = inputs.L || 1;
  const padding = 60;
  const width = 800;
  const height = 160;
  const activeWidth = width - 2 * padding;
  const beamY = height - 60;

  const mapX = (x: number) => padding + (x / L) * activeWidth;

  return (
    <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_4px_rgba(0,0,0,0.02)] mb-8">
      <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-2">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Static Model Visualization</h3>
        <span className="text-[10px] text-slate-400 font-mono">Beam Length: {L}m</span>
      </div>
      <div className="relative overflow-visible">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          {/* Beam Line */}
          <line 
            x1={padding} y1={beamY} x2={width - padding} y2={beamY} 
            stroke="#475569" strokeWidth="6" strokeLinecap="round" 
          />
          
          {/* Supports */}
          <g>
            {/* Support A (Hinged) */}
            <path d={`M ${padding} ${beamY} l -10 20 h 20 z`} fill="none" stroke="#475569" strokeWidth="2" />
            <line x1={padding - 15} y1={beamY + 20} x2={padding + 15} y2={beamY + 20} stroke="#475569" strokeWidth="2" />
            <text x={padding} y={beamY + 35} textAnchor="middle" className="text-[10px] font-bold fill-slate-400">A</text>
            
            {/* Support B (Roller) */}
            <circle cx={mapX(L)} cy={beamY + 10} r="8" fill="none" stroke="#475569" strokeWidth="2" />
            <line x1={mapX(L) - 15} y1={beamY + 18} x2={mapX(L) + 15} y2={beamY + 18} stroke="#475569" strokeWidth="2" />
            <text x={mapX(L)} y={beamY + 35} textAnchor="middle" className="text-[10px] font-bold fill-slate-400">B</text>
          </g>

          {/* Distributed Loads */}
          {inputs.distLoads.map((d, i) => {
            const x1 = mapX(d.startX);
            const x2 = mapX(d.endX);
            const h1 = Math.min(Math.abs(d.qStart) * 5, 40);
            const h2 = Math.min(Math.abs(d.qEnd) * 5, 40);
            const isUp = d.qStart < 0 || d.qEnd < 0;
            
            return (
              <g key={d.id} className="opacity-80">
                <path 
                  d={`M ${x1} ${beamY} L ${x1} ${beamY - (isUp ? -h1 : h1)} L ${x2} ${beamY - (isUp ? -h2 : h2)} L ${x2} ${beamY} Z`}
                  fill={isUp ? "#10b98122" : "#f43f5e22"}
                  stroke={isUp ? "#10b981" : "#f43f5e"}
                  strokeWidth="1"
                />
                <text x={(x1 + x2) / 2} y={beamY - (isUp ? -h1 - 15 : h1 + 10)} textAnchor="middle" className="text-[9px] fill-slate-500 font-bold">q</text>
              </g>
            );
          })}

          {/* Point Loads */}
          {inputs.pointLoads.map((p, i) => {
            const x = mapX(p.x);
            const mag = p.magnitude;
            const isUp = mag < 0;
            const h = 40;
            return (
              <g key={p.id}>
                <line 
                  x1={x} y1={isUp ? beamY + h : beamY - h} 
                  x2={x} y2={beamY} 
                  stroke="#ef4444" strokeWidth="2" 
                />
                <path 
                  d={isUp ? `M ${x} ${beamY} l -4 8 h 8 z` : `M ${x} ${beamY} l -4 -8 h 8 z`} 
                  fill="#ef4444" 
                />
                <text x={x} y={isUp ? beamY + h + 12 : beamY - h - 5} textAnchor="middle" className="text-[9px] fill-red-600 font-bold">P ({Math.abs(mag)})</text>
              </g>
            );
          })}

          {/* Moments */}
          {inputs.momentLoads.map((m, i) => {
            const x = mapX(m.x);
            const isPositive = m.magnitude > 0;
            return (
              <g key={m.id} transform={`translate(${x}, ${beamY})`}>
                <path 
                  d={isPositive ? "M -15 -5 A 15 15 0 1 1 15 -5" : "M 15 -5 A 15 15 0 1 0 -15 -5"}
                  fill="none" stroke="#a855f7" strokeWidth="2" strokeDasharray="2 1"
                />
                <path 
                  d={isPositive ? "M 15 -5 l 4 -4 l -4 8 z" : "M -15 -5 l -4 -4 l 4 8 z"}
                  fill="#a855f7"
                />
                <text y="-25" textAnchor="middle" className="text-[9px] fill-purple-600 font-bold">M ({Math.abs(m.magnitude)})</text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default function App() {
  const [inputs, setInputs] = useState<BeamInputs>(INITIAL_LOADS);
  const [activeTab, setActiveTab] = useState<'charts' | 'code'>('charts');
  const [codeType, setCodeType] = useState<'python' | 'csharp' | 'java'>('python');
  const [collapsed, setCollapsed] = useState({ point: false, dist: false, moment: false });

  const results = useMemo(() => calculateBeam(inputs), [inputs]);

  const handleLChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputs(prev => ({ ...prev, L: parseFloat(e.target.value) || 0 }));
  };

  const handleDxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputs(prev => ({ ...prev, dx: parseFloat(e.target.value) || 0.1 }));
  };

  const addPointLoad = () => {
    const newLoad: PointLoad = { id: Math.random().toString(36).substr(2, 9), x: inputs.L / 2, magnitude: 10 };
    setInputs(prev => ({ ...prev, pointLoads: [...prev.pointLoads, newLoad] }));
  };

  const addDistLoad = () => {
    const newLoad: DistributedLoad = { 
      id: Math.random().toString(36).substr(2, 9), 
      startX: 0, 
      endX: inputs.L / 2, 
      qStart: 5, 
      qEnd: 5 
    };
    setInputs(prev => ({ ...prev, distLoads: [...prev.distLoads, newLoad] }));
  };

  const addMomentLoad = () => {
    const newLoad: MomentLoad = { id: Math.random().toString(36).substr(2, 9), x: inputs.L / 2, magnitude: 10 };
    setInputs(prev => ({ ...prev, momentLoads: [...prev.momentLoads, newLoad] }));
  };

  const updateLoad = (type: 'point' | 'dist' | 'moment', id: string, field: string, value: number) => {
    setInputs(prev => {
      const fieldName = type === 'point' ? 'pointLoads' : type === 'dist' ? 'distLoads' : 'momentLoads';
      return {
        ...prev,
        [fieldName]: (prev[fieldName] as any[]).map(item => item.id === id ? { ...item, [field]: value } : item)
      };
    });
  };

  const removeLoad = (type: 'point' | 'dist' | 'moment', id: string) => {
    setInputs(prev => {
      const fieldName = type === 'point' ? 'pointLoads' : type === 'dist' ? 'distLoads' : 'momentLoads';
      return {
        ...prev,
        [fieldName]: (prev[fieldName] as any[]).filter(item => item.id !== id)
      };
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const currentCode = useMemo(() => {
    switch (codeType) {
      case 'python': return pythonCode(inputs);
      case 'csharp': return csharpCode(inputs);
      case 'java': return javaCode(inputs);
    }
  }, [codeType, inputs]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="h-16 bg-slate-900 text-white flex items-center justify-between px-8 shrink-0 shadow-lg sticky top-0 z-20">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center">
            <Calculator className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">BeamAnalysis <span className="text-blue-400 font-normal">v1.2.0</span></h1>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-slate-400 text-sm hidden md:inline">SI Units (m, kN)</span>
          <button className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-sm font-medium transition-colors">Generate Report</button>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 md:p-8 grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Left Control Panel */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden p-6 flex flex-col space-y-6">
            <div>
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">General Config</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Total L (m)</label>
                  <input 
                    type="number" 
                    value={inputs.L} 
                    onChange={handleLChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">dx (Step)</label>
                  <input 
                    type="number" 
                    value={inputs.dx} 
                    onChange={handleDxChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            {/* Point Loads Section */}
            <div className="border-b border-slate-100">
              <button 
                onClick={() => setCollapsed(p => ({ ...p, point: !p.point }))}
                className="w-full py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500" /> Point Loads
                </span>
                {collapsed.point ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
              </button>
              <AnimatePresence>
                {!collapsed.point && (
                  <motion.div 
                    initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                    className="pb-4 space-y-3 overflow-hidden"
                  >
                    {inputs.pointLoads.map(p => (
                      <div key={p.id} className="flex items-end gap-2 px-1">
                        <div className="flex-1">
                          <label className="block text-[10px] font-medium text-slate-400 mb-1 tracking-tight">Pos (x)</label>
                          <input type="number" value={p.x} onChange={(e) => updateLoad('point', p.id, 'x', parseFloat(e.target.value) || 0)} className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs font-mono" />
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] font-medium text-slate-400 mb-1 tracking-tight">Mag (+Down)</label>
                          <input type="number" value={p.magnitude} onChange={(e) => updateLoad('point', p.id, 'magnitude', parseFloat(e.target.value) || 0)} className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs font-mono" />
                        </div>
                        <button onClick={() => removeLoad('point', p.id)} className="p-1.5 text-slate-400 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button onClick={addPointLoad} className="w-full py-2 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                      <Plus className="w-3 h-3" /> Add Point Load
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Distributed Loads Section */}
            <div className="border-b border-slate-100">
              <button 
                onClick={() => setCollapsed(p => ({ ...p, dist: !p.dist }))}
                className="w-full py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" /> Distributed Loads
                </span>
                {collapsed.dist ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
              </button>
              <AnimatePresence>
                {!collapsed.dist && (
                  <motion.div 
                    initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                    className="pb-4 space-y-4 overflow-hidden"
                  >
                    {inputs.distLoads.map(d => (
                      <div key={d.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg relative">
                        <button onClick={() => removeLoad('dist', d.id)} className="absolute top-2 right-2 text-slate-400 hover:text-red-500">
                          <Trash2 className="w-3 h-3" />
                        </button>
                        <div className="grid grid-cols-2 gap-3 mb-2">
                          <div>
                            <label className="block text-[10px] font-medium text-red-500 mb-1 uppercase tracking-tight">Start (x)</label>
                            <input type="number" value={d.startX} onChange={(e) => updateLoad('dist', d.id, 'startX', parseFloat(e.target.value) || 0)} className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono" />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-red-500 mb-1 uppercase tracking-tight">End (x)</label>
                            <input type="number" value={d.endX} onChange={(e) => updateLoad('dist', d.id, 'endX', parseFloat(e.target.value) || 0)} className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-medium text-slate-400 mb-1">qStart</label>
                            <input type="number" value={d.qStart} onChange={(e) => updateLoad('dist', d.id, 'qStart', parseFloat(e.target.value) || 0)} className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono" />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-slate-400 mb-1">qEnd</label>
                            <input type="number" value={d.qEnd} onChange={(e) => updateLoad('dist', d.id, 'qEnd', parseFloat(e.target.value) || 0)} className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono" />
                          </div>
                        </div>
                      </div>
                    ))}
                    <button onClick={addDistLoad} className="w-full py-2 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                       <Plus className="w-3 h-3" /> Add Distributed Load
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Moments Section */}
            <div>
              <button 
                onClick={() => setCollapsed(p => ({ ...p, moment: !p.moment }))}
                className="w-full py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-500" /> Moments
                </span>
                {collapsed.moment ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
              </button>
              <AnimatePresence>
                {!collapsed.moment && (
                  <motion.div 
                    initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                    className="pb-4 space-y-3 overflow-hidden"
                  >
                    {inputs.momentLoads.map(m => (
                      <div key={m.id} className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-medium text-slate-400 mb-1">Pos (x)</label>
                          <input type="number" value={m.x} onChange={(e) => updateLoad('moment', m.id, 'x', parseFloat(e.target.value) || 0)} className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs font-mono" />
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] font-medium text-slate-400 mb-1">Mag (CW)</label>
                          <input type="number" value={m.magnitude} onChange={(e) => updateLoad('moment', m.id, 'magnitude', parseFloat(e.target.value) || 0)} className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs font-mono" />
                        </div>
                        <button onClick={() => removeLoad('moment', m.id)} className="p-1.5 text-slate-400 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button onClick={addMomentLoad} className="w-full py-2 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                      <Plus className="w-3 h-3" /> Add Moment
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="pt-4">
            <button className="w-full bg-slate-800 text-white py-3 rounded-lg font-semibold hover:bg-slate-700 transition-all shadow-md">Calculate Reactions</button>
          </div>

          {/* Reaction Summary Card */}
          <div className="mt-auto p-4 bg-blue-50 rounded-lg border border-blue-100">
            <h2 className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-3 flex items-center gap-2">
              <Activity className="w-3 h-3" /> Reactions
            </h2>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-blue-600 font-medium">R<sub>A</sub> (x=0):</span>
                <span className="font-mono font-bold text-blue-900">{results.Va.toFixed(3)} kN</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-blue-600 font-medium">R<sub>B</sub> (x=L):</span>
                <span className="font-mono font-bold text-blue-900">{results.Vb.toFixed(3)} kN</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-blue-200/50 flex justify-between">
              <div className="flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${Math.abs(results.verification.sumFy) < 0.001 ? 'bg-blue-500' : 'bg-red-400'}`} />
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-tight">∑Fy OK</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-tight">∑Ma OK</span>
                <div className={`w-1.5 h-1.5 rounded-full ${Math.abs(results.verification.sumMa) < 0.001 ? 'bg-blue-500' : 'bg-red-400'}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Right Dashboard Area */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          <div className="flex items-center space-x-2 p-1 bg-slate-200/50 rounded-lg self-start">
            <button 
              onClick={() => setActiveTab('charts')}
              className={`px-6 py-2 text-xs font-bold uppercase tracking-widest rounded transition-all ${activeTab === 'charts' ? 'bg-white shadow-sm text-slate-900 border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Diagrams
            </button>
            <button 
              onClick={() => setActiveTab('code')}
              className={`px-6 py-2 text-xs font-bold uppercase tracking-widest rounded transition-all ${activeTab === 'code' ? 'bg-white shadow-sm text-slate-900 border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Export
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex-1 min-h-[700px] overflow-hidden">
            <AnimatePresence mode="wait">
              {activeTab === 'charts' ? (
                <motion.div 
                  key="charts-view"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="p-8 h-full flex flex-col space-y-8 overflow-auto"
                >
                  <div className="space-y-8 flex-1">
                    <BeamSketch inputs={inputs} />
                    <div className="h-[320px] bg-white rounded-xl border border-slate-100 p-6 flex flex-col shadow-[0_2px_4px_rgba(0,0,0,0.02)]">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="text-sm font-bold text-slate-700">Shear Force Diagram (SFD)</h3>
                        <span className="text-xs text-slate-400 font-mono">V [kN]</span>
                      </div>
                      <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={results.points} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="shearGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="x" stroke="#e2e8f0" fontSize={10} tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                            <YAxis stroke="#e2e8f0" fontSize={10} tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                            <Tooltip 
                              contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '11px' }}
                              cursor={{ stroke: '#3B82F6', strokeWidth: 1 }}
                            />
                            <Area type="stepBefore" dataKey="shear" stroke="#3B82F6" fill="url(#shearGradient)" strokeWidth={2} animationDuration={400} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="h-[320px] bg-white rounded-xl border border-slate-100 p-6 flex flex-col shadow-[0_2px_4px_rgba(0,0,0,0.02)]">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="text-sm font-bold text-slate-700">Bending Moment Diagram (BMD)</h3>
                        <span className="text-xs text-slate-400 font-mono">M [kNm]</span>
                      </div>
                      <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={results.points} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="momentGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="x" stroke="#e2e8f0" fontSize={10} tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                            <YAxis reversed={true} stroke="#e2e8f0" fontSize={10} tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                            <Tooltip 
                              contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '11px' }}
                              cursor={{ stroke: '#10B981', strokeWidth: 1 }}
                            />
                            <Area type="monotone" dataKey="moment" stroke="#10B981" fill="url(#momentGradient)" strokeWidth={2} animationDuration={400} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="code-view"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="h-full flex flex-col bg-slate-900"
                >
                  <div className="flex border-b border-slate-800">
                    {['python', 'csharp', 'java'].map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setCodeType(lang as any)}
                        className={`px-6 py-3 text-xs font-bold uppercase tracking-widest transition-all border-b-2 ${codeType === lang ? 'text-blue-400 border-blue-400' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
                      >
                        {lang === 'csharp' ? 'C#' : lang}
                      </button>
                    ))}
                    <button 
                      onClick={() => copyToClipboard(currentCode || '')}
                      className="ml-auto px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-white transition-colors flex items-center gap-2"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                  <div className="flex-1 p-8 font-mono text-sm leading-relaxed overflow-auto scrollbar-hide">
                    <pre className="text-slate-300"><code>{currentCode}</code></pre>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <footer className="max-w-[1600px] mx-auto px-8 py-12 mt-12 border-t border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-8 opacity-80 backdrop-blur-sm bg-slate-50/50">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 bg-slate-800 rounded flex items-center justify-center">
              <Calculator className="w-4 h-4 text-white" />
            </div>
            <h4 className="text-sm font-bold uppercase tracking-widest text-slate-800">Analytical Tools Pro</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
            Professional suite for structural verification and analysis.
            Built for engineering precision and streamlined reporting.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-12">
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Theory</h5>
            <p className="text-xs font-semibold text-slate-600">Euler-Bernoulli</p>
          </div>
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Units</h5>
            <p className="text-xs font-semibold text-slate-600">SI System (m, kN)</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
