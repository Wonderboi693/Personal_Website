import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';

let mermaidInitialized = false;

function ensureMermaidInit() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      background: '#F7FAFC',
      primaryColor: '#D6E6F2',
      primaryTextColor: '#1E293B',
      primaryBorderColor: '#3B5B7C',
      lineColor: '#3B5B7C',
      secondaryColor: '#A7C7E7',
      tertiaryColor: '#FFFFFF',
      fontFamily: '"Source Serif 4", Georgia, "Times New Roman", serif',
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
      <pre className="rounded-[4px] border border-sand bg-sand/30 p-3 font-mono text-[12px] text-sand-ink overflow-x-auto">
        {chart}
      </pre>
    );
  }

  return (
    <div
      className="paper-subsurface my-4 flex justify-center overflow-x-auto rounded-[4px] p-4"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
