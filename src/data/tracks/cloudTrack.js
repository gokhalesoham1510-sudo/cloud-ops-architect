export const cloudTrack = {
  id: 'track-cloud-architecture',
  topic: 'Cloud Architecture',
  title: 'Cloud Architecture',
  description:
    'Master scalable web infrastructure from your first Load Balancer and VM cluster through cost-per-dollar optimization, autoscaler bottlenecks, multi-region resilience, and a full capstone traffic surge.',
  icon: '☁️',
  accentColor: 'purple',
  difficultyRange: 'Beginner → Advanced',
  estimatedMinutes: 35,
  stages: [
    {
      id: 'cloud-s1-core-routing',
      stage: 1,
      stageTheme: 'Core Pipeline & Basic Flow',
      topic: 'Cloud Architecture',
      title: 'Load Balancing Fundamentals',
      difficulty: 'Beginner',
      budget: 500,
      durationSeconds: 50,
      baseTraffic: 60,
      peakTraffic: 560,
      trafficUnit: 'RPS',
      accentColor: 'purple',
      storyBriefing:
        'A sudden wave of visitors just discovered our startup landing page! Error logs are blinking red and traffic is climbing to 560 RPS. Deploy a Load Balancer to direct incoming traffic and wire Virtual Machines (VMs) beneath it to keep the site alive.',
      objective:
        'Deploy 1 Load Balancer ($100) and connect at least 2 Virtual Machines ($50 each) from its bottom output ports to the VMs’ top input ports. Stay within $500 and survive 50 seconds up to 560 RPS.',
      hint:
        '1 Load Balancer (400 RPS) connected to 2 VMs (100 RPS each) yields 600 RPS of active capacity — enough to outlast the 560 RPS peak! Unlinked nodes add 0 capacity.',
      learningOutcomes: [
        'Explain how HTTP traffic (RPS) ramps up and pressures web server stability.',
        'Describe how a Load Balancer distributes requests across worker Virtual Machines.',
        'Calculate active capacity from fully wired Tier 1 → Tier 2 paths.',
      ],
      theory: {
        analogy: {
          title: 'The Busy Restaurant Host',
          summary:
            'Think of your website as a busy restaurant facing a sudden dinner rush of hungry guests.',
          details: [
            'The Load Balancer (Tier 1) is the Host greeting customers at the door and routing them evenly to open tables.',
            'Each Virtual Machine (Tier 2) is a Chef cooking meals in the kitchen. Chefs only receive orders if the Host routes guests to them via cables.',
            'Unwired nodes are idle staff sitting in the breakroom — they cost money and serve zero meals.',
          ],
          keyTakeaway:
            'A Host without Chefs serves nothing, and unlinked Chefs do zero work. Both tiers must be wired together.',
        },
        coreConcept: {
          title: 'Two-Tier Horizontal Routing',
          summary:
            'Modern web apps survive spikes by placing a routing layer in front of interchangeable worker servers.',
          details: [
            'Every incoming request lands on a Tier 1 Load Balancer first, which selects a healthy Tier 2 VM using algorithms like Round Robin or Least Connections.',
            'Horizontal scaling adds more identical VMs behind the Load Balancer instead of buying one giant server.',
            'In this lab, active capacity equals the sum of capacities of all nodes connected along a complete Tier 1 → Tier 2 path.',
          ],
          keyTakeaway: 'Wire bottom output ports of Tier 1 down into top input ports of Tier 2.',
        },
        componentsGuide: {
          title: 'Cloud Building Blocks',
          summary: 'Pair routing capacity with worker compute to bring your site online.',
          items: [
            {
              typeId: 'cloud_lb',
              role: 'Tier 1 Entry Router (Traffic Host)',
              tradeoff: '$100 for 400 RPS and 3 downstream output ports. Must connect to at least 1 VM to activate.',
            },
            {
              typeId: 'cloud_vm',
              role: 'Tier 2 Compute Worker (Chef)',
              tradeoff: '$50 for 100 RPS. Cheap to scale incrementally, but useless when unlinked.',
            },
          ],
          keyTakeaway: '1 Load Balancer + 2 VMs costs only $200 and delivers 600 RPS (> 560 peak).',
        },
        bottleneckRule: {
          title: 'Capacity Exhaustion (5-Second SLA Window)',
          summary: 'Exceeding active wired capacity triggers a 5-second crash countdown.',
          threshold: 'Traffic > Active Capacity for > 5 seconds',
          whyItHappens: [
            'When incoming RPS surpasses processing power, requests queue in memory and time out.',
            'Clients retry failed requests, creating a retry storm that accelerates downtime.',
          ],
          prevention: 'Wire at least 600 RPS of active capacity before pressing Initiate Traffic.',
        },
      },
      quiz: [
        {
          question: 'Why does placing an unlinked Virtual Machine on the canvas add 0 RPS to active capacity?',
          options: [
            'VMs only work in Tier 1 positions',
            'Traffic cannot reach the VM unless a Load Balancer routes cables to it',
            'VMs require a minimum of 4 Load Balancers first',
            'Unlinked VMs automatically shut down to save $50',
          ],
          correctIndex: 1,
          explanation: 'A worker VM only processes requests when wired downstream from an active Tier 1 Load Balancer.',
        },
        {
          question: 'What is the active capacity of 1 Load Balancer (400 RPS) properly wired to 2 VMs (100 RPS each)?',
          options: ['200 RPS', '400 RPS', '600 RPS', '800 RPS'],
          correctIndex: 2,
          explanation: 'Both tiers are on a complete Tier 1 → Tier 2 path: 400 + 100 + 100 = 600 RPS.',
        },
        {
          question: 'Which real-world action corresponds to "horizontal scaling"?',
          options: [
            'Adding more identical VM workers behind a Load Balancer',
            'Deleting your Load Balancer to save budget',
            'Increasing cable color brightness',
            'Running all traffic through a single disconnected server',
          ],
          correctIndex: 0,
          explanation: 'Horizontal scaling adds parallel instances rather than upgrading a single machine.',
        },
      ],
      nodeTypes: [
        { typeId: 'cloud_lb', label: 'Load Balancer', icon: '⚖️', color: 'purple', cost: 100, capacity: 400, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Distributes requests across up to 3 VMs.' },
        { typeId: 'cloud_vm', label: 'Virtual Machine', icon: '🖥️', color: 'cyan', cost: 50, capacity: 100, tier: 2, maxOutputs: 0, unit: 'RPS', shortRole: 'Processes web requests routed from an LB.' },
      ],
    },
    {
      id: 'cloud-s2-cost-tradeoffs',
      stage: 2,
      stageTheme: 'Throughput & Cost/Capacity Trade-offs',
      topic: 'Cloud Architecture',
      title: 'Cost-Efficiency & Fan-Out Limits',
      difficulty: 'Intermediate',
      budget: 300,
      durationSeconds: 55,
      baseTraffic: 120,
      peakTraffic: 900,
      trafficUnit: 'RPS',
      accentColor: 'purple',
      storyBriefing:
        'Our launch hit the front page and demand surges to 900 RPS — yet finance capped your budget at exactly $300! Analyze capacity-per-dollar carefully and respect the 3-port fan-out limit on every Load Balancer.',
      objective:
        'Build an active Tier 1 → Tier 2 topology within $300 delivering ≥ 900 RPS to survive the 55-second spike.',
      hint:
        'Load Balancers give 4.0 RPS/$ ($100 → 400 RPS), while VMs give 2.0 RPS/$ ($50 → 100 RPS). Deploying 2 Load Balancers + 2 VMs costs $300 and yields 1,000 RPS!',
      learningOutcomes: [
        'Compare capacity-per-dollar ratios across routing and compute tiers.',
        'Spot when single-router designs hit physical/logical port fan-out limits.',
        'Eliminate single points of failure by introducing a second Load Balancer.',
      ],
      theory: {
        analogy: {
          title: 'Dual Highway Toll Plazas',
          summary: 'When 900 cars/sec leave a stadium, adding extra booths behind one narrow ramp still clogs traffic.',
          details: [
            'One entrance ramp (LB) only has 3 exit lanes (ports). You cannot wire a 4th VM to it.',
            'Opening a second toll plaza doubles routing capacity and spreads traffic across redundant entry points.',
          ],
          keyTakeaway: 'Scale entry routers and workers together when budgets are tight.',
        },
        coreConcept: {
          title: 'Capacity-Per-Dollar Optimization',
          summary: 'Every dollar buys a different amount of throughput depending on which tier you invest in.',
          details: [
            'LB: 400 RPS ÷ $100 = 4.0 RPS per dollar. VM: 100 RPS ÷ $50 = 2.0 RPS per dollar.',
            '1 LB + 3 VMs costs $250 and yields only 700 RPS — failing late in the spike.',
            '2 LBs + 2 VMs costs $300 and delivers 1,000 RPS with built-in router redundancy.',
          ],
          keyTakeaway: 'Always calculate RPS/$ AND port limits before spending your budget.',
        },
        componentsGuide: {
          title: 'Budget-Constrained Hardware',
          summary: 'Every dollar of your $300 counts with zero room for unlinked waste.',
          items: [
            { typeId: 'cloud_lb', role: 'Tier 1 Entry Router (4.0 RPS/$)', tradeoff: 'High efficiency ($100 → 400 RPS) and 3 ports; requires a linked VM.' },
            { typeId: 'cloud_vm', role: 'Tier 2 Compute Worker (2.0 RPS/$)', tradeoff: 'Lower efficiency ($50 → 100 RPS) but essential to complete every routing path.' },
          ],
          keyTakeaway: 'Invest heavily in the highest RPS/$ tier that still maintains full end-to-end links.',
        },
        bottleneckRule: {
          title: 'Late-Spike Saturation & Port Wall',
          summary: 'Under-provisioned systems pass early waves then crash right before peak.',
          threshold: 'Traffic (up to 900 RPS) > Active Capacity for > 5 seconds',
          whyItHappens: [
            'At 1 LB + 3 VMs (700 RPS), the final 15 seconds push demand past capacity.',
            'All 3 bottom ports on the single LB are occupied, blocking further VM scaling.',
          ],
          prevention: 'Pre-plan ≥ 900 RPS total active capacity with 2 active Load Balancers.',
        },
      },
      quiz: [
        {
          question: 'Which node gives higher throughput per dollar in this stage?',
          options: [
            'Virtual Machine (2.0 RPS/$)',
            'Load Balancer (4.0 RPS/$)',
            'Both are identical (3.0 RPS/$)',
            'Neither affects throughput',
          ],
          correctIndex: 1,
          explanation: 'A Load Balancer provides 400 RPS for $100 (4.0 RPS/$), double the VM’s 100 RPS for $50 (2.0 RPS/$).',
        },
        {
          question: 'Why does 1 LB + 3 VMs fail this stage?',
          options: [
            'It exceeds the $300 budget',
            'It violates Tier 3 rules',
            'It only delivers 700 RPS against a 900 RPS peak',
            'Load Balancers only have 1 output port',
          ],
          correctIndex: 2,
          explanation: '400 + 3×100 = 700 RPS, which falls 200 RPS short of the 900 RPS peak.',
        },
        {
          question: 'What architectural benefit comes from running 2 Load Balancers instead of 1?',
          options: [
            'Removes the single point of failure at the entry layer',
            'Eliminates the need for VMs completely',
            'Makes refunds 100% during live traffic',
            'Disables SLA monitoring',
          ],
          correctIndex: 0,
          explanation: 'Multiple entry routers prevent a single router outage from dropping all traffic.',
        },
      ],
      nodeTypes: [
        { typeId: 'cloud_lb', label: 'Load Balancer', icon: '⚖️', color: 'purple', cost: 100, capacity: 400, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'High-efficiency router (4 RPS/$) with 3 ports.' },
        { typeId: 'cloud_vm', label: 'Virtual Machine', icon: '🖥️', color: 'cyan', cost: 50, capacity: 100, tier: 2, maxOutputs: 0, unit: 'RPS', shortRole: 'Compute worker activating connected LB.' },
      ],
    },
    {
      id: 'cloud-s3-api-gateway-limit',
      stage: 3,
      stageTheme: 'Single-Point Bottleneck Management',
      topic: 'Cloud Architecture',
      title: 'Microservices & Auth Bottlenecks',
      difficulty: 'Intermediate',
      budget: 760,
      durationSeconds: 60,
      baseTraffic: 120,
      peakTraffic: 900,
      trafficUnit: 'RPS',
      accentColor: 'purple',
      storyBriefing:
        'Now our platform uses microservices! An API Gateway routes requests to stateless App Containers, which all verify tokens against a central Auth Service. Connect too many containers to one Auth Service (over 260 RPS) and login validation melts down!',
      objective:
        'Wire a 3-tier chain (API Gateway → App Container → Auth Service) within $760, reach ≥ 900 RPS, and keep every Auth Service at or below 260 RPS wired load.',
      hint:
        'Each App Container sends 120 RPS to its Auth Service. Wiring 3 containers into 1 Auth Service creates 360 RPS (> 260 limit!). Split across 2 Auth Services ($190 each).',
      learningOutcomes: [
        'Trace a 3-tier microservice call chain from edge gateway to shared backend service.',
        'Identify fan-in bottlenecks where stateless scaling overwhelms a downstream dependency.',
        'Partition worker containers across multiple downstream service replicas.',
      ],
      theory: {
        analogy: {
          title: 'Airport Security Checkpoints',
          summary: 'Adding 20 check-in kiosks still backs up if every passenger must pass through one ID desk.',
          details: [
            'The API Gateway (Tier 1) directs passengers to check-in kiosks.',
            'App Containers (Tier 2) print boarding passes quickly, sending passengers downstream.',
            'The Auth Service (Tier 3) checks passports one by one — over 260/sec creates a massive terminal jam.',
          ],
          keyTakeaway: 'Scaling stateless middle tiers exposes bottlenecks in shared downstream services.',
        },
        coreConcept: {
          title: 'Fan-In Overload & Service Replication',
          summary: 'Downstream microservices enforce strict concurrency and cryptographic verification ceilings.',
          details: [
            'Each App Container forwards 120 RPS of token-check load into its connected Auth Service.',
            '2 Containers → 1 Auth Service = 240 RPS (92%, safe). 3 Containers → 1 Auth Service = 360 RPS (138%, overload!).',
            'Replicating the Auth Service horizontally lets you split container fan-in evenly.',
          ],
          keyTakeaway: 'Every node must complete Tier 1 → Tier 2 → Tier 3 AND respect maxLoadLimit.',
        },
        componentsGuide: {
          title: 'Microservice Tiers',
          summary: 'Shared Tier 3 services cost more ($190) and enforce a strict load limit.',
          items: [
            { typeId: 'api_gw', role: 'Tier 1 API Gateway', tradeoff: '$100 for 300 RPS and 3 ports; routes external requests to containers.' },
            { typeId: 'app_svc', role: 'Tier 2 App Container', tradeoff: '$75 for 120 RPS; forwards 120 RPS to 1 downstream Auth Service.' },
            { typeId: 'auth_svc', role: 'Tier 3 Auth Service', tradeoff: '$190 for 260 RPS and strict 260 RPS maxLoadLimit. Max 2 containers per instance!' },
          ],
          keyTakeaway: '1 Gateway + 2 Containers + 2 Auth Services costs $630 and delivers 1,060 RPS safely.',
        },
        bottleneckRule: {
          title: 'Auth Token Validation Overload (260 RPS)',
          summary: 'Signature checks and session lookups saturate a single Auth Service above 260 RPS.',
          threshold: 'Auth Service wired load > 260 RPS (3+ App Containers on 1 Auth)',
          whyItHappens: [
            'Each container pushes 120 RPS of validation requests down one wire.',
            '3 containers equal 360 RPS — saturating CPU/locks and triggering pulsing red SLA failure.',
          ],
          prevention: 'Deploy at least 2 Auth Services and attach at most 2 App Containers to each.',
        },
      },
      quiz: [
        {
          question: 'How many App Containers (120 RPS each) can safely connect to a single Auth Service (maxLoadLimit 260 RPS)?',
          options: ['1 maximum', '2 maximum (240 RPS)', '3 maximum (360 RPS)', 'Unlimited'],
          correctIndex: 1,
          explanation: '2 × 120 = 240 RPS stays below 260 RPS; a 3rd pushes load to 360 RPS and triggers overload.',
        },
        {
          question: 'What happens if an App Container is wired to the API Gateway but NOT to an Auth Service?',
          options: [
            'It runs at double speed',
            'It remains unlinked and contributes 0 active capacity',
            'It bypasses security automatically',
            'It refunds 100% automatically',
          ],
          correctIndex: 1,
          explanation: 'In a 3-tier lab, nodes only become active when on a complete Tier 1 → Tier 2 → Tier 3 path.',
        },
        {
          question: 'What is "fan-in" in microservice architecture?',
          options: [
            'Multiple upstream callers funneling requests into a single downstream service',
            'Deleting old virtual machines',
            'Turning HTTP into plain text',
            'Scaling only the user browser',
          ],
          correctIndex: 0,
          explanation: 'High fan-in concentrates upstream demand onto one shared service, risking a bottleneck.',
        },
      ],
      nodeTypes: [
        { typeId: 'api_gw', label: 'API Gateway', icon: '🚪', color: 'cyan', cost: 100, capacity: 300, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Routes client traffic to up to 3 App Containers.' },
        { typeId: 'app_svc', label: 'App Container', icon: '📦', color: 'purple', cost: 75, capacity: 120, tier: 2, maxOutputs: 1, unit: 'RPS', shortRole: 'Runs business logic; forwards 120 RPS to Auth.' },
        { typeId: 'auth_svc', label: 'Auth Service', icon: '🔐', color: 'amber', cost: 190, capacity: 260, tier: 3, maxLoadLimit: 260, maxOutputs: 0, unit: 'RPS', shortRole: 'Verifies tokens; saturates above 260 RPS.' },
      ],
    },
    {
      id: 'cloud-s4-multi-region',
      stage: 4,
      stageTheme: 'Multi-Tier Load Distribution & Resilience',
      topic: 'Cloud Architecture',
      title: 'Multi-AZ Resilience & Workers',
      difficulty: 'Advanced',
      budget: 920,
      durationSeconds: 65,
      baseTraffic: 160,
      peakTraffic: 1200,
      trafficUnit: 'RPS',
      accentColor: 'purple',
      storyBriefing:
        'Enterprise customers demand high availability across Availability Zones! Traffic climbs to 1,200 RPS. Balance multiple Global Routers, Regional Ingress Clusters, and Worker Pools while keeping every Worker Pool at or below 300 RPS.',
      objective:
        'Construct a resilient 3-tier topology (Global Router → Ingress Cluster → Worker Pool) within $920, reach ≥ 1,200 RPS, and keep every Worker Pool ≤ 300 RPS.',
      hint:
        'Each Ingress Cluster sends 150 RPS downstream. With 2 Worker Pools ($210 each, limit 300 RPS), you can safely wire up to 2 Ingress Clusters per pool — and adding a 2nd Global Router gives huge redundant capacity!',
      learningOutcomes: [
        'Combine redundancy at Tier 1 with balanced fan-in at Tier 3.',
        'Design architectures that absorb regional traffic surges without single-node saturation.',
        'Quantify resilience vs. budget headroom across multi-AZ deployments.',
      ],
      theory: {
        analogy: {
          title: 'Twin Power Grids Across Two Cities',
          summary: 'Reliable national utilities never run an entire metropolis off one substation.',
          details: [
            'Global Routers (Tier 1) steer power demand across independent regional hubs.',
            'Ingress Clusters (Tier 2) step down and distribute requests cleanly.',
            'Worker Pools (Tier 3) are power substations with strict thermal ceilings (300 RPS each).',
          ],
          keyTakeaway: 'Balanced multi-zone clusters eliminate hotspots and survive heavy surges.',
        },
        coreConcept: {
          title: 'Active-Active Multi-AZ Distribution',
          summary: 'Active-active clusters run live capacity in parallel zones rather than letting backups sit idle.',
          details: [
            'Redundant Tier 1 Global Routers add entry throughput and protect against zone failures.',
            'Each Tier 2 Ingress Cluster feeds 150 RPS into a Tier 3 Worker Pool.',
            'Keeping 2 Ingress Clusters per Worker Pool yields exactly 300/300 RPS (100% safe utilization).',
          ],
          keyTakeaway: 'Distribute Tier 2 nodes symmetrically across Tier 3 pools to maximize headroom.',
        },
        componentsGuide: {
          title: 'Multi-AZ Components',
          summary: 'Balance expensive Worker Pools against affordable entry routers.',
          items: [
            { typeId: 'global_rtr', role: 'Tier 1 Global Router', tradeoff: '$110 for 360 RPS and 3 ports; strong capacity per dollar.' },
            { typeId: 'ingress', role: 'Tier 2 Ingress Cluster', tradeoff: '$85 for 150 RPS; forwards 150 RPS downstream to a Worker Pool.' },
            { typeId: 'worker_pool', role: 'Tier 3 Worker Pool', tradeoff: '$210 for 300 RPS and strict 300 RPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 Global Routers + 2 Ingress + 2 Worker Pools = $810 → 1,620 RPS with each pool at 50%!',
        },
        bottleneckRule: {
          title: 'Worker Pool Thermal Limit (300 RPS)',
          summary: 'Over-subscribing a single Worker Pool with 3+ Ingress Clusters triggers cascading timeouts.',
          threshold: 'Worker Pool wired load > 300 RPS',
          whyItHappens: [
            '3 × 150 RPS = 450 RPS on one Worker Pool (150% overload).',
            'Even if total system capacity exceeds 1,200 RPS, one overloaded pool fails the entire SLA.',
          ],
          prevention: 'Spread Ingress Clusters evenly across at least 2 Worker Pools.',
        },
      },
      quiz: [
        {
          question: 'Why does an active-active design outperform an active-passive backup during peak surges?',
          options: [
            'Both zones actively share live load instead of leaving standby hardware idle',
            'Active-passive doubles network latency intentionally',
            'Active-active removes Tier 1 completely',
            'Active-passive costs $0',
          ],
          correctIndex: 0,
          explanation: 'Active-active clusters use all deployed capacity simultaneously, increasing headroom and resilience.',
        },
        {
          question: 'With 2 Ingress Clusters (150 RPS each) on Worker Pool A and 0 on Pool B, what is Pool A’s load?',
          options: ['150 RPS', '300 RPS (at exact limit)', '450 RPS (overload)', '0 RPS'],
          correctIndex: 1,
          explanation: '2 × 150 = 300 RPS, right at the 300 RPS maxLoadLimit — risky if a 3rd is added!',
        },
        {
          question: 'If you have 2 Global Routers + 2 Ingress + 2 Worker Pools (split 1-and-1), what is the total active capacity?',
          options: ['1,020 RPS', '1,320 RPS', '1,620 RPS', '900 RPS'],
          correctIndex: 2,
          explanation: '2×360 + 2×150 + 2×300 = 720 + 300 + 600 = 1,620 RPS.',
        },
      ],
      nodeTypes: [
        { typeId: 'global_rtr', label: 'Global Router', icon: '🌍', color: 'cyan', cost: 110, capacity: 360, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Steers multi-AZ traffic to up to 3 Ingress Clusters.' },
        { typeId: 'ingress', label: 'Ingress Cluster', icon: '📡', color: 'purple', cost: 85, capacity: 150, tier: 2, maxOutputs: 1, unit: 'RPS', shortRole: 'Terminates TLS; forwards 150 RPS to a Worker Pool.' },
        { typeId: 'worker_pool', label: 'Worker Pool', icon: '🏗️', color: 'emerald', cost: 210, capacity: 300, tier: 3, maxLoadLimit: 300, maxOutputs: 0, unit: 'RPS', shortRole: 'Executes workloads; limit of 300 RPS load.' },
      ],
    },
    {
      id: 'cloud-s5-capstone-surge',
      stage: 5,
      stageTheme: 'Full-System Capstone Surge',
      topic: 'Cloud Architecture',
      title: 'Hyper-Scale Cloud Capstone',
      difficulty: 'Advanced',
      budget: 1080,
      durationSeconds: 75,
      baseTraffic: 220,
      peakTraffic: 1650,
      trafficUnit: 'RPS',
      accentColor: 'purple',
      storyBriefing:
        'Final cloud exam! A global product drop hits 1,650 RPS across 75 intense seconds. Architect an end-to-end stack — Edge Mesh, Autoscaling Pods, and Persistent Clusters — under a tight $1,080 budget while keeping every Persistent Cluster ≤ 320 RPS.',
      objective:
        'Deliver ≥ 1,650 RPS across a complete 3-tier stack within $1,080 and keep every Persistent Cluster at or below 320 RPS wired load for 75 seconds.',
      hint:
        'Each Autoscaling Pod sends 160 RPS down. 2 pods per Persistent Cluster = 320/320 RPS exact! Deploy 2 Edge Meshes ($120 ea) + 3 Pods ($90 ea) + 2 Clusters ($250 ea) = $1,010 → 1,780 RPS!',
      learningOutcomes: [
        'Synthesize cost efficiency, port fan-out, and downstream bottleneck protection together.',
        'Operate comfortably near capacity thresholds without triggering 5-second SLA crashes.',
        'Evaluate real-time trade-offs when expanding live production infrastructure.',
      ],
      theory: {
        analogy: {
          title: 'Conducting a Full Symphony Orchestra',
          summary: 'At hyper-scale, every section of the orchestra must play in exact tempo under a fixed hall budget.',
          details: [
            'Edge Meshes (Tier 1) act as section leaders absorbing massive surges at the boundary.',
            'Autoscaling Pods (Tier 2) multiply harmony lines dynamically.',
            'Persistent Clusters (Tier 3) are heavy brass/percussion foundations — overload one and the whole concert falls apart.',
          ],
          keyTakeaway: 'Great cloud architects optimize the entire chain, never just one shiny box.',
        },
        coreConcept: {
          title: 'End-to-End Hyper-Scale Budgeting',
          summary: 'Real capstone outages occur when teams overspend on compute and under-provision stateful clusters.',
          details: [
            'With 1,650 RPS peak, every tier must scale together cleanly under $1,080.',
            'Autoscaling Pods emit 160 RPS each; Persistent Clusters tolerate max 320 RPS (at most 2 pods per cluster).',
            'Leaving a $70 live buffer lets you respond if an unexpected hotspot appears.',
          ],
          keyTakeaway: 'Verify BOTH total capacity (≥ 1,650) AND per-cluster load (≤ 320) before launch.',
        },
        componentsGuide: {
          title: 'Capstone Cloud Stack',
          summary: 'Precision sizing separates passing from SLA failure.',
          items: [
            { typeId: 'edge_mesh', role: 'Tier 1 Edge Mesh', tradeoff: '$120 for 400 RPS (3.3 RPS/$) and 3 output ports.' },
            { typeId: 'auto_pod', role: 'Tier 2 Autoscaling Pod', tradeoff: '$90 for 160 RPS; feeds 160 RPS down to a Persistent Cluster.' },
            { typeId: 'persist_cluster', role: 'Tier 3 Persistent Cluster', tradeoff: '$250 for 320 RPS and strict 320 RPS maxLoadLimit (max 2 pods).' },
          ],
          keyTakeaway: '2 Edge Mesh + 3 Pods + 2 Clusters = $1,010 → 1,920? Wait: 800 + 480 + 640 = 1,920 RPS!',
        },
        bottleneckRule: {
          title: 'Stateful Cluster Collapse (320 RPS Limit)',
          summary: 'Exceeding 320 RPS on a Persistent Cluster triggers unrecoverable replication lag.',
          threshold: 'Cluster load > 320 RPS OR Total Traffic > Capacity (5s)',
          whyItHappens: [
            '3 Autoscaling Pods wired to 1 cluster push 480 RPS (150% overload).',
            'Under peak surge (1,650 RPS), any single-cluster bottleneck immediately kills SLA.',
          ],
          prevention: 'Split pods evenly across at least 2 Persistent Clusters (max 2 pods per cluster).',
        },
      },
      quiz: [
        {
          question: 'What is the maximum number of Autoscaling Pods (160 RPS each) a single Persistent Cluster (limit 320 RPS) can handle?',
          options: ['1 pod', '2 pods (320 RPS)', '3 pods (480 RPS)', '4 pods (640 RPS)'],
          correctIndex: 1,
          explanation: '2 × 160 = 320 RPS hits the exact safe ceiling; 3 pods would overload it at 480 RPS.',
        },
        {
          question: 'Why is keeping a small unspent budget buffer helpful during the 75-second live surge?',
          options: [
            'To allow emergency node deployment or replacement if traffic spikes',
            'Because unspent money automatically adds 500 RPS',
            'Because Node deletion gives 200% refunds',
            'Buffers prevent Tier 1 connections',
          ],
          correctIndex: 0,
          explanation: 'Keeping headroom cash enables real-time incident response without relying solely on 50% live refunds.',
        },
        {
          question: 'For 2 Edge Meshes (400 ea), 3 Pods (160 ea), and 2 Clusters (320 ea), what is total active capacity?',
          options: ['1,480 RPS', '1,650 RPS', '1,920 RPS', '2,200 RPS'],
          correctIndex: 2,
          explanation: '2×400 + 3×160 + 2×320 = 800 + 480 + 640 = 1,920 RPS, well above 1,650 RPS.',
        },
      ],
      nodeTypes: [
        { typeId: 'edge_mesh', label: 'Edge Mesh', icon: '🕸️', color: 'cyan', cost: 120, capacity: 400, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Global mesh routing up to 3 Autoscaling Pods.' },
        { typeId: 'auto_pod', label: 'Autoscaling Pod', icon: '🚀', color: 'purple', cost: 90, capacity: 160, tier: 2, maxOutputs: 1, unit: 'RPS', shortRole: 'Elastic compute pod sending 160 RPS downstream.' },
        { typeId: 'persist_cluster', label: 'Persist Cluster', icon: '🛡️', color: 'orange', cost: 250, capacity: 320, tier: 3, maxLoadLimit: 320, maxOutputs: 0, unit: 'RPS', shortRole: 'Stateful backend cluster; limit 320 RPS load.' },
      ],
    },
  ],
};
