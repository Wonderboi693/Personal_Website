import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroEducation } from './components/HeroEducation';
import { PortfolioShowcase } from './components/PortfolioShowcase';
import { TechnicalSkills } from './components/TechnicalSkills';
import { EngineeringReportsHub } from './components/EngineeringReportsHub';
import { ContactFooter } from './components/ContactFooter';
import { RagAssistantDrawer } from './components/RagAssistantDrawer';
import { mockReports, mockSiteConfig } from './data/mockData';
import { fetchReports, fetchSiteConfig, sendChatQuery } from './services/api';
import type { ChatMessage, EngineeringReport, SiteConfig } from './types/portfolio';

export default function App() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(mockSiteConfig);
  const [reports, setReports] = useState<EngineeringReport[]>(mockReports);
  const [backendSource, setBackendSource] = useState<'live' | 'fallback'>('fallback');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSiteConfig(), fetchReports()]).then(([siteRes, repRes]) => {
      if (!active) return;
      setSiteConfig(siteRes.data);
      setReports(repRes.data);
      setBackendSource(siteRes.source === 'live' || repRes.source === 'live' ? 'live' : 'fallback');
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSendMessage = async (query: string) => {
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    const res = await sendChatQuery(query, history);

    setBackendSource(res.source);
    const assistantMsg: ChatMessage = {
      id: `a_${Date.now()}`,
      role: 'assistant',
      content: res.data.answer,
      timestamp: new Date().toISOString(),
      trace: res.data.trace,
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setIsChatLoading(false);
  };

  const handleAskAboutProject = (projectTitle: string) => {
    setDrawerOpen(true);
    void handleSendMessage(`Tell me about the architecture and evaluation metrics of ${projectTitle}.`);
  };

  return (
    <div className="min-h-screen bg-[#0E1115] text-[#F0F3EF]">
      <Navbar
        profile={siteConfig.profile}
        backendSource={backendSource}
        onOpenAssistant={() => setDrawerOpen(true)}
      />

      <main>
        <HeroEducation
          profile={siteConfig.profile}
          education={siteConfig.education}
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
        messages={messages}
        isLoading={isChatLoading}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}
