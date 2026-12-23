export const presetLevels = [
  {
    id: 'cloud-data-spike',
    topic: 'Cloud Architecture',
    title: 'Load Balancing & Traffic Spikes',
    difficulty: 'Intermediate',
    budget: 300,
    durationSeconds: 60,
    baseTraffic: 120,
    peakTraffic: 900,
    trafficUnit: 'RPS',
    accentColor: 'purple',
    storyBriefing:
      'Word is out, and our startup just landed on the front page of the internet! Traffic climbs aggressively all the way to 900 RPS, yet finance slashed your deployment budget down to a strict $300. A single Load Balancer with a couple of VMs will crumble under this surge. Plan your exact topology before initiating traffic, maximize capacity per dollar, and keep every port working cleanly!',
    objective:
      'Use your exact $300 budget to build an active topology delivering at least 900 RPS of capacity and survive the full 60-second traffic surge.',
    hint:
      'Compare cost-efficiency! 1 LB + 3 VMs costs $250 and yields 700 RPS (not enough). Spending the exact $300 on 2 Load Balancers ($200) + 2 Virtual Machines ($100) gives you 1,000 RPS!',
    learningOutcomes: [
      'Optimize infrastructure cost-efficiency (capacity per dollar) under strict budget constraints.',
      'Recognize when single-entry-point designs hit port limits (3 outputs per LB) and require multi-LB scaling.',
      'Apply horizontal scaling across both Tier 1 routing and Tier 2 compute layers simultaneously.',
      'Eliminate single points of failure by splitting traffic across redundant Load Balancers.',
    ],
    theory: {
      analogy: {
        title: 'Dual Highway Toll Plazas',
        summary:
          'When a city stadium lets out 900 cars a second, piling extra booths behind one narrow highway ramp still causes gridlock.',
        details: [
          'A single entrance ramp (1 Load Balancer) has only 3 exit lanes (output ports). Even with unlimited cash, you cannot squeeze a 4th lane onto that ramp.',
          'To handle a massive surge, civil engineers open a SECOND toll plaza (a 2nd Load Balancer) with its own lanes feeding into the highway booths (VMs).',
          'Because you have a tight budget of $300, every dollar spent on the wrong tier leaves you short of the 900 RPS finish line.',
        ],
        keyTakeaway:
          'Scaling only the worker tier eventually hits a fan-out wall. Real architectures scale entry routers and workers together.',
      },
      coreConcept: {
        title: 'Capacity-Per-Dollar & Fan-Out Limits',
        summary:
          'Every architectural layer carries both a throughput ceiling and a physical/logical fan-out limit — optimizing for cost requires solving both at once.',
        details: [
          'Load Balancer economics: $100 buys 400 RPS → 4.0 RPS per dollar. Virtual Machine economics: $50 buys 100 RPS → 2.0 RPS per dollar.',
          'Because each Load Balancer has 3 output ports, it can wire up to 3 VMs — and it activates as soon as it feeds at least 1 VM. Two active Load Balancers each feeding 1 VM unlocks 2×400 + 2×100 = 1,000 RPS for exactly $300.',
          'Adding a second Load Balancer also removes the single point of failure: if one router restarts or loses connectivity, the second continues carrying live user traffic.',
        ],
        keyTakeaway:
          'Check BOTH the math (cost vs capacity) AND the topology constraint (maxOutputs = 3). Tier 1 delivers 2× better capacity per dollar than Tier 2 here.',
      },
      componentsGuide: {
        title: 'Hardware Roles & Budget Math',
        summary:
          'You have $300 total — zero margin for wasted or unlinked components.',
        items: [
          {
            typeId: 'lb',
            role: 'Tier 1 Entry Router (4.0 RPS / $)',
            tradeoff:
              'Costs $100 for 400 RPS and 3 ports. Best capacity-per-dollar component in the level, but inactive unless wired down to a VM.',
          },
          {
            typeId: 'vm',
            role: 'Tier 2 Compute Worker (2.0 RPS / $)',
            tradeoff:
              'Costs $50 for 100 RPS. Necessary to activate each Load Balancer and fulfill downstream compute, yet buying 4 VMs alone leaves no budget for a 2nd LB.',
          },
        ],
        keyTakeaway:
          'Winning budget split: 2× Load Balancer ($200) + 2× Virtual Machine ($100) = $300 → 1,000 RPS (111% of the 900 RPS peak).',
      },
      bottleneckRule: {
        title: 'Under-Provisioned Peak & Port Exhaustion',
        summary:
          'Two traps sink engineers here: spending too heavily on VMs, and running out of LB output ports.',
        threshold: 'Traffic (up to 900 RPS) > Active Capacity for > 5 seconds',
        whyItHappens: [
          '1 LB + 3 VMs costs $250 and produces 700 RPS — it passes early waves effortlessly, then collapses in the final 15 seconds when traffic crosses 700 RPS.',
          'You cannot attach a 4th VM to that single LB because all 3 bottom ports are occupied, and your remaining $50 cannot buy a second LB.',
          'With 0 dollars left over in a winning live run, deleting an active node mid-spike only refunds 50%, making pre-deployment planning crucial.',
        ],
        prevention:
          'Verify your topology hits ≥ 900 RPS during BUILD before hitting Initiate Traffic. Each LB must connect to at least 1 VM (bottom port → top port).',
      },
    },
    nodeTypes: [
      {
        typeId: 'lb',
        label: 'Load Balancer',
        icon: '⚖️',
        color: 'purple',
        cost: 100,
        capacity: 400,
        tier: 1,
        maxOutputs: 3,
        unit: 'RPS',
        shortRole: 'High-efficiency router (4 RPS/$) with 3 output ports.',
      },
      {
        typeId: 'vm',
        label: 'Virtual Machine',
        icon: '🖥️',
        color: 'cyan',
        cost: 50,
        capacity: 100,
        tier: 2,
        maxOutputs: 0,
        unit: 'RPS',
        shortRole: 'Compute node that activates its connected Load Balancer.',
      },
    ],
  },

  {
    id: 'db-query-caching',
    topic: 'Database Systems',
    title: 'Query Caching & Index Optimization',
    difficulty: 'Beginner',
    budget: 750,
    durationSeconds: 60,
    baseTraffic: 100,
    peakTraffic: 850,
    trafficUnit: 'QPS',
    accentColor: 'indigo',
    storyBriefing:
      'Your e-commerce catalog is slowing to a crawl during a flash sale! Every user search hits the database layer, pushing demand up to 850 queries per second (QPS). Without smart caching and sharded database capacity, repeated reads slam into disk I/O limits and freeze checkout. Deploy a 3-tier pipeline — Query Router, Redis Cache, and Indexed SQL DB — and keep every SQL instance safely at or below 250 QPS.',
    objective:
      'Build a complete 3-tier pipeline (Query Router → Redis Cache → Indexed SQL DB) within your $750 budget, deliver ≥ 850 QPS total capacity, and keep every Indexed SQL DB at or below 250 QPS load.',
    hint:
      'Each Redis Cache forwards 125 QPS of miss/write load downstream. Wiring 3 caches into 1 Indexed SQL DB creates 375 QPS (> 250 limit = disk I/O saturation!). Deploy 2 Indexed SQL DBs ($200 each) and split your caches evenly across them.',
    learningOutcomes: [
      'Contrast sub-millisecond in-memory cache hits (Redis) against costly persistent disk I/O reads (SQL DB).',
      'Explain how B-Tree / Hash indexes accelerate lookups yet still cannot remove single-node write and I/O ceilings.',
      'Calculate fan-in load from multiple cache layers into relational database instances to prevent saturation.',
      'Design a resilient 3-tier cache-aside topology within a fixed infrastructure budget.',
    ],
    theory: {
      analogy: {
        title: 'A Librarian’s Desk vs. The Deep Archive Vault',
        summary:
          'Imagine hundreds of students asking the same five textbook questions right before finals week.',
        details: [
          'The Query Router (Tier 1) is the Front Information Desk directing every student’s question to the right study station.',
          'Each Redis Cache (Tier 2) is a Cheat Sheet Stack kept right on the Librarian’s desk. If the answer is already copied there (a cache hit), the student gets it instantaneously in memory!',
          'The Indexed SQL DB (Tier 3) is the Deep Archive Vault. Even with a perfectly alphabetized card catalog (an index), only so many people can walk into the vault per second before the hallway jams with disk I/O traffic.',
        ],
        keyTakeaway:
          'Memory caches absorb repetitive reads, but too many cache layers funneling cache misses into a single vault still overwhelm disk I/O.',
      },
      coreConcept: {
        title: 'Cache-Aside Pattern, Hit Ratios & B-Tree Indexing',
        summary:
          'High-throughput databases pair ultra-fast RAM caches with indexed disk storage so hot queries never touch spinning disks or SSD queues unnecessarily.',
        details: [
          'In the cache-aside pattern, the Query Router sends reads to Redis first. On a cache hit, Redis responds from RAM in ~0.5 ms — zero SQL execution needed. On a cache miss or write, the query falls through to the Indexed SQL DB.',
          'B-Tree indexes turn full-table scans O(n) into logarithmic lookups O(log n), slashing CPU work per query. However, index maintenance on writes, locks, buffer-pool misses, and disk fsync latency still impose a hard single-instance ceiling.',
          'In this lab, every active tier contributes throughput, and every Redis Cache node injects 125 QPS of worst-case miss/write demand into its parent Indexed SQL DB. Partitioning caches across 2 SQL DBs bounds disk I/O safely below 250 QPS per node.',
        ],
        keyTakeaway:
          'Wire strictly top-down: Tier 1 (Query Router) → Tier 2 (Redis Cache) → Tier 3 (Indexed SQL DB). Every layer must stay linked end-to-end to contribute capacity.',
      },
      componentsGuide: {
        title: 'Data Tier Roles & Cost Trade-offs',
        summary:
          'In-memory caching is affordable ($80), while durable indexed SQL nodes are expensive ($200) and strictly I/O-bounded.',
        items: [
          {
            typeId: 'query_router',
            role: 'Tier 1 Query Router (SQL / Cache Gateway)',
            tradeoff:
              'Costs $90 for 300 QPS capacity with 3 output ports. Directs read/write traffic into Redis Cache nodes.',
          },
          {
            typeId: 'redis_cache',
            role: 'Tier 2 Redis Cache (In-Memory Hit Layer)',
            tradeoff:
              'Low cost ($80) adding 125 QPS of fast RAM capacity. Connects down to 1 SQL DB (maxOutputs = 1), forwarding 125 QPS of cache-miss & write pressure.',
          },
          {
            typeId: 'sql_db',
            role: 'Tier 3 Indexed SQL DB (Persistent Storage)',
            tradeoff:
              'Highest cost ($200) for 250 QPS capacity and a strict 250 QPS maxLoadLimit. Safely absorbs up to 2 Redis Caches (250 QPS = 100%). A 3rd triggers disk I/O thrashing!',
          },
        ],
        keyTakeaway:
          'Balanced winning layout: 1 Query Router ($90) + 2 Redis Caches ($160) + 2 Indexed SQL DBs ($400) = $650 → 1,050 QPS, with each SQL DB at a cool 125/250 QPS (50%)!',
      },
      bottleneckRule: {
        title: 'Disk I/O Saturation & Cache-Miss Storm (250 QPS Limit)',
        summary:
          'Exceeding 250 QPS of wired cache demand on a single Indexed SQL DB exhausts disk IOPS and connection pools.',
        threshold: 'Indexed SQL DB wired load > 250 QPS (3+ Redis Caches on 1 DB)',
        whyItHappens: [
          'Each Redis Cache feeds 125 QPS of miss/write traffic down into its connected SQL DB.',
          '2 Redis Caches → 1 SQL DB = 250 QPS (exact ceiling: amber high load, still healthy!).',
          '3 Redis Caches → 1 SQL DB = 375 QPS (150% overload!). Buffer pool eviction spikes, lock contention stalls active transactions, and queries time out across the site.',
        ],
        prevention:
          'Deploy at least 2 Indexed SQL DBs and never connect more than 2 Redis Caches to a single SQL instance. Watch each DB load bar stay ≤ 250/250 QPS.',
      },
    },
    nodeTypes: [
      {
        typeId: 'query_router',
        label: 'Query Router',
        icon: '🔀',
        color: 'cyan',
        cost: 90,
        capacity: 300,
        tier: 1,
        maxOutputs: 3,
        unit: 'QPS',
        shortRole: 'Directs queries to up to 3 Redis Cache nodes.',
      },
      {
        typeId: 'redis_cache',
        label: 'Redis Cache',
        icon: '⚡',
        color: 'rose',
        cost: 80,
        capacity: 125,
        tier: 2,
        maxOutputs: 1,
        unit: 'QPS',
        shortRole: 'Serves hot reads from RAM; forwards 125 QPS to SQL.',
      },
      {
        typeId: 'sql_db',
        label: 'Indexed SQL DB',
        icon: '🗄️',
        color: 'indigo',
        cost: 200,
        capacity: 250,
        tier: 3,
        maxLoadLimit: 250,
        maxOutputs: 0,
        unit: 'QPS',
        shortRole: 'Persistent indexed store; I/O limit at 250 QPS.',
      },
    ],
  },

  {
    id: 'os-cpu-scheduling',
    topic: 'Operating Systems',
    title: 'CPU Process Scheduling',
    difficulty: 'Intermediate',
    budget: 750,
    durationSeconds: 75,
    baseTraffic: 100,
    peakTraffic: 950,
    trafficUnit: 'OPS',
    accentColor: 'amber',
    storyBriefing:
      'Your operating system kernel is facing a storm of concurrent background jobs, UI frames, and compiler threads climbing to 950 operations per second (OPS)! You must architect a three-tier scheduling pipeline: Job Dispatchers admit incoming processes into Ready Queues, which then feed physical CPU Cores. Be warned — piling too many Ready Queues onto a single CPU Core triggers catastrophic context-switch thrashing!',
    objective:
      'Wire a full 3-tier pipeline (Job Dispatcher → Ready Queue → CPU Core) within your $750 budget, reach ≥ 950 OPS total capacity, and keep every CPU Core’s wired load at or below 250 OPS.',
    hint:
      'Each Ready Queue feeds 120 OPS of demand downstream. Wiring 3 queues to 1 CPU Core creates 360 OPS (> 250 limit = thrashing!). Deploy 2 CPU Cores ($180 each) and split your Ready Queues across them (max 2 queues per core).',
    learningOutcomes: [
      'Trace the 3-tier OS scheduling pipeline from process admission to execution on physical CPU cores.',
      'Explain why excessive context switching degrades throughput (thrashing) on overloaded cores.',
      'Design balanced multi-core dispatch topologies that respect per-core scheduling thresholds.',
      'Diagnose and resolve load imbalance visually using live per-node utilization bars.',
    ],
    theory: {
      analogy: {
        title: 'An Air Traffic Control Tower & Runways',
        summary:
          'Running hundreds of OS processes on a handful of CPU cores works just like managing arriving planes across airport runways.',
        details: [
          'The Job Dispatcher (Tier 1) is the Regional Approach Controller admitting incoming flights from the sky into organized holding patterns.',
          'Each Ready Queue (Tier 2) is a dedicated holding pattern stacked with waiting planes ordered by priority and wait time.',
          'Each CPU Core (Tier 3) is a physical Runway. Only one plane can land at a time; switching constantly between too many holding patterns burns fuel and wastes clearance time instead of landing planes.',
        ],
        keyTakeaway:
          'Adding more holding queues without adding another runway does not speed up landings — it just overwhelms the single runway controller.',
      },
      coreConcept: {
        title: 'Multi-Core Ready Queues & Context Switching',
        summary:
          'Modern OS kernels (like Linux CFS/EEVDF) separate process admission, runnable queues, and hardware execution threads across three distinct stages.',
        details: [
          'Long-term admission (Job Dispatcher) controls how many processes enter memory so the system avoids runaway demand.',
          'Short-term scheduling (Ready Queues) holds runnable threads waiting for a time slice (quantum). Each active queue represents a steady stream of runnable work (120 OPS here).',
          'To execute a different thread, the CPU Core must perform a context switch: save registers/PC to the Process Control Block (PCB), flush or pollute L1/L2 caches, and load the next thread’s state. When queue pressure exceeds the core’s sweet spot (250 OPS), the core spends more time switching than computing!',
        ],
        keyTakeaway:
          'Strict tier routing is mandatory: Tier 1 (Job Dispatcher) → Tier 2 (Ready Queue) → Tier 3 (CPU Core). Every link must be complete end-to-end.',
      },
      componentsGuide: {
        title: 'Scheduler Stages & Cost Trade-offs',
        summary:
          'Multi-core silicon is expensive ($180), tempting learners to overload one core with extra queues — a classic thrashing trap.',
        items: [
          {
            typeId: 'dispatcher',
            role: 'Tier 1 Job Dispatcher (Admission Control)',
            tradeoff:
              'Costs $120 for 300 OPS capacity with 3 output ports. Feeds up to 3 Ready Queues. Must connect downstream to stay active.',
          },
          {
            typeId: 'ready_queue',
            role: 'Tier 2 Ready Queue (Runnable Thread Buffer)',
            tradeoff:
              'Cheap ($70) and adds 120 OPS capacity. Feeds 1 downstream CPU Core (maxOutputs = 1), injecting 120 OPS of scheduling load into that core.',
          },
          {
            typeId: 'cpu_core',
            role: 'Tier 3 CPU Core (Execution Unit)',
            tradeoff:
              'Most expensive ($180) with 250 OPS capacity AND a strict 250 OPS maxLoadLimit. Handles up to 2 Ready Queues (240 OPS = 96%). A 3rd queue triggers thrashing!',
          },
        ],
        keyTakeaway:
          'Winning layout: 1 Dispatcher ($120) + 3 Ready Queues ($210) + 2 CPU Cores ($360) = $690 → 1,160 OPS, with 2 queues on Core A (240/250) and 1 on Core B (120/250).',
      },
      bottleneckRule: {
        title: 'Context-Switch Thrashing (250 OPS Core Limit)',
        summary:
          'Connecting more than 250 OPS of Ready Queue demand to a single CPU Core causes immediate thrashing overload.',
        threshold: 'CPU Core wired load > 250 OPS (i.e., 3+ Ready Queues on 1 Core)',
        whyItHappens: [
          'Each Ready Queue sends 120 OPS of scheduling pressure into its connected CPU Core.',
          '2 Ready Queues = 2 × 120 = 240 OPS (≤ 250 limit): high 96% utilization, warm amber bar, zero thrashing.',
          '3 Ready Queues = 3 × 120 = 360 OPS (> 250 limit): context-switch overhead skyrockets, CPU cache hit rates plummet, and the core locks in pulsing red overload.',
        ],
        prevention:
          'Deploy at least 2 CPU Cores and never wire more than 2 Ready Queues into the same core. Watch each CPU Core’s live load bar stay ≤ 250/250.',
      },
    },
    nodeTypes: [
      {
        typeId: 'dispatcher',
        label: 'Job Dispatcher',
        icon: '🗂️',
        color: 'cyan',
        cost: 120,
        capacity: 300,
        tier: 1,
        maxOutputs: 3,
        unit: 'OPS',
        shortRole: 'Admits incoming jobs into up to 3 Ready Queues.',
      },
      {
        typeId: 'ready_queue',
        label: 'Ready Queue',
        icon: '⏳',
        color: 'purple',
        cost: 70,
        capacity: 120,
        tier: 2,
        maxOutputs: 1,
        unit: 'OPS',
        shortRole: 'Buffers runnable threads and feeds 120 OPS to a core.',
      },
      {
        typeId: 'cpu_core',
        label: 'CPU Core',
        icon: '⚙️',
        color: 'amber',
        cost: 180,
        capacity: 250,
        tier: 3,
        maxLoadLimit: 250,
        maxOutputs: 0,
        unit: 'OPS',
        shortRole: 'Executes threads; thrashes above 250 OPS load.',
      },
    ],
  },

  {
    id: 'net-cdn-dns',
    topic: 'Computer Networks',
    title: 'CDN & DNS Routing',
    difficulty: 'Advanced',
    budget: 850,
    durationSeconds: 75,
    baseTraffic: 150,
    peakTraffic: 1100,
    trafficUnit: 'RPS',
    accentColor: 'emerald',
    storyBriefing:
      'A global live-stream launch is sending 1,100 requests per second from users on every continent! Your networking team has built a 3-tier delivery stack: GeoDNS Resolvers steer clients to nearby CDN Edge PoPs (Points of Presence), and cache misses fall back to authoritative Origin Servers. Protect your Origin Servers from cache-miss stampedes — any Origin flooded with more than 300 RPS of edge demand melts down instantly!',
    objective:
      'Build a complete 3-tier delivery path (DNS Resolver → CDN Edge PoP → Origin Server) within $850, reach ≥ 1,100 RPS total capacity, and keep every Origin Server at or below 300 RPS load.',
    hint:
      'Each CDN Edge pushes 150 RPS toward its connected Origin. Wiring 3 Edges into 1 Origin creates 450 RPS (> 300 maxLoadLimit!). Deploy 2 Origin Servers ($220 each) and split your Edges evenly — you can even afford a 2nd DNS Resolver if you use 2 Edges!',
    learningOutcomes: [
      'Understand the full request lifecycle from DNS name resolution to CDN edge caching to Origin fetch.',
      'Explain how GeoDNS / Anycast spreads global users across regional Edge PoPs to minimize latency.',
      'Identify and mitigate cache-miss stampedes that overwhelm authoritative Origin Servers.',
      'Evaluate redundancy trade-offs between extra DNS Resolvers, extra Edge PoPs, and split Origin Servers.',
    ],
    theory: {
      analogy: {
        title: 'Global Library Branches & Central Printing Press',
        summary:
          'Imagine millions of readers across the world asking for the same bestselling book at the exact same moment.',
        details: [
          'The DNS Resolver (Tier 1) is the Directory Hotline that checks your postal code and directs you to the closest neighborhood library branch.',
          'Each CDN Edge PoP (Tier 2) is a local Neighborhood Library holding cached copies of popular chapters so most readers leave happy in milliseconds.',
          'The Origin Server (Tier 3) is the Central Printing Press. Whenever a reader requests a brand-new book or submits an order (a cache miss), the branch phones the press. If too many branches call one press simultaneously, its machines jam!',
        ],
        keyTakeaway:
          'Edge caching absorbs most traffic, but unshielded fan-in from too many Edge PoPs into a single Origin will still trigger a printing-press meltdown.',
      },
      coreConcept: {
        title: 'Anycast DNS, Edge PoPs & Origin Shielding',
        summary:
          'Modern internet scale relies on three cooperating layers that shorten round-trip time (RTT) while safeguarding authoritative state.',
        details: [
          'Step 1 — DNS Resolution: Before TCP/TLS even starts, resolvers return the IP of the geographically nearest healthy Edge PoP using latency-based routing or BGP Anycast.',
          'Step 2 — Edge Caching: The CDN PoP terminates TLS close to the user and serves static assets (video chunks, images, CSS) straight from RAM/SSD. Cache misses and dynamic POST/API calls are forwarded to the Origin.',
          'Step 3 — Origin Isolation: Authoritative Origin Servers hold databases and write logic, so they are expensive and fragile under bursty cache-miss storms. Splitting Edge PoPs across multiple Origins (or sharding by region/path) bounds worst-case fan-in.',
        ],
        keyTakeaway:
          'Always wire Tier 1 (DNS) → Tier 2 (CDN Edge) → Tier 3 (Origin Server). Every upstream node needs a valid path all the way down to count.',
      },
      componentsGuide: {
        title: 'Network Layer Roles & Cost Trade-offs',
        summary:
          'Origin Servers consume over a quarter of your budget each ($220), forcing smart fan-in engineering across regions.',
        items: [
          {
            typeId: 'dns_resolver',
            role: 'Tier 1 GeoDNS / Anycast Router',
            tradeoff:
              'Low cost ($100) for 350 RPS routing capacity and 3 downstream output ports. Steers user lookups to connected CDN Edge PoPs.',
          },
          {
            typeId: 'cdn_edge',
            role: 'Tier 2 CDN Edge PoP (Regional Cache)',
            tradeoff:
              'Moderate cost ($80) adding 150 RPS capacity. Forwards 150 RPS of worst-case cache-miss traffic down to its connected Origin Server (maxOutputs = 1).',
          },
          {
            typeId: 'origin_server',
            role: 'Tier 3 Origin Server (Authoritative Backend)',
            tradeoff:
              'High cost ($220) with 300 RPS capacity and a strict 300 RPS maxLoadLimit. Can handle at most 2 CDN Edges (2 × 150 = 300 RPS = 100%).',
          },
        ],
        keyTakeaway:
          'Try either 1 DNS + 3 Edges + 2 Origins ($780 → 1,400 RPS) OR redundant 2 DNS + 2 Edges + 2 Origins ($800 → 1,600 RPS, each Origin at a cool 50% load)!',
      },
      bottleneckRule: {
        title: 'Origin Cache-Miss Meltdown (300 RPS Limit)',
        summary:
          'Connecting more than 2 CDN Edge PoPs to a single Origin Server overwhelms its upstream bandwidth and database pool.',
        threshold: 'Origin Server wired load > 300 RPS (i.e., 3+ CDN Edges on 1 Origin)',
        whyItHappens: [
          'Each CDN Edge PoP forwards 150 RPS of cache-miss/dynamic demand to its parent Origin Server.',
          '2 Edges → 1 Origin = 300 RPS (exactly at the safe ceiling: 100% amber load).',
          '3 Edges → 1 Origin = 450 RPS (150% overload!). During TTL expiration or viral launches, synchronized cache misses cascade into HTTP 502/504 Bad Gateway outages.',
        ],
        prevention:
          'Always provision at least 2 Origin Servers and partition your CDN Edge PoPs so no Origin carries more than 2 Edges (≤ 300 RPS).',
      },
    },
    nodeTypes: [
      {
        typeId: 'dns_resolver',
        label: 'DNS Resolver',
        icon: '🧭',
        color: 'cyan',
        cost: 100,
        capacity: 350,
        tier: 1,
        maxOutputs: 3,
        unit: 'RPS',
        shortRole: 'Steers global clients to up to 3 CDN Edge PoPs.',
      },
      {
        typeId: 'cdn_edge',
        label: 'CDN Edge PoP',
        icon: '🌐',
        color: 'emerald',
        cost: 80,
        capacity: 150,
        tier: 2,
        maxOutputs: 1,
        unit: 'RPS',
        shortRole: 'Caches static content; forwards 150 RPS to Origin.',
      },
      {
        typeId: 'origin_server',
        label: 'Origin Server',
        icon: '🏛️',
        color: 'orange',
        cost: 220,
        capacity: 300,
        tier: 3,
        maxLoadLimit: 300,
        maxOutputs: 0,
        unit: 'RPS',
        shortRole: 'Authoritative backend; melts down above 300 RPS.',
      },
    ],
  },
];

export const getLevelById = (id, extraLevels = []) =>
  [...presetLevels, ...extraLevels].find((level) => level.id === id) ?? presetLevels[0];

export const getUniqueTopics = (levels = presetLevels) => [
  ...new Set(levels.map((level) => level.topic)),
];
