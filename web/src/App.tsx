import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroEducation } from './components/HeroEducation';
import { PortfolioShowcase } from './components/PortfolioShowcase';
import { TechnicalSkills } from './components/TechnicalSkills';
import { EngineeringReportsHub } from './components/EngineeringReportsHub';
import { ContactFooter } from './components/ContactFooter';
import { RagAssistantDrawer } from './components/RagAssistantDrawer';
import { buildFallbackTrace, mockReports, mockSiteConfig } from './data/mockData';
import { getHealth, postChat } from './lib/api';
import { fetchReports, fetchSiteConfig } from './services/api';
import type { ChatMessage, EngineeringReport, SiteConfig } from './types/portfolio';

export default function App() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(mockSiteConfig);
  const [reports, setReports] = useState<EngineeringReport[]>(mockReports);
  const [backendSource, setBackendSource] = useState<'live' | 'fallback'>('fallback');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchSiteConfig(),
      fetchReports(),
      getHealth().then(() => true).catch(() => false),
    ]).then(([siteRes, repRes, healthy]) => {
      if (!active) return;
      setSiteConfig(siteRes.data);
      setReports(repRes.data);
      setBackendSource(
        healthy || siteRes.source === 'live' || repRes.source === 'live' ? 'live' : 'fallback',
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSendMessage = async (query: string, overrideFilter?: string | null) => {
    const activeFilter = overrideFilter !== undefined ? overrideFilter : projectFilter;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const res = await postChat(query, activeFilter);
      setBackendSource('live');
      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toISOString(),
        citations: res.citations,
        traceEvents: res.trace,
        status: res.status,
        traceId: res.trace_id,
        cached: res.cached,
        routeIntent: res.route_intent,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const fallback = buildFallbackTrace(query);
      setBackendSource('fallback');
      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: fallback.answer,
        timestamp: new Date().toISOString(),
        trace: fallback.trace,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleAskAboutProject = (projectTitle: string) => {
    setDrawerOpen(true);
    void handleSendMessage(`Tell me about the architecture and evaluation metrics of ${projectTitle}.`);
  };

  return (
    <div className="editorial-canvas min-h-screen text-ink">
      <div className="editorial-grain" aria-hidden="true" />
      <Navbar
        profile={siteConfig.profile}
        backendSource={backendSource}
        onOpenAssistant={() => setDrawerOpen(true)}
      />

      <main>
        <HeroEducation
          profile={siteConfig.profile}
          education={siteConfig.education}
          contactLinks={siteConfig.contact.links}
          projectCount={siteConfig.projects.length}
          onOpenAssistant={() => setDrawerOpen(true)}
        />

        <PortfolioShowcase
          projects={siteConfig.projects}
          onAskAboutProject={handleAskAboutProject}
        />

        <TechnicalSkills skills={siteConfig.skills} />

        <EngineeringReportsHub reports={reports} />
      </main>

      <ContactFooter contact={siteConfig.contact} />

      <RagAssistantDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        backendSource={backendSource}
        projectFilter={projectFilter}
        onProjectFilterChange={setProjectFilter}
        messages={messages}
        isLoading={isChatLoading}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}
