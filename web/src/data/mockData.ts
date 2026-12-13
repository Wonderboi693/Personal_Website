import type {
  AgentExecutionTrace,
  EngineeringReport,
  SiteConfig,
} from '../types/portfolio';

export const mockSiteConfig: SiteConfig = {
  profile: {
    monogram: 'AI',
    brand: 'Personal CV',
    eyebrow: '01 / PROFESSIONAL SUMMARY',
    name: 'Nguyen Lam Minh Huy',
    role: 'Applied AI engineering',
    summary:
      'I focus on building AI systems that retrieve useful information and give agents reliable tools. My work spans computer vision pipelines, advanced RAG, agent harnesses, and MCP servers, with Docker Compose for local deployment and clear documentation for handoff.',
    primary_cta: 'Explore projects',
    secondary_cta: 'View technical skills',
  },
  education: {
    eyebrow: '02 / BACKGROUND',
    title: 'Education',
    degree: "Bachelor's Degree in Computer Science (Artificial Intelligence)",
    institution: 'Swinburne University of Technology',
    period: '2024 – 2027',
  },
  projects: [
    {
      id: 'swinpath',
      index: '01',
      category: 'DIGITAL PATHOLOGY',
      title: 'SwinPath',
      summary:
        'Hierarchical Swin Transformer pipeline for whole-slide histopathology classification with stain normalization and Grad-CAM visual attribution.',
      topics: ['Swin Transformer', 'WSI Tiling', 'Grad-CAM'],
      metrics: [
        { label: 'AUC-ROC', value: '0.964' },
        { label: 'Inference', value: '42ms / tile' },
      ],
      details:
        'Designed a multi-scale patch extraction and Macenko stain-normalization pipeline for gigapixel whole-slide images. Combined shifted-window self-attention with Grad-CAM saliency overlays to give pathologists verifiable region-level evidence.',
    },
    {
      id: 'cos40007-defect',
      index: '02',
      category: 'INDUSTRIAL VISION',
      title: 'COS40007 Metallic Surface Defect Detection',
      summary:
        'Real-time steel surface defect localization and classification combining YOLOv8 detection heads with a calibrated ResNet-50 verifier.',
      topics: ['YOLOv8', 'NEU-DET', 'Precision-Recall'],
      metrics: [
        { label: 'mAP@0.5', value: '0.918' },
        { label: 'Throughput', value: '68 FPS' },
      ],
      details:
        'Built an automated optical inspection pipeline targeting crazing, inclusion, patches, pitted surface, rolled-in scale, and scratches. Enforced deterministic confidence thresholds and false-positive gating before raising assembly-line alerts.',
    },
    {
      id: 'cos30082-biometric',
      index: '03',
      category: 'BIOMETRICS',
      title: 'COS30082 Biometric Verification',
      summary:
        'Metric-learning identity verification system using ArcFace angular margin embeddings, ROC/EER threshold calibration, and liveness checks.',
      topics: ['ArcFace', 'EER Calibration', 'Anti-Spoofing'],
      metrics: [
        { label: 'EER', value: '1.42%' },
        { label: 'TAR @ 1e-3 FAR', value: '97.9%' },
      ],
      details:
        'Trained and evaluated a Siamese verification backbone with additive angular margin loss. Separated embedding extraction from deterministic policy threshold checks so acceptance rates remain auditable across lighting conditions.',
    },
    {
      id: 'credit-fraud',
      index: '04',
      category: 'ANOMALY DETECTION',
      title: 'Credit Card Fraud Detection',
      summary:
        'High-precision tabular anomaly detection pipeline using cost-sensitive XGBoost, focal loss, and SHAP explanations for analyst review.',
      topics: ['XGBoost', 'PR-AUC', 'SHAP'],
      metrics: [
        { label: 'PR-AUC', value: '0.892' },
        { label: 'FPR', value: '0.08%' },
      ],
      details:
        'Addressed extreme class imbalance (0.17% positive rate) without leaking future transaction aggregates. Integrated deterministic velocity rules with SHAP feature attributions so fraud analysts receive structured evidence per flagged transaction.',
    },
  ],
  skills: [
    {
      index: '01',
      discipline: 'Retrieval & evaluation',
      items: 'Hybrid retrieval · Reranking · Cited answers · Retrieval evaluation',
    },
    {
      index: '02',
      discipline: 'Agents & integrations',
      items: 'Tool calling · Agent harnesses · MCP servers · External data sources',
    },
    {
      index: '03',
      discipline: 'Deployment',
      items: 'Docker Compose · Service configuration · Health checks',
    },
    {
      index: '04',
      discipline: 'Technical documentation',
      items: 'Configuration files · Runbooks · Technical reports · Weekly updates',
    },
  ],
  contact: {
    eyebrow: '06 / CONTACT',
    heading: 'Let’s talk AI engineering.',
    links: [
      { label: 'Email', href: 'mailto:hello@applied-ai.dev' },
      { label: 'GitHub', href: 'https://github.com' },
      { label: 'LinkedIn', href: 'https://linkedin.com' },
    ],
  },
};

export const mockReports: EngineeringReport[] = [
  {
    id: 'cfg-agent-harness',
    index: '01',
    tag: 'CONFIG',
    title: 'Configurations & runbooks',
    summary: 'Service definitions, environment settings, and local setup notes.',
    date: '2026-12-09',
    reviewer: {
      verdict: 'pass',
      score: 0.96,
      trace_id: 'tr_cfg_8841a0',
      blocking_issues: [],
      non_blocking_issues: ['Consider pinning Redis alpine digest in compose.yaml'],
      evidence_checked: [
        'healthcheck endpoints verified on :8000/health',
        'schema validation enforced on all write tools',
      ],
      recommended_next_step: 'accept',
    },
    markdown: `# Service Topology & Runbook

This configuration defines the local Docker Compose stack separating deterministic policy gates, FastAPI agent orchestration, and vector/structured stores.

\`\`\`mermaid
flowchart LR
    U["Web Client (Vite :5173)"] --> API["FastAPI Gateway (:8000)"]
    API --> PG["Deterministic Policy Gate"]
    PG --> AG["Agent Reasoning Loop"]
    AG --> RET["Hybrid Retriever (BM25 + Dense)"]
    AG --> REV["Independent Reviewer"]
    REV --> OUT["Validated Section 14 JSON"]
\`\`\`

## Guardrail Checklist
- **Strict Input Schemas**: Every tool validates arguments before execution.
- **Bounded Loops**: \`max_iterations = 5\`, \`max_tokens = 8192\`, repeated-failure stop rule \`>= 2\`.
- **Observability**: Every request emits \`trace_id\`, \`run_id\`, token counts, and latency metrics.`,
  },
  {
    id: 'rep-swinpath-eval',
    index: '02',
    tag: 'REPORT',
    title: 'Technical reports',
    summary: 'Architecture decisions, evaluation criteria, and trade-offs.',
    date: '2026-12-06',
    reviewer: {
      verdict: 'pass',
      score: 0.93,
      trace_id: 'tr_rep_4429c2',
      blocking_issues: [],
      non_blocking_issues: ['Add stain-normalization latency breakdown per slide'],
      evidence_checked: [
        'AUC-ROC 0.964 reproduced on held-out test split',
        'Grad-CAM overlays inspected across 30 pathology tiles',
      ],
      recommended_next_step: 'accept',
    },
    markdown: `# SwinPath vs. COS40007 Vision Pipeline Trade-offs

Comparing hierarchical shifted-window attention (**SwinPath**) against real-time single-stage defect localization (**COS40007**).

\`\`\`mermaid
graph TD
    WSI["Whole-Slide Image (WSI)"] --> TILE["256x256 Patch Tiler"]
    TILE --> NORM["Macenko Stain Norm"]
    NORM --> SWIN["Swin-Tiny Backbone"]
    SWIN --> CAM["Grad-CAM Attribution"]
    CAM --> GATE["Confidence Policy Gate"]
\`\`\`

| Metric | SwinPath | COS40007 Defect |
| :--- | :--- | :--- |
| Primary Objective | Slide-level AUC-ROC | Real-time mAP@0.5 |
| Observed Score | \`0.964\` | \`0.918\` |
| Latency | \`42ms / tile\` | \`14.7ms / frame (68 FPS)\` |
| Explainability | Grad-CAM Saliency | Bounding Box + Calibrated Score |

> Deterministic policy thresholds reject low-confidence predictions and route edge cases to human review.`,
  },
  {
    id: 'wk-log-w49',
    index: '03',
    tag: 'WEEKLY',
    title: 'Weekly progress logs',
    summary: 'What changed, what I learned, and what I’ll test next.',
    date: '2026-12-11',
    reviewer: {
      verdict: 'uncertain',
      score: 0.78,
      trace_id: 'tr_wk_1903f7',
      blocking_issues: [],
      non_blocking_issues: [
        'PR-AUC regression suite needs 10 additional boundary cases for fraud velocity spikes',
      ],
      evidence_checked: [
        'Credit Card Fraud Detection PR-AUC 0.892 logged',
        'COS30082 EER 1.42% verified on validation fold',
      ],
      recommended_next_step: 'human_review',
    },
    markdown: `# Weekly Engineering Log — Week 49

## What Changed
1. Integrated **Section 14 JSON output contracts** into the RAG Assistant trace drawer.
2. Added **Independent Reviewer** verdict badges (\`pass | fail | uncertain\`) to all technical reports.
3. Calibrated **Credit Card Fraud Detection** threshold to hold FPR at \`0.08%\`.

\`\`\`mermaid
sequenceDiagram
    participant User
    participant Router as Deterministic Router
    participant Agent as RAG Agent
    participant Reviewer as Independent Reviewer
    User->>Router: Submit query
    Router->>Agent: Route to retrieval loop
    Agent-->>Reviewer: Candidate answer + facts_used
    Reviewer-->>User: Verdict + trace_id + Section 14 JSON
\`\`\`

## Next Steps
- Expand fraud velocity boundary tests before promoting the model to \`pass\`.
- Wire live FastAPI \`/api/chat\` streaming metrics to the frontend trace drawer.`,
  },
];

export function buildFallbackTrace(query: string): {
  answer: string;
  trace: AgentExecutionTrace;
} {
  const q = query.toLowerCase();
  const traceId = `tr_local_${Math.random().toString(36).slice(2, 8)}`;
  const runId = `run_${Date.now().toString(36)}`;

  if (q.includes('swinpath') || q.includes('pathology')) {
    return {
      answer:
        '**SwinPath** uses a hierarchical Swin Transformer with Macenko stain normalization on 256×256 WSI tiles, achieving **0.964 AUC-ROC** at **42ms/tile** with Grad-CAM visual attribution for pathologist review.',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'gemini-neon-4 (fallback-harness)',
        latency_ms: 312,
        prompt_tokens: 418,
        completion_tokens: 94,
        total_tokens: 512,
        cost_usd: 0.0008,
        contract: {
          status: 'done',
          reasoning_summary:
            'Matched query to SwinPath project record in site.config.yaml and retrieved verified AUC-ROC and latency metrics.',
          facts_used: [
            'content/site.config.yaml#projects[swinpath].metrics: AUC-ROC=0.964, Inference=42ms/tile',
            'Macenko stain normalization + Grad-CAM saliency overlays',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_id: 'swinpath', include_metrics: true },
          },
          uncertainties: [],
          success_evidence: ['project_record_loaded:swinpath'],
        },
      },
    };
  }

  if (q.includes('cos40007') || q.includes('defect') || q.includes('metallic')) {
    return {
      answer:
        '**COS40007 Metallic Surface Defect Detection** pairs YOLOv8 detection heads with a calibrated ResNet-50 verifier on NEU-DET steel defects, reaching **0.918 mAP@0.5** at **68 FPS** with deterministic false-positive gating.',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'gemini-neon-4 (fallback-harness)',
        latency_ms: 289,
        prompt_tokens: 392,
        completion_tokens: 86,
        total_tokens: 478,
        cost_usd: 0.0007,
        contract: {
          status: 'done',
          reasoning_summary:
            'Retrieved COS40007 defect detection specification and performance benchmarks from local portfolio index.',
          facts_used: [
            'mAP@0.5 = 0.918, Throughput = 68 FPS',
            'Targets 6 NEU-DET defect classes with deterministic threshold gating',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_id: 'cos40007-defect' },
          },
          uncertainties: [],
          success_evidence: ['project_record_loaded:cos40007-defect'],
        },
      },
    };
  }

  if (q.includes('cos30082') || q.includes('biometric') || q.includes('fraud')) {
    return {
      answer:
        '**COS30082 Biometric Verification** achieves **1.42% EER** using ArcFace embeddings, while **Credit Card Fraud Detection** reaches **0.892 PR-AUC** at **0.08% FPR** using cost-sensitive XGBoost and SHAP attributions.',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'gemini-neon-4 (fallback-harness)',
        latency_ms: 345,
        prompt_tokens: 440,
        completion_tokens: 102,
        total_tokens: 542,
        cost_usd: 0.0009,
        contract: {
          status: 'done',
          reasoning_summary:
            'Synthesized biometric verification (COS30082) and tabular anomaly detection (Credit Card Fraud) metrics.',
          facts_used: [
            'COS30082: EER=1.42%, TAR@1e-3 FAR=97.9%',
            'Credit Card Fraud: PR-AUC=0.892, FPR=0.08%',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_ids: ['cos30082-biometric', 'credit-fraud'] },
          },
          uncertainties: [],
          success_evidence: ['project_records_verified:2'],
        },
      },
    };
  }

  return {
    answer:
      'This portfolio workbench follows **GEMINI.md**: deterministic policy gates wrap model reasoning, every agent response conforms to the **Section 14 JSON output contract**, and technical reports carry **Section 15 Independent Reviewer** verdicts. Ask about **SwinPath**, **COS40007**, **COS30082**, or **Credit Card Fraud Detection** for specific metrics.',
    trace: {
      trace_id: traceId,
      run_id: runId,
      model: 'gemini-neon-4 (fallback-harness)',
      latency_ms: 264,
      prompt_tokens: 360,
      completion_tokens: 92,
      total_tokens: 452,
      cost_usd: 0.0007,
      contract: {
        status: 'done',
        reasoning_summary:
          'FastAPI backend at localhost:8000 is offline; served grounded overview from local typed fallback store.',
        facts_used: [
          'GEMINI.md Section 14 JSON output contract',
          'GEMINI.md Section 15 Independent Reviewer rubric',
          '4 portfolio projects indexed in content/site.config.yaml',
        ],
        next_action: {
          type: 'response',
          name: 'emit_cited_answer',
          arguments: { mode: 'fallback_local' },
        },
        uncertainties: ['Live FastAPI backend (:8000) not reachable; using local fallback trace.'],
        success_evidence: ['schema_validated:section_14_contract'],
      },
    },
  };
}
