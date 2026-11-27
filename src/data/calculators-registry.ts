export type CategoryId = 'llm-agents' | 'local-hardware' | 'cloud-rag' | 'saas-agency';

export type AffiliateCategoryId =
  | 'cloud_gpu'
  | 'vps_hosting'
  | 'vector_db'
  | 'hardware_amazon'
  | 'template_gumroad';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface CalculatorMeta {
  slug: string;
  title: string;
  h1: string;
  valueProp: string;
  shortDesc: string;
  category: CategoryId;
  categoryLabel: string;
  primaryAffiliateCategory: AffiliateCategoryId;
  relatedSlugs: [string, string, string];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'llm-agents',
    label: 'LLM API & Agent Economics',
    shortLabel: 'LLM & Agents',
    description:
      'Model multi-turn context growth, prompt caching break-even, tiered routing, batch discounts, and local vs API token economics.',
  },
  {
    id: 'local-hardware',
    label: 'Local GPU & Hardware Sizing',
    shortLabel: 'Local Hardware',
    description:
      'Calculate exact GGUF/FP16 VRAM footprints, memory-bandwidth token speeds, hardware capex payback, PSU wattage, and NVMe storage.',
  },
  {
    id: 'cloud-rag',
    label: 'Cloud GPU, Fine-Tuning & RAG Infra',
    shortLabel: 'Cloud & RAG',
    description:
      'Forecast spot preemption risk, LoRA/QLoRA training bills, serverless vs dedicated GPU utilization, vector RAM, and embedding costs.',
  },
  {
    id: 'saas-agency',
    label: 'AI SaaS, Voice, Media & Agency Pricing',
    shortLabel: 'SaaS & Agency',
    description:
      'Protect SaaS gross margins after Stripe fees, set fair-use token caps, price voice AI minutes, scope agency ROI, and budget media APIs.',
  },
];

export const CALCULATORS: CalculatorMeta[] = [
  // Cluster 1: LLM API & Agent Economics (5)
  {
    slug: 'multi-turn-agent-cost',
    title: 'Multi-Turn AI Agent Cost Calculator — Context Accumulation Estimator',
    h1: 'Multi-Turn AI Agent Cost Calculator',
    valueProp:
      'Simulate compounding input token bills as conversation history, tool outputs, and reasoning loops grow across every agent turn.',
    shortDesc: 'Compound prompt history & tool-call cost across multi-step agent loops.',
    category: 'llm-agents',
    categoryLabel: 'LLM API & Agent Economics',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['prompt-caching-savings', 'multi-model-routing-savings', 'batch-api-vs-realtime'],
  },
  {
    slug: 'prompt-caching-savings',
    title: 'Prompt Caching Savings & Break-Even Calculator',
    h1: 'Prompt Caching Savings Calculator',
    valueProp:
      'Calculate exact net savings and minimum cache-hit break-even after accounting for cache write surcharges, TTL refreshes, and read discounts.',
    shortDesc: 'Compare cache write fees vs discounted cached reads across TTL windows.',
    category: 'llm-agents',
    categoryLabel: 'LLM API & Agent Economics',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['multi-turn-agent-cost', 'multi-model-routing-savings', 'batch-api-vs-realtime'],
  },
  {
    slug: 'multi-model-routing-savings',
    title: 'Multi-Model LLM Routing Savings Calculator',
    h1: 'Multi-Model LLM Routing Savings Calculator',
    valueProp:
      'Quantify monthly API savings by routing simple queries to fast mini models and reserving frontier reasoning models for complex prompts.',
    shortDesc: 'Blend fast mini models with frontier reasoning models to cut API spend.',
    category: 'llm-agents',
    categoryLabel: 'LLM API & Agent Economics',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['multi-turn-agent-cost', 'prompt-caching-savings', 'local-token-cost-estimator'],
  },
  {
    slug: 'batch-api-vs-realtime',
    title: 'Batch API vs Real-Time LLM Cost Calculator',
    h1: 'Batch API vs Real-Time LLM Cost Calculator',
    valueProp:
      'Split synchronous user traffic from async 24-hour batch workloads to calculate blended monthly token savings and retry overhead.',
    shortDesc: 'Price async 24h batch queues vs synchronous real-time inference.',
    category: 'llm-agents',
    categoryLabel: 'LLM API & Agent Economics',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['prompt-caching-savings', 'multi-model-routing-savings', 'local-token-cost-estimator'],
  },
  {
    slug: 'local-token-cost-estimator',
    title: 'Local LLM Effective Cost per 1M Tokens Calculator',
    h1: 'Local LLM Effective Cost per 1M Tokens Estimator',
    valueProp:
      'Convert workstation depreciation, GPU power draw, and real-world utilization into an apples-to-apples $/1M token rate against cloud APIs.',
    shortDesc: 'Amortize GPU capex and kWh electricity into effective $/1M tokens.',
    category: 'llm-agents',
    categoryLabel: 'LLM API & Agent Economics',
    primaryAffiliateCategory: 'cloud_gpu',
    relatedSlugs: ['multi-model-routing-savings', 'batch-api-vs-realtime', 'multi-turn-agent-cost'],
  },
  {
    slug: 'coding-agent-monthly-spend',
    title: 'AI Coding Agent Monthly Token & API Spend Calculator',
    h1: 'AI Coding Agent Monthly Spend Calculator',
    valueProp:
      'Forecast monthly API token spend per developer and engineering team across repository context reads, multi-step edit-test loops, reasoning tokens, and prompt caching.',
    shortDesc: 'Forecast per-developer & team API spend for autonomous coding agents.',
    category: 'llm-agents',
    categoryLabel: 'LLM API & Agent Economics',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['multi-turn-agent-cost', 'prompt-caching-savings', 'multi-model-routing-savings'],
  },

  // Cluster 2: Local GPU & Hardware Sizing (5)
  {
    slug: 'local-llm-vram-calculator',
    title: 'Local LLM VRAM Calculator — GGUF, FP16 & KV Cache Sizing',
    h1: 'Local LLM VRAM Calculator',
    valueProp:
      'Compute exact GPU memory needed for model weights, KV cache context scaling, CUDA/Metal runtime overhead, and multi-GPU splits.',
    shortDesc: 'Exact weight + KV cache + runtime VRAM sizing across quantizations.',
    category: 'local-hardware',
    categoryLabel: 'Local GPU & Hardware Sizing',
    primaryAffiliateCategory: 'hardware_amazon',
    relatedSlugs: ['local-llm-tokens-per-second', 'multi-gpu-psu-electricity', 'model-ssd-download-calculator'],
  },
  {
    slug: 'local-llm-tokens-per-second',
    title: 'Local LLM Tokens per Second (tok/s) Speed Estimator',
    h1: 'Local LLM Tokens per Second Estimator',
    valueProp:
      'Estimate token generation speed and prompt eval latency from GPU memory bandwidth, active parameters, quantization bits, and batch size.',
    shortDesc: 'Memory-bandwidth bound tok/s estimates for dense and MoE models.',
    category: 'local-hardware',
    categoryLabel: 'Local GPU & Hardware Sizing',
    primaryAffiliateCategory: 'hardware_amazon',
    relatedSlugs: ['local-llm-vram-calculator', 'buy-gpu-vs-cloud-roi', 'multi-gpu-psu-electricity'],
  },
  {
    slug: 'buy-gpu-vs-cloud-roi',
    title: 'Buy Local GPU vs Rent Cloud GPU Break-Even & ROI Calculator',
    h1: 'Buy Local GPU vs Rent Cloud GPU ROI Calculator',
    valueProp:
      'Find the exact utilization hours and month of break-even between building a local GPU workstation and renting on-demand cloud GPUs.',
    shortDesc: 'Capex + power bill vs hourly cloud GPU rental break-even timeline.',
    category: 'local-hardware',
    categoryLabel: 'Local GPU & Hardware Sizing',
    primaryAffiliateCategory: 'cloud_gpu',
    relatedSlugs: ['local-llm-vram-calculator', 'multi-gpu-psu-electricity', 'local-llm-tokens-per-second'],
  },
  {
    slug: 'multi-gpu-psu-electricity',
    title: 'Multi-GPU Rig PSU Wattage & Monthly Electricity Bill Calculator',
    h1: 'Multi-GPU PSU & Electricity Bill Calculator',
    valueProp:
      'Size ATX 3.1 power supply wattage with transient spike headroom and calculate monthly kWh power and cooling costs for multi-GPU rigs.',
    shortDesc: 'ATX 3.1 PSU sizing, transient headroom & 24/7 kWh electricity cost.',
    category: 'local-hardware',
    categoryLabel: 'Local GPU & Hardware Sizing',
    primaryAffiliateCategory: 'hardware_amazon',
    relatedSlugs: ['local-llm-vram-calculator', 'buy-gpu-vs-cloud-roi', 'model-ssd-download-calculator'],
  },
  {
    slug: 'model-ssd-download-calculator',
    title: 'LLM Checkpoint SSD Storage & Download Time Calculator',
    h1: 'LLM SSD Storage & Download Time Calculator',
    valueProp:
      'Calculate total NVMe disk space for safetensors, GGUF quants, LoRA checkpoints, and HuggingFace cache headroom plus fiber download times.',
    shortDesc: 'NVMe disk footprint with cache headroom and bandwidth download timer.',
    category: 'local-hardware',
    categoryLabel: 'Local GPU & Hardware Sizing',
    primaryAffiliateCategory: 'hardware_amazon',
    relatedSlugs: ['local-llm-vram-calculator', 'local-llm-tokens-per-second', 'multi-gpu-psu-electricity'],
  },

  // Cluster 3: Cloud GPU, Fine-Tuning & RAG Infra (5)
  {
    slug: 'cloud-gpu-ondemand-vs-spot',
    title: 'Cloud GPU On-Demand vs Spot Instance Cost Calculator',
    h1: 'Cloud GPU On-Demand vs Spot Cost Calculator',
    valueProp:
      'Model true spot instance savings after factoring in preemption frequency, checkpoint save intervals, and lost recovery compute.',
    shortDesc: 'Net spot GPU savings after preemption rollback and checkpoint overhead.',
    category: 'cloud-rag',
    categoryLabel: 'Cloud GPU, Fine-Tuning & RAG Infra',
    primaryAffiliateCategory: 'cloud_gpu',
    relatedSlugs: ['lora-qlora-finetuning-cost', 'idle-gpu-waste-simulator', 'vector-db-ram-sizing'],
  },
  {
    slug: 'lora-qlora-finetuning-cost',
    title: 'LoRA vs QLoRA Fine-Tuning Cost, Time & VRAM Calculator',
    h1: 'LoRA vs QLoRA Fine-Tuning Cost Calculator',
    valueProp:
      'Estimate training VRAM, GPU hours, and total cloud bill from dataset token count, epochs, adapter rank, and LoRA vs 4-bit QLoRA throughput.',
    shortDesc: 'Training hours, cloud GPU cost & VRAM for LoRA and 4-bit QLoRA runs.',
    category: 'cloud-rag',
    categoryLabel: 'Cloud GPU, Fine-Tuning & RAG Infra',
    primaryAffiliateCategory: 'cloud_gpu',
    relatedSlugs: ['cloud-gpu-ondemand-vs-spot', 'idle-gpu-waste-simulator', 'rag-embeddings-indexing-cost'],
  },
  {
    slug: 'idle-gpu-waste-simulator',
    title: 'Dedicated Pod vs Serverless GPU Idle Waste Simulator',
    h1: 'Dedicated vs Serverless Idle GPU Waste Simulator',
    valueProp:
      'Expose wasted spend on idle 24/7 dedicated GPUs and pinpoint the exact daily utilization threshold where dedicated pods beat serverless billing.',
    shortDesc: 'Find the utilization crossover between per-second serverless and 24/7 pods.',
    category: 'cloud-rag',
    categoryLabel: 'Cloud GPU, Fine-Tuning & RAG Infra',
    primaryAffiliateCategory: 'cloud_gpu',
    relatedSlugs: ['cloud-gpu-ondemand-vs-spot', 'lora-qlora-finetuning-cost', 'vector-db-ram-sizing'],
  },
  {
    slug: 'vector-db-ram-sizing',
    title: 'Vector Database RAM, HNSW Index & Hosting Cost Calculator',
    h1: 'Vector Database RAM & Hosting Sizing Calculator',
    valueProp:
      'Calculate exact RAM required for millions of embeddings across FP32, FP16, Scalar INT8, and Binary quantization plus HNSW graph overhead.',
    shortDesc: 'HNSW graph + vector quantization RAM footprint and monthly hosting cost.',
    category: 'cloud-rag',
    categoryLabel: 'Cloud GPU, Fine-Tuning & RAG Infra',
    primaryAffiliateCategory: 'vector_db',
    relatedSlugs: ['rag-embeddings-indexing-cost', 'cloud-gpu-ondemand-vs-spot', 'idle-gpu-waste-simulator'],
  },
  {
    slug: 'rag-embeddings-indexing-cost',
    title: 'RAG Embeddings Ingestion & Re-Indexing Cost Calculator',
    h1: 'RAG Embeddings & Re-Indexing Cost Calculator',
    valueProp:
      'Forecast initial corpus embedding cost, chunk overlap overhead, monthly document churn re-indexing, and live query embedding spend.',
    shortDesc: 'Chunk overlap token inflation, initial indexing & monthly churn costs.',
    category: 'cloud-rag',
    categoryLabel: 'Cloud GPU, Fine-Tuning & RAG Infra',
    primaryAffiliateCategory: 'vector_db',
    relatedSlugs: ['vector-db-ram-sizing', 'lora-qlora-finetuning-cost', 'cloud-gpu-ondemand-vs-spot'],
  },

  // Cluster 4: AI SaaS, Voice, Media & Agency Pricing (5)
  {
    slug: 'ai-saas-gross-margin',
    title: 'AI SaaS Wrapper Gross Margin & Unit Economics Calculator',
    h1: 'AI SaaS Gross Margin Calculator',
    valueProp:
      'Calculate real per-seat gross margin after LLM token COGS, Stripe payment processing fees, hosting overhead, and power-user skew.',
    shortDesc: 'Net SaaS unit economics after LLM COGS, Stripe fees & infra overhead.',
    category: 'saas-agency',
    categoryLabel: 'AI SaaS, Voice, Media & Agency Pricing',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['unlimited-ai-plan-limits', 'voice-ai-cost-per-minute', 'automation-proposal-roi'],
  },
  {
    slug: 'unlimited-ai-plan-limits',
    title: '"Unlimited" AI Plan Fair-Use Cap & Margin Protection Calculator',
    h1: 'Unlimited AI Plan Fair-Use Limit Calculator',
    valueProp:
      'Set profitable fair-use token ceilings and model-downgrade thresholds so heavy 99th-percentile users never wipe out subscription margins.',
    shortDesc: 'Design safe fair-use token caps and fallback tiers for unlimited plans.',
    category: 'saas-agency',
    categoryLabel: 'AI SaaS, Voice, Media & Agency Pricing',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['ai-saas-gross-margin', 'voice-ai-cost-per-minute', 'automation-proposal-roi'],
  },
  {
    slug: 'voice-ai-cost-per-minute',
    title: 'Voice AI Agent Cost per Minute Calculator (STT + LLM + TTS + SIP)',
    h1: 'Voice AI Agent Cost per Minute Calculator',
    valueProp:
      'Break down full-duplex voice agent unit costs across speech-to-text, LLM conversation turns, text-to-speech synthesis, and SIP telephony.',
    shortDesc: 'Stacked per-minute cost across STT, LLM tokens, TTS & SIP telephony.',
    category: 'saas-agency',
    categoryLabel: 'AI SaaS, Voice, Media & Agency Pricing',
    primaryAffiliateCategory: 'vps_hosting',
    relatedSlugs: ['ai-saas-gross-margin', 'unlimited-ai-plan-limits', 'bulk-image-video-gen-budget'],
  },
  {
    slug: 'automation-proposal-roi',
    title: 'AI Automation Agency ROI, Retainer & Proposal Pricing Calculator',
    h1: 'AI Automation Agency ROI & Proposal Calculator',
    valueProp:
      'Turn client labor hours saved and workflow run costs into defensible setup fees, monthly retainers, and payback period metrics.',
    shortDesc: 'Model client labor savings, payback months & value-based agency retainers.',
    category: 'saas-agency',
    categoryLabel: 'AI SaaS, Voice, Media & Agency Pricing',
    primaryAffiliateCategory: 'template_gumroad',
    relatedSlugs: ['ai-saas-gross-margin', 'voice-ai-cost-per-minute', 'unlimited-ai-plan-limits'],
  },
  {
    slug: 'bulk-image-video-gen-budget',
    title: 'Bulk AI Image & Video Generation API vs Self-Hosted GPU Calculator',
    h1: 'Bulk AI Image & Video Generation Budget Calculator',
    valueProp:
      'Compare commercial image and video generation APIs against self-hosted open-weight GPU pods across batch volume and rejection retries.',
    shortDesc: 'Commercial media APIs vs self-hosted FLUX/Wan cloud GPU batch budgets.',
    category: 'saas-agency',
    categoryLabel: 'AI SaaS, Voice, Media & Agency Pricing',
    primaryAffiliateCategory: 'cloud_gpu',
    relatedSlugs: ['voice-ai-cost-per-minute', 'ai-saas-gross-margin', 'automation-proposal-roi'],
  },
];

export function getCalculatorBySlug(slug: string): CalculatorMeta | undefined {
  return CALCULATORS.find((calc) => calc.slug === slug);
}

export function getRelatedCalculators(slug: string): CalculatorMeta[] {
  const current = getCalculatorBySlug(slug);
  if (!current) return [];
  return current.relatedSlugs
    .map((relSlug) => getCalculatorBySlug(relSlug))
    .filter((item): item is CalculatorMeta => Boolean(item));
}
