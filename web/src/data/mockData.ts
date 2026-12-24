import type {
  AgentExecutionTrace,
  EngineeringReport,
  SiteConfig,
} from '../types/portfolio';

export const mockSiteConfig: SiteConfig = {
  profile: {
    monogram: 'MH',
    brand: 'Nguyen Lam Minh Huy',
    eyebrow: '01 / PROFILE',
    name: 'Nguyen Lam Minh Huy',
    role: 'Applied AI Engineer · Ho Chi Minh City, Vietnam',
    summary:
      'Computer Science (AI) undergraduate building citation-grounded RAG pipelines, industrial vision and anti-spoofing systems, and multi-agent routing solvers in Python, FastAPI, PyTorch, ONNX Runtime, and PostgreSQL (pgvector).',
    primary_cta: 'Projects',
    secondary_cta: 'Skills',
  },
  education: {
    eyebrow: '02 / EDUCATION',
    title: 'Education',
    degree: 'B.Sc. Computer Science (Artificial Intelligence)',
    institution: 'Swinburne University of Technology · Ho Chi Minh City',
    period: 'Expected Graduation: August 2027',
  },
  projects: [
    {
      id: 'swinpath',
      index: '01',
      category: 'RAG & GRAPH ML',
      title: 'SwinPath',
      summary:
        'Syllabus QA and prerequisite-aware course advising backed by PostgreSQL (pgvector), Ollama (qwen2.5:3b), a NetworkX DAG, and a 200-tree Random Forest ranker.',
      topics: [
        'PostgreSQL (pgvector)',
        'all-MiniLM-L6-v2',
        'Ollama (qwen2.5:3b)',
        'NetworkX DAG',
        'Random Forest',
        'FastAPI',
        'React / Vite',
      ],
      metrics: [
        { label: 'RAG Hit@1', value: '95.65% (MRR 0.9710)' },
        { label: 'Cold-Start NDCG@3', value: '93.14% (0.00% PVR)' },
        { label: 'Citation / Abstain', value: '100% Validity / F1' },
      ],
      details:
        'COS40005 academic advising system (Oct–Dec 2026) pairing pgvector retrieval over all-MiniLM-L6-v2 embeddings with local Ollama (qwen2.5:3b) and a closed-world unit-code validator (95.65% Hit Rate@1, 100% Hit Rate@3, 0.9710 MRR, 100% Citation Validity Rate, 100% Abstention F1 across 28 RAG cases). Enforces AND, OR, and ASSUMED rules across 5 CS majors in a NetworkX DAG paired with a 200-tree Random Forest TF-IDF ranker (90.57% overall NDCG@3, 93.14% cold-start NDCG@3, 92.60% unseen-unit NDCG@3, 0.00% prerequisite violations across 25 cases), containerized with FastAPI, React/Vite, and PostgreSQL 16.',
    },
    {
      id: 'metallic-surface-defect',
      index: '02',
      category: 'COMPUTER VISION',
      title: 'Metallic Surface Defect Detection',
      summary:
        'Steel strip defect detector benchmarking YOLOv8s and RT-DETR-l on GC10-DET (10 classes), exported to ONNX Runtime (CUDA) with a Tier 1–3 Streamlit triage UI.',
      topics: [
        'RT-DETR-l',
        'YOLOv8s',
        'GC10-DET',
        'ONNX Runtime',
        'CLAHE / Albumentations',
        'Streamlit',
        'DVC',
      ],
      metrics: [
        { label: 'Test mAP@50', value: '0.6875 (Val 0.6962)' },
        { label: 'Precision / Recall', value: '0.6866 / 0.7000' },
        { label: 'CUDA Inference P50', value: '20.71 ms (29.92 ms E2E)' },
      ],
      details:
        'COS40007 Group 4 optical inspection pipeline (Oct–Dec 2026) trained on 3,570 GC10-DET steel images across 10 defect classes with CLAHE contrast enhancement and geometric Albumentations transforms. Selected NMS-free RT-DETR-l (0.6962 val mAP@50, +2.48% over YOLOv8s at 0.6714) over a SmallBoxLoss ablation (+8.47% inclusion recall, 0.6672 macro mAP@50), reaching 0.6875 mAP@50, 0.3296 mAP@50:95, and 0.6785 mean F1 on 345 frozen test images. Exported FP32 ONNX (2.47e-04 max_abs_diff parity), profiled at 20.71 ms CUDA inference P50 (29.92 ms / 33.4 FPS end-to-end P50), and wired into a deterministic Tier 1–3 Streamlit triage dashboard.',
    },
    {
      id: 'biometric-attendance',
      index: '03',
      category: 'BIOMETRICS & ANTI-SPOOFING',
      title: 'Biometric Attendance & Anti-Spoofing',
      summary:
        'Fail-closed webcam attendance and emotion pipeline pairing MSU-MFSD anti-spoofing, Triplet/Softmax/ArcFace verification, distilled ResNet18 emotion recognition, and AdaptiveSecurityFusion.',
      topics: [
        'PyTorch',
        'AntiSpoofNet (MSU-MFSD)',
        'Triplet / Softmax / ArcFace',
        'ResNet18 KD (RAF-DB)',
        'OpenCV HUD',
        'FastAPI',
      ],
      metrics: [
        { label: 'Verification AUC', value: '96.52% (9.46% EER)' },
        { label: 'Anti-Spoof AUC', value: '100.0% (MSU-MFSD val)' },
        { label: 'Emotion Student', value: '69.94% Acc / 1.05 ms' },
      ],
      details:
        'COS30082 real-time attendance and emotion pipeline (Oct–Dec 2026) behind an OpenCV Desktop HUD and 6-tab FastAPI dashboard. Implemented the fail-closed FaceAnalysisPipeline with a 110 px proximity gate, 2.2x context-cropped AntiSpoofNet (100.0% ROC-AUC / 0.00% ACER on MSU-MFSD val; tau=0.25 live calibration), hot-swappable Triplet MetricFaceNet (96.52% ROC-AUC, 9.46% EER on 8,805 CMU 11-785 pairs), Softmax (89.94% AUC), and ArcFace (87.29% AUC), plus a distilled ResNet18 emotion student (69.94% RAF-DB test accuracy at 1.05 ms on RTX 4060). Authored AdaptiveSecurityFusion (5-frame liveness smoothing, EMA emotion, confidence-gated beta=0.05 template updates at 8.78 us/frame CPU overhead).',
    },
    {
      id: 'smartfm-tbrgs',
      index: '04',
      category: 'MULTI-AGENT SYSTEMS & OR',
      title: 'COS30018 Multi-Agent Vehicle Routing',
      summary:
        'Multi-agent CVRP platform using SPADE/XMPP auction bidding, real OSM road-distance A* and Dijkstra routing, and a 4-model scikit-learn bid advisor.',
      topics: [
        'SPADE / XMPP (Prosody)',
        'A* + 2-opt (OSM)',
        'Dijkstra / GA',
        'Scikit-learn Advisor',
        'FastAPI / WebSocket',
        'MapLibre GL',
        'Redis / Prometheus',
      ],
      metrics: [
        { label: 'Fleet Agents', value: 'MRA + 20 DAs (XMPP)' },
        { label: 'Optimizers', value: 'A* / Dijkstra / GA / Greedy' },
        { label: 'ML Advisor', value: '4 Scikit-learn Models' },
      ],
      details:
        'COS30018 Intelligent Systems Group 7 platform (May–Aug 2026) solving the Capacitated Vehicle Routing Problem (CVRP) on Ho Chi Minh City OpenStreetMap road networks. Coordinates an MRA coordinator, DispatcherAgent, MonitorAgent, LoggerAgent, and 20 DeliveryAgents over Prosody XMPP via FIPA ACL auctions. Compares A* + 2-opt (exact bitmask A* for <=10 stops) and Dijkstra on OSM graphs against Greedy and Genetic Algorithm baselines, pairs bidding with a 4-model scikit-learn MLBidPredictor (MiniBatchKMeans, 2x Logistic Regression, tuned RandomForestRegressor trained only on >=50 real auction samples), and streams live routes to a React + MapLibre GL UI with JWT RBAC, Redis, Prometheus, and Docker Compose.',
    },
  ],
  skills: [
    {
      index: '01',
      discipline: 'Languages & Core',
      items: 'Python · TypeScript · SQL · Bash',
    },
    {
      index: '02',
      discipline: 'AI / ML & Vision',
      items:
        'PyTorch · TensorFlow/Keras · Scikit-learn · XGBoost · LightGBM · CatBoost · OpenCV · YOLOv8 · RT-DETR · ONNX Runtime · Albumentations · Google OR-Tools',
    },
    {
      index: '03',
      discipline: 'Agents, RAG & Backend',
      items:
        'FastAPI · SPADE / XMPP · PostgreSQL (pgvector) · Redis · SQLAlchemy · NetworkX · Ollama · Streamlit · Prometheus · DVC · Docker Compose · Git · Linux',
    },
  ],
  contact: {
    eyebrow: '06 / CONTACT',
    heading: 'Ho Chi Minh City, Vietnam',
    links: [
      { label: 'minhhuy.nguyenlam@proton.me', href: 'mailto:minhhuy.nguyenlam@proton.me' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/wonderboi693/' },
      { label: 'GitHub', href: 'https://github.com/Wonderboi693' },
    ],
  },
};

export const mockReports: EngineeringReport[] = [
  {
    id: 'cfg-agent-harness',
    index: '01',
    tag: 'CONFIG',
    title: 'Service topology & guardrails',
    summary: 'Docker Compose services, policy gates, cache, and trace logging.',
    date: '2026-12-09',
    reviewer: {
      verdict: 'pass',
      score: 0.96,
      trace_id: 'tr_cfg_8841a0',
      blocking_issues: [],
      non_blocking_issues: ['Pin pgvector image digest for production deployments'],
      evidence_checked: [
        'healthcheck endpoints verified on :8000/health',
        'schema validation enforced on all write tools',
      ],
      recommended_next_step: 'accept',
    },
    markdown: `# Service Topology & Runbook

Local Docker Compose topology separating deterministic policy gates, FastAPI agent orchestration, and PostgreSQL (pgvector) retrieval.

\`\`\`mermaid
flowchart LR
    U["Web Client (:3000)"] --> API["FastAPI Gateway (:8000)"]
    API --> RT["Intent Router + Cache"]
    RT --> PG["Policy Gate"]
    PG --> AG["AgentLoop"]
    AG --> RET["Hybrid Retriever (pgvector + tsvector)"]
    AG --> REV["Independent Reviewer"]
\`\`\`

## Guardrails
- **Strict Input Schemas**: Every tool validates arguments before execution.
- **Bounded Loops**: \`max_iterations = 8\`, repeated-failure circuit breaker \`>= 2\`.
- **Observability**: Every request writes \`trace_id\`, \`route_intent\`, cache status, tokens, and latency to \`logs/traces.jsonl\`.`,
  },
  {
    id: 'rep-swinpath-eval',
    index: '02',
    tag: 'REPORT',
    title: 'SwinPath vs. COS40007 trade-offs',
    summary: 'RAG + DAG advising metrics compared with RT-DETR-l ONNX benchmarks.',
    date: '2026-12-06',
    reviewer: {
      verdict: 'pass',
      score: 0.94,
      trace_id: 'tr_rep_4429c2',
      blocking_issues: [],
      non_blocking_issues: ['Profile CPU preprocessing variance in GC10-DET ONNX pipeline'],
      evidence_checked: [
        'SwinPath 95.65% Hit Rate@1 and 93.14% cold-start NDCG@3 verified in BENCHMARK_REPORT.md',
        'GC10-DET RT-DETR-l 0.6875 test mAP@50 and 2.47e-04 ONNX parity verified in reports/',
      ],
      recommended_next_step: 'accept',
    },
    markdown: `# SwinPath vs. COS40007 Trade-offs

Comparing citation-grounded RAG + NetworkX DAG advising (**SwinPath**) against NMS-free steel defect localization (**COS40007 GC10-DET**).

\`\`\`mermaid
graph TD
    Q["Student Query"] --> RET["pgvector Retrieval (all-MiniLM-L6-v2)"]
    RET --> DAG["NetworkX Prerequisite DAG"]
    DAG --> RF["200-Tree Random Forest Ranker"]
    RF --> VER["Closed-World Unit Validator + Citations"]
\`\`\`

| Metric | SwinPath (COS40005) | Metallic Defect Detection (COS40007) |
| :--- | :--- | :--- |
| Primary Objective | Grounded QA & Zero-PVR Advising | Industrial Defect Localization (10 classes) |
| Observed Score | \`95.65% Hit@1 · 93.14% Cold-Start NDCG@3\` | \`0.6875 Test mAP@50 · 0.6785 Mean F1\` |
| Latency / Parity | \`0.00% Prerequisite Violations\` | \`20.71 ms CUDA P50 · 2.47e-04 ONNX diff\` |
| Guardrails | Closed-world unit validator + abstention | Deterministic Tier 1–3 Streamlit triage |

> Both systems keep hard safety and curriculum rules in deterministic code outside the neural model.`,
  },
  {
    id: 'wk-log-w51',
    index: '03',
    tag: 'WEEKLY',
    title: 'Weekly progress log — W51',
    summary: 'Repository ingestion, COS30082 fusion checks, and COS30018 routing docs.',
    date: '2026-12-16',
    reviewer: {
      verdict: 'pass',
      score: 0.92,
      trace_id: 'tr_wk_1903f7',
      blocking_issues: [],
      non_blocking_issues: ['Expand live multi-turn RAG regression cases for COS30018 VRP'],
      evidence_checked: [
        'COS30082 Triplet 96.52% ROC-AUC and 8.78 us AdaptiveSecurityFusion verified',
        'COS30018 SPADE/XMPP auction + A* OSM road routing + 4-model MLBidPredictor documented',
      ],
      recommended_next_step: 'accept',
    },
    markdown: `# Weekly Engineering Log — W51

## Changes
1. Populated **SwinPath**, **COS40007**, **COS30082**, and **COS30018 Vehicle Routing** case studies directly from cloned repositories and indexed them into \`pgvector\`.
2. Verified **COS30082** \`AdaptiveSecurityFusion\` anti-poisoning gates (\`liveness >= 0.70\`, \`similarity >= 0.75\`) at \`8.78 µs/frame\` CPU overhead.
3. Documented **COS30018** SPADE/XMPP CVRP auctions over Ho Chi Minh City OSM road graphs with A* + 2-opt and real-data-only scikit-learn bid advisors.

\`\`\`mermaid
sequenceDiagram
    participant Admin
    participant MRA as MRA Coordinator
    participant DA as 20 DeliveryAgents
    participant Opt as A* OSM Optimizer
    Admin->>MRA: Submit parcel batch
    MRA->>DA: Broadcast CFP (FIPA ACL / XMPP)
    DA-->>MRA: Propose heuristic + ML-advised bids
    MRA->>Opt: Solve assigned stops on OSM graph
    Opt-->>Admin: Stream routes via WebSocket + MapLibre GL
\`\`\``,
  },
];

export function buildFallbackTrace(query: string): {
  answer: string;
  trace: AgentExecutionTrace;
} {
  const q = query.toLowerCase();
  const traceId = `tr_local_${Math.random().toString(36).slice(2, 8)}`;
  const runId = `run_${Date.now().toString(36)}`;

  if (q.includes('swinpath') || q.includes('cos40005') || q.includes('syllabus')) {
    return {
      answer:
        '**SwinPath (COS40005)** pairs PostgreSQL (`pgvector`) retrieval over `all-MiniLM-L6-v2` embeddings with local Ollama (`qwen2.5:3b`) and a closed-world unit-code validator (**95.65% Hit Rate@1**, **0.9710 MRR**, **100% Citation Validity Rate**, **100% Abstention F1** across 28 RAG cases), plus a NetworkX prerequisite DAG and 200-tree Random Forest ranker (**93.14% cold-start NDCG@3**, **90.57% overall NDCG@3**, **0.00% PVR** across 25 cases).',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'local-fallback',
        latency_ms: 12,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        cost_usd: 0.0,
        contract: {
          status: 'done',
          reasoning_summary: 'Served SwinPath metrics from local project config.',
          facts_used: [
            'content/projects/swinpath.md: 95.65% Hit@1, 0.9710 MRR, 100% Citation Validity & Abstention F1',
            'NetworkX DAG + 200-tree Random Forest: 93.14% cold-start NDCG@3, 0.00% PVR',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_id: 'swinpath' },
          },
          uncertainties: [],
          success_evidence: ['project_record_loaded:swinpath'],
        },
      },
    };
  }

  if (q.includes('cos40007') || q.includes('defect') || q.includes('metallic') || q.includes('rt-detr')) {
    return {
      answer:
        '**Metallic Surface Defect Detection (COS40007)** benchmarks `YOLOv8s` (`0.6714` val mAP@50) and NMS-free `RT-DETR-l` (`0.6962` val mAP@50) across 10 GC10-DET defect classes with CLAHE and Albumentations. On 345 frozen test images, `RT-DETR-l` reached **0.6875 mAP@50**, **0.3296 mAP@50:95**, **0.6866 Precision**, **0.7000 Recall**, and **0.6785 Mean F1**, exporting to FP32 ONNX (`2.47e-04` max_abs_diff) at **20.71 ms CUDA inference P50** (**29.92 ms / 33.4 FPS** end-to-end P50) with a Tier 1–3 Streamlit triage UI.',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'local-fallback',
        latency_ms: 12,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        cost_usd: 0.0,
        contract: {
          status: 'done',
          reasoning_summary: 'Served COS40007 GC10-DET benchmarks and ONNX runtime metrics.',
          facts_used: [
            'RT-DETR-l frozen test (345 images): 0.6875 mAP@50, 0.6866 P, 0.7000 R, 0.6785 F1',
            'ONNX FP32 parity 2.47e-04; CUDA P50 20.71 ms inference / 29.92 ms end-to-end',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_id: 'metallic-surface-defect' },
          },
          uncertainties: [],
          success_evidence: ['project_record_loaded:metallic-surface-defect'],
        },
      },
    };
  }

  if (q.includes('cos30082') || q.includes('biometric') || q.includes('spoof') || q.includes('arcface')) {
    return {
      answer:
        '**Biometric Attendance & Anti-Spoofing (COS30082)** pairs a `110 px` proximity gate and `2.2×` context-cropped `AntiSpoofNet` (**100.0% ROC-AUC / 0.00% ACER** on MSU-MFSD val, live `tau = 0.25`) with Triplet `MetricFaceNet` (**96.52% ROC-AUC**, **9.46% EER** on 8,805 CMU 11-785 pairs), Softmax (`89.94%`), and ArcFace (`87.29%`), plus a distilled ResNet18 emotion student (**69.94%** RAF-DB test accuracy at **1.05 ms** on RTX 4060) and `AdaptiveSecurityFusion` (`8.78 µs/frame` CPU overhead).',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'local-fallback',
        latency_ms: 12,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        cost_usd: 0.0,
        contract: {
          status: 'done',
          reasoning_summary: 'Served COS30082 verification, anti-spoofing, and distillation metrics.',
          facts_used: [
            'Triplet MetricFaceNet: 96.52% ROC-AUC, 9.46% EER; AntiSpoofNet: 100.0% MSU-MFSD val ROC-AUC',
            'Distilled ResNet18: 69.94% RAF-DB acc at 1.05 ms; AdaptiveSecurityFusion: 8.78 us/frame',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_id: 'biometric-attendance' },
          },
          uncertainties: [],
          success_evidence: ['project_record_loaded:biometric-attendance'],
        },
      },
    };
  }

  if (q.includes('cos30018') || q.includes('routing') || q.includes('vrp') || q.includes('spade') || q.includes('smartfm')) {
    return {
      answer:
        '**COS30018 Multi-Agent Vehicle Routing** solves CVRP over Ho Chi Minh City OpenStreetMap road graphs with a **SPADE + Prosody XMPP** multi-agent auction (MRA coordinator, DispatcherAgent, MonitorAgent, LoggerAgent, and 20 DeliveryAgents). It combines **A* + 2-opt** and **Dijkstra** road-distance routing with **Genetic Algorithm** and **Greedy** baselines, a 4-model scikit-learn `MLBidPredictor` (trained strictly on `>= 50` real auction samples), and a React + MapLibre GL WebSocket UI.',
      trace: {
        trace_id: traceId,
        run_id: runId,
        model: 'local-fallback',
        latency_ms: 12,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        cost_usd: 0.0,
        contract: {
          status: 'done',
          reasoning_summary: 'Served COS30018 Multi-Agent VRP architecture and optimizer summary.',
          facts_used: [
            'SPADE/XMPP auction: MRA + 20 DeliveryAgents + DispatcherAgent + MonitorAgent + LoggerAgent',
            'Optimizers: A* + 2-opt (OSM), Dijkstra (OSM), GA, Greedy; 4-model scikit-learn MLBidPredictor',
          ],
          next_action: {
            type: 'response',
            name: 'emit_cited_answer',
            arguments: { project_id: 'smartfm-tbrgs' },
          },
          uncertainties: [],
          success_evidence: ['project_record_loaded:smartfm-tbrgs'],
        },
      },
    };
  }

  return {
    answer:
      'Backend `:8000` is offline; running in local fallback mode. Ask about **SwinPath (COS40005)**, **Metallic Surface Defect Detection (COS40007)**, **Biometric Attendance & Anti-Spoofing (COS30082)**, or **COS30018 Multi-Agent Vehicle Routing**.',
    trace: {
      trace_id: traceId,
      run_id: runId,
      model: 'local-fallback',
      latency_ms: 8,
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
      cost_usd: 0.0,
      contract: {
        status: 'done',
        reasoning_summary: 'Backend at localhost:8000 unreachable; served local overview.',
        facts_used: ['4 projects indexed in content/site.config.yaml'],
        next_action: {
          type: 'response',
          name: 'emit_cited_answer',
          arguments: { mode: 'fallback_local' },
        },
        uncertainties: ['Live FastAPI backend (:8000) not reachable.'],
        success_evidence: ['local_fallback_ready'],
      },
    },
  };
}
