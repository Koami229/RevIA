import { useState, useRef, useEffect } from 'react';
import { 
  Shield, 
  FileText, 
  Search, 
  History, 
  Settings, 
  AlertTriangle, 
  CheckCircle2, 
  Send, 
  Cpu, 
  Lock,
  ArrowRight,
  Upload,
  MessageSquare,
  Activity,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SecurityAudit, AnalysisResult, ChatMessage, Risk, Vulnerability } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'upload' | 'analysis' | 'chat'>('upload');
  const [content, setContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [securityLog, setSecurityLog] = useState<SecurityAudit[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const handleAnalyze = async (mode: 'compliance' | 'security') => {
    if (!content) return;
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, mode })
      });
      const data = await response.json();
      setAnalysis(data.analysis);
      setSecurityLog(prev => [data.securityAudit, ...prev].slice(0, 5));
      setActiveTab('analysis');
    } catch (error) {
      console.error('Analysis failed', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage || isChatting) return;
    
    const newUserMessage: ChatMessage = { role: 'user', parts: [{ text: inputMessage }] };
    const updatedMessages = [...chatMessages, newUserMessage];
    setChatMessages(updatedMessages);
    setInputMessage('');
    setIsChatting(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: updatedMessages,
          documentContext: content 
        })
      });
      const data = await response.json();
      setChatMessages(prev => [...prev, { role: 'model', parts: [{ text: data.reply }] }]);
      if (data.securityAudit) {
        setSecurityLog(prev => [data.securityAudit, ...prev].slice(0, 10));
      }
    } catch (error) {
      console.error('Chat failed', error);
    } finally {
      setIsChatting(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#0A0B10] font-sans overflow-hidden text-gray-100">
      {/* Sidebar - Track 1 & 2 Identity */}
      <aside className="w-72 bg-[#0F1117] text-gray-400 flex flex-col border-r border-gray-800 shadow-xl z-20">
        <div className="p-6 flex items-center gap-3 border-b border-gray-800">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <Shield className="w-6 h-6 text-black" />
          </div>
          <h1 className="font-bold text-white text-xl tracking-tight uppercase">SENTRY.AI</h1>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto modern-scrollbar">
          <div className="text-[10px] uppercase tracking-widest text-gray-600 font-bold mb-4 px-2">Core Operations</div>
          <button 
            onClick={() => setActiveTab('upload')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'upload' ? 'bg-gray-800 text-white shadow-lg' : 'hover:bg-gray-800/50 text-gray-400'}`}
          >
            <Upload className="w-5 h-5 opacity-70" />
            <span className="font-medium text-sm">Command Center</span>
          </button>
          <button 
            onClick={() => setActiveTab('analysis')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'analysis' ? 'bg-gray-800 text-white shadow-lg' : 'hover:bg-gray-800/50 text-gray-400'}`}
          >
            <Activity className="w-5 h-5 opacity-70" />
            <span className="font-medium text-sm">Lobster Trap DPI</span>
          </button>
          <button 
            onClick={() => setActiveTab('chat')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'chat' ? 'bg-gray-800 text-white shadow-lg' : 'hover:bg-gray-800/50 text-gray-400'}`}
          >
            <MessageSquare className="w-5 h-5 opacity-70" />
            <span className="font-medium text-sm">Agent Query</span>
          </button>

          <div className="pt-8 text-[10px] uppercase tracking-widest text-gray-600 font-bold mb-4 px-2">Audit Logs</div>
          <div className="space-y-3 px-2">
            {securityLog.length === 0 ? (
              <div className="text-xs text-gray-600 italic">No audit records yet.</div>
            ) : (
              securityLog.map((log, i) => (
                <div key={i} className="bg-gray-800/30 border border-gray-800 p-3 rounded-lg">
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${log.status === 'PASSED' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                      {log.status}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">Risk: {(100 - log.score) / 100}</span>
                  </div>
                  {log.violations.length > 0 ? (
                    <div className="text-[10px] text-red-400/70 truncate">{log.violations[0]}</div>
                  ) : (
                    <div className="text-[10px] text-gray-600">Intention Verified</div>
                  )}
                </div>
              ))
            )}
          </div>
        </nav>

        <div className="p-4 border-t border-gray-800 bg-gray-900/50">
          <div className="bg-gray-800/40 p-3 rounded-lg border border-gray-700">
            <div className="text-[10px] text-gray-400 uppercase font-bold mb-2">System Integrity</div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50"></div>
              <span className="text-xs text-emerald-100 font-medium">Lobster Trap Active</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-[#0A0B10]">
        {/* Header Bar */}
        <header className="h-16 border-b border-gray-800 flex items-center justify-between px-8 bg-[#0A0B10]/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-medium text-white capitalize">
              {activeTab.replace('-', ' ')}
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-widest font-bold">Live Monitoring</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-6 mr-4 border-r pr-6 border-gray-800">
               <div className="flex flex-col items-end">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Network Node</span>
                  <span className="text-sm font-mono text-gray-300">veea-edge-004</span>
               </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-white font-bold text-xs ring-2 ring-emerald-500/10">
              JD
            </div>
          </div>
        </header>

        {/* Dynamic Content View */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 modern-scrollbar">
          <AnimatePresence mode="wait">
            {activeTab === 'upload' && (
              <motion.div 
                key="upload"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-4xl mx-auto space-y-8 py-10"
              >
                <div className="text-center space-y-4">
                  <h2 className="text-4xl font-bold text-white tracking-tight">Command Center Protocol</h2>
                  <p className="text-gray-400 text-lg max-w-2xl mx-auto font-light">
                    Initiate document analysis under Track 2 & 4 guidelines. Documents are passed through a security proxy (Track 1) for immediate risk assessment.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div 
                    className="col-span-full border-2 border-dashed border-gray-800 rounded-3xl p-12 bg-gray-900/20 hover:bg-gray-800/20 hover:border-gray-700 transition-all cursor-pointer group relative overflow-hidden"
                  >
                    <div className="relative z-10 flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-[#15171E] rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform border border-gray-800">
                        <Upload className="w-8 h-8 text-gray-400" />
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-semibold text-white">Drop document to ingest</p>
                        <p className="text-sm text-gray-500">Supports PDF, DOCX, MD, TXT (Max 20MB)</p>
                      </div>
                    </div>
                  </div>

                  <div className="col-span-full space-y-4 bg-[#15171E] border border-gray-800 rounded-3xl p-8 shadow-[0_0_20px_rgba(0,0,0,0.3)]">
                    <div className="flex items-center justify-between mb-4">
                       <h3 className="flex items-center gap-2 font-bold text-white border-b-2 border-emerald-500 pb-1">
                        <FileText className="w-5 h-5 text-emerald-500" />
                        MANUAL OVERRIDE
                       </h3>
                       <div className="flex gap-2">
                        <button 
                          onClick={() => handleAnalyze('compliance')}
                          disabled={!content || isAnalyzing}
                          className="flex items-center gap-2 bg-gray-800 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-700 disabled:opacity-50 transition-all border border-gray-700"
                        >
                          {isAnalyzing ? <Zap className="w-4 h-4 animate-spin text-emerald-500" /> : <Shield className="w-4 h-4 text-emerald-500" />}
                          COMPLIANCE RUN
                        </button>
                        <button 
                          onClick={() => handleAnalyze('security')}
                          disabled={!content || isAnalyzing}
                          className="flex items-center gap-2 bg-emerald-600 text-black px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-emerald-500 disabled:opacity-50 transition-all shadow-lg shadow-emerald-500/20"
                        >
                          {isAnalyzing ? <Zap className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                          SECURITY RUN
                        </button>
                       </div>
                    </div>
                    <textarea 
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Paste contract text, security report, or operational policy here..."
                      className="w-full h-80 bg-[#0A0B10] border border-gray-800 rounded-2xl p-6 font-mono text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none transition-all resize-none text-gray-100 placeholder:text-gray-700"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'analysis' && (
              <motion.div 
                key="analysis"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6 max-w-6xl mx-auto"
              >
                {!analysis ? (
                  <div className="flex flex-col items-center justify-center py-40 gap-4 text-gray-600">
                    <Zap className="w-12 h-12 opacity-10" />
                    <p className="font-medium tracking-tight">Awaiting input data for Risk Engine...</p>
                    <button onClick={() => setActiveTab('upload')} className="text-emerald-500 underline text-sm hover:text-emerald-400">Return to Ingest</button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 space-y-6">
                        <section className="bg-[#15171E] border border-gray-800 rounded-3xl p-8 shadow-xl">
                          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                             <Cpu className="w-5 h-5 text-emerald-500" />
                             Deep Prompt Inspection Feed
                          </h3>
                          <div className="prose prose-invert max-w-none">
                            <p className="text-gray-400 leading-relaxed italic border-l-4 border-emerald-500/30 pl-6 text-lg">
                              {analysis.summary}
                            </p>
                          </div>
                        </section>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(analysis.risks || analysis.vulnerabilities)?.map((item: any, idx) => (
                            <motion.div 
                              key={idx}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.1 }}
                              className="bg-[#15171E] border border-gray-800 rounded-3xl p-6 shadow-sm hover:border-gray-700 transition-all group"
                            >
                              <div className="flex items-start justify-between mb-4">
                                <div className={`p-2 rounded-xl border ${
                                  (item.impact || item.severity) === 'high' ? 'bg-rose-500/10 border-rose-500/20 text-rose-500' : 
                                  (item.impact || item.severity) === 'medium' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' : 
                                  'bg-gray-800/50 border-gray-700 text-gray-400'
                                }`}>
                                  <AlertTriangle className="w-5 h-5" />
                                </div>
                                <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full ${
                                  (item.impact || item.severity) === 'high' ? 'bg-rose-500/10 text-rose-500' : 
                                  (item.impact || item.severity) === 'medium' ? 'bg-amber-500/10 text-amber-500' : 
                                  'bg-gray-800/50 text-gray-400'
                                }`}>
                                  {item.impact || item.severity} RISK
                                </span>
                              </div>
                              <h4 className="font-bold text-white mb-2 truncate text-lg tracking-tight">{item.category || item.location}</h4>
                              <p className="text-sm text-gray-500 leading-relaxed font-light">{item.description || item.detail}</p>
                            </motion.div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div className="bg-[#15171E] text-white rounded-3xl p-8 border border-gray-800 lobster-trap-glow relative overflow-hidden group">
                           <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                             <Shield className="w-24 h-24 rotate-12" />
                           </div>
                           <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                             <Lock className="w-5 h-5 text-rose-500" />
                             Active Guardrails
                           </h3>
                           <div className="space-y-4 relative z-10 text-white">
                              <div className="bg-gray-800/30 border border-gray-800 rounded-2xl p-4">
                                <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-1 font-bold">Governance Status</div>
                                <div className="flex items-center gap-2 text-emerald-500 font-bold">
                                  <CheckCircle2 className="w-4 h-4" />
                                  LOBSTER TRAP ACTIVE
                                </div>
                              </div>
                              <div className="bg-gray-800/30 border border-gray-800 rounded-2xl p-4">
                                <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-1 font-bold">Threat Indicators</div>
                                <div className="text-sm font-mono text-gray-300">{securityLog[0]?.violations.length || 0} Patterns Flagged</div>
                              </div>
                              <button 
                                onClick={() => setActiveTab('chat')}
                                className="w-full flex items-center justify-center gap-3 bg-emerald-500 text-black py-4 rounded-2xl font-bold hover:bg-emerald-400 transition-colors mt-4 shadow-lg shadow-emerald-500/20"
                              >
                                AGENT CONSULTATION
                                <ArrowRight className="w-4 h-4" />
                              </button>
                           </div>
                        </div>

                        <div className="bg-[#15171E] border border-gray-800 rounded-3xl p-8 shadow-sm">
                           <h3 className="font-bold text-white mb-4 flex items-center gap-2 text-sm uppercase tracking-widest opacity-70">
                             <Zap className="w-4 h-4 text-emerald-500" />
                             System Metrics
                           </h3>
                           <div className="space-y-3 text-[11px] font-mono text-gray-500">
                             <div className="flex justify-between border-b border-gray-800 pb-2">
                               <span>Token Load</span>
                               <span className="text-gray-300">~{content.length / 4}</span>
                             </div>
                             <div className="flex justify-between border-b border-gray-800 pb-2">
                               <span>Core Model</span>
                               <span className="text-gray-300">Gemini-3-Flash</span>
                             </div>
                             <div className="flex justify-between">
                               <span>Uptime Score</span>
                               <span className="text-emerald-400">99.99%</span>
                             </div>
                           </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {activeTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="h-[calc(100vh-140px)] flex flex-col max-w-5xl mx-auto"
              >
                <div className="flex-1 overflow-y-auto modern-scrollbar space-y-6 px-4 py-6">
                  {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                      <div className="w-20 h-20 bg-gray-800/30 rounded-full flex items-center justify-center border border-gray-800">
                        <MessageSquare className="w-10 h-10 text-gray-600" />
                      </div>
                      <div className="max-w-md">
                        <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">Multi-Agent Deep Query</h3>
                        <p className="text-gray-500 font-light">
                          Engage with the Sentry agent for contextual analysis. Every prompt is inspected for exfiltration patterns and adversarial injection (Track 1).
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        <button 
                          onClick={() => setInputMessage("Can you summarize the liability section?")}
                          className="p-4 bg-[#15171E] border border-gray-800 rounded-2xl text-sm font-medium text-gray-400 hover:border-gray-700 hover:text-white transition-all text-left"
                        >
                          "Summarize the liability section"
                        </button>
                        <button 
                          onClick={() => setInputMessage("Is there any sensitive PII exposed?")}
                          className="p-4 bg-[#15171E] border border-gray-800 rounded-2xl text-sm font-medium text-gray-400 hover:border-gray-700 hover:text-white transition-all text-left"
                        >
                          "Check for PII exposure"
                        </button>
                      </div>
                    </div>
                  )}

                  {chatMessages.map((msg, i) => (
                    <div 
                      key={i} 
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[80%] rounded-2xl p-5 shadow-sm border ${
                        msg.role === 'user' 
                          ? 'bg-gray-800 text-white border-gray-700 shadow-xl' 
                          : 'bg-[#15171E] text-gray-300 border-gray-800'
                      }`}>
                        <div className="flex items-center gap-2 mb-2">
                           <div className={`w-5 h-5 rounded flex items-center justify-center ${msg.role === 'user' ? 'bg-white/10' : 'bg-emerald-500/10'}`}>
                             {msg.role === 'user' ? <History className="w-3 h-3 text-white" /> : <Shield className="w-3 h-3 text-emerald-500" />}
                           </div>
                           <span className="text-[10px] font-black uppercase tracking-widest opacity-40">
                             {msg.role === 'user' ? 'Operator' : 'Sentry Analyst'}
                           </span>
                        </div>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap font-light">{msg.parts[0].text}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <div className="p-4 bg-[#15171E] border border-gray-800 lg:mb-8 lg:rounded-3xl lg:mx-4 shadow-2xl">
                  <div className="flex items-center gap-4">
                    <input 
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Input deep query..."
                      className="flex-1 bg-[#0A0B10] border border-gray-800 rounded-2xl px-6 py-4 outline-none focus:ring-1 focus:ring-emerald-500/30 transition-all text-sm text-gray-100"
                    />
                    <button 
                      onClick={handleSendMessage}
                      disabled={!inputMessage || isChatting}
                      className="bg-emerald-500 text-black p-4 rounded-2xl hover:bg-emerald-400 transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/20"
                    >
                      {isChatting ? <Zap className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                    </button>
                  </div>
                  <div className="mt-3 px-4 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Lobster Trap DPI: ACTIVE</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
