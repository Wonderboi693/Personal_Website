import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';

let mermaidInitialized = false;

function ensureMermaidInit() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: 'dark',
    themeVariables: {
      darkMode: true,
      background: '#0E1115',
      primaryColor: '#151B23',
      primaryTextColor: '#F0F3EF',
      primaryBorderColor: '#303945',
      lineColor: '#D3FA83',
      secondaryColor: '#202934',
      tertiaryColor: '#10151C',
      fontFamily: 'Inter, sans-serif',
    },
  });
  mermaidInitialized = true;
}

interface MermaidDiagramProps {
  chart: string;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const uniqueId = useId().replace(/:/g, '_');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureMermaidInit();
    mermaid
      .render(`mermaid_${uniqueId}`, chart.trim())
      .then((result) => {
        if (active) {
          setSvg(result.svg);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to render diagram');
        }
      });

    return () => {
      active = false;
    };
  }, [chart, uniqueId]);

  if (error) {
    return (
      <pre className="rounded-[8px] border border-[#303945] bg-[#0E1115] p-3 font-mono text-[12px] text-amber-400 overflow-x-auto">
        {chart}
      </pre>
    );
  }

  return (
    <div
      className="my-4 flex justify-center overflow-x-auto rounded-[8px] border border-[#303945] bg-[#0E1115] p-4"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
