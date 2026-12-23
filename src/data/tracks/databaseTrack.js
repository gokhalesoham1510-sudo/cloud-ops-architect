export const databaseTrack = {
  id: 'track-database-systems',
  topic: 'Database Systems',
  title: 'Database Systems',
  description:
    'Journey from basic SQL query pipelines through B-Tree indexing trade-offs, Redis cache-aside bottlenecks, read/write replica splitting, and a sharded capstone database cluster.',
  icon: '🗄️',
  accentColor: 'indigo',
  difficultyRange: 'Beginner → Advanced',
  estimatedMinutes: 35,
  stages: [
    {
      id: 'db-s1-query-pipeline',
      stage: 1,
      stageTheme: 'Core Pipeline & Basic Flow',
      topic: 'Database Systems',
      title: 'SQL Connection Pooling',
      difficulty: 'Beginner',
      budget: 450,
      durationSeconds: 50,
      baseTraffic: 50,
      peakTraffic: 500,
      trafficUnit: 'QPS',
      accentColor: 'indigo',
      storyBriefing:
        'Our app opens a fresh database connection for every query, and spikes up to 500 QPS are saturating handshake overhead. Place a Connection Pooler in front of SQL Nodes to reuse open sockets efficiently!',
      objective:
        'Deploy 1 Connection Pooler ($100) and connect at least 2 SQL Nodes ($60 each) within $450 to reach ≥ 500 QPS for 50 seconds.',
      hint:
        '1 Pooler (350 QPS) + 2 SQL Nodes (100 QPS each) = 550 QPS for $220 — comfortably above the 500 QPS peak!',
      learningOutcomes: [
        'Explain why reusing database connections cuts latency and memory overhead.',
        'Build a valid Tier 1 → Tier 2 data tier pipeline.',
        'Measure aggregate throughput across linked SQL worker nodes.',
      ],
      theory: {
        analogy: {
          title: 'Pre-Assigned Restaurant Phone Lines',
          summary: 'Keeping a few open hotlines beats dialing from scratch for every single pizza order.',
          details: [
            'Opening a raw TCP + TLS + SQL session takes tens of milliseconds before one query even runs.',
            'The Connection Pooler (Tier 1) keeps warm phone lines ready and hands them to SQL Nodes (Tier 2).',
          ],
          keyTakeaway: 'Poolers prevent connection-setup storms before queries even touch tables.',
        },
        coreConcept: {
          title: 'Two-Tier Pooled Query Execution',
          summary: 'Application servers talk to a lightweight pooler (like PgBouncer), which multiplexes requests onto persistent SQL backends.',
          details: [
            'Every connected SQL Node serves queries using warm worker processes without repeating auth handshakes.',
            'Active capacity sums every pooler and SQL Node wired along a complete Tier 1 → Tier 2 chain.',
          ],
          keyTakeaway: 'Keep all SQL Nodes wired under an active pooler to unlock their full QPS.',
        },
        componentsGuide: {
          title: 'Database Starter Nodes',
          summary: 'Low-cost building blocks for your first pooled architecture.',
          items: [
            { typeId: 'conn_pool', role: 'Tier 1 Connection Pooler', tradeoff: '$100 for 350 QPS and 3 output ports; eliminates handshake overhead.' },
            { typeId: 'sql_worker', role: 'Tier 2 SQL Node', tradeoff: '$60 for 100 QPS of query execution; must link beneath a Pooler.' },
          ],
          keyTakeaway: '1 Pooler + 2 SQL Nodes costs only $220 and clears 500 QPS cleanly.',
        },
        bottleneckRule: {
          title: 'Connection Queue Exhaustion',
          summary: 'If incoming QPS outpaces pooled execution for >5 seconds, queries time out.',
          threshold: 'Traffic > Active Capacity for > 5 seconds',
          whyItHappens: ['Unpooled or under-provisioned SQL workers leave queries waiting until client timeouts expire.'],
          prevention: 'Wire at least 2 SQL Nodes beneath your Connection Pooler.',
        },
      },
      quiz: [
        {
          question: 'What is the primary job of a Connection Pooler like PgBouncer?',
          options: [
            'Encrypting backup tapes on disk',
            'Reusing warm database connections to avoid expensive per-query setup',
            'Deleting old SQL tables every minute',
            'Replacing indexes with random scans',
          ],
          correctIndex: 1,
          explanation: 'Poolers multiplex client requests onto persistent, already-authenticated DB connections.',
        },
        {
          question: 'What active capacity do 1 Pooler (350 QPS) and 2 linked SQL Nodes (100 QPS each) provide?',
          options: ['350 QPS', '450 QPS', '550 QPS', '700 QPS'],
          correctIndex: 2,
          explanation: '350 + 100 + 100 = 550 QPS along complete Tier 1 → Tier 2 paths.',
        },
        {
          question: 'What happens if you buy a SQL Node and forget to wire it to a Pooler?',
          options: [
            'It doubles the Pooler’s capacity',
            'It contributes 0 QPS and shows UNLINKED',
            'It converts into a Redis cache',
            'Nothing — unlinked nodes run automatically',
          ],
          correctIndex: 1,
          explanation: 'Only nodes on a complete top-to-bottom wired path contribute active throughput.',
        },
      ],
      nodeTypes: [
        { typeId: 'conn_pool', label: 'Conn Pooler', icon: '🔌', color: 'cyan', cost: 100, capacity: 350, tier: 1, maxOutputs: 3, unit: 'QPS', shortRole: 'Multiplexes warm connections to up to 3 SQL Nodes.' },
        { typeId: 'sql_worker', label: 'SQL Node', icon: '🗄️', color: 'indigo', cost: 60, capacity: 100, tier: 2, maxOutputs: 0, unit: 'QPS', shortRole: 'Executes pooled SQL queries.' },
      ],
    },
    {
      id: 'db-s2-index-tradeoffs',
      stage: 2,
      stageTheme: 'Throughput & Cost/Capacity Trade-offs',
      topic: 'Database Systems',
      title: 'B-Tree Indexing & Read Cost',
      difficulty: 'Intermediate',
      budget: 360,
      durationSeconds: 55,
      baseTraffic: 100,
      peakTraffic: 850,
      trafficUnit: 'QPS',
      accentColor: 'indigo',
      storyBriefing:
        'Full-table scans are killing performance! Upgrading query planners with indexed paths gives huge throughput per dollar — but your budget is locked at $360 while demand rockets to 850 QPS.',
      objective:
        'Reach ≥ 850 QPS within $360 by balancing Index Routers and Table Shards cleanly.',
      hint:
        'Index Routers provide 3.5 QPS/$ ($110 → 380 QPS). Two routers plus one shard ($300) yields 880 QPS with $60 spare!',
      learningOutcomes: [
        'Explain how B-Tree indexes convert O(n) scans into O(log n) lookups.',
        'Compare throughput-per-dollar between query planning and raw shard capacity.',
        'Avoid over-spending on unindexed worker capacity under tight budgets.',
      ],
      theory: {
        analogy: {
          title: 'Book Index vs. Reading Every Page',
          summary: 'Finding "B-Tree" via the back-of-book index takes seconds instead of reading 800 pages.',
          details: [
            'The Index Router (Tier 1) jumps straight to the right chapter using sorted keys.',
            'Each Table Shard (Tier 2) stores actual rows and answers the targeted lookup.',
          ],
          keyTakeaway: 'Smarter indexing often delivers more QPS per dollar than brute-force storage.',
        },
        coreConcept: {
          title: 'Logarithmic Lookup Efficiency',
          summary: 'B-Tree indexes keep search trees balanced so lookups take only a few page reads even on millions of rows.',
          details: [
            'Index Router: 380 QPS ÷ $110 ≈ 3.45 QPS/$. Table Shard: 120 QPS ÷ $80 = 1.50 QPS/$.',
            'Prioritizing Tier 1 indexing capacity maximizes throughput under a tight $360 budget.',
          ],
          keyTakeaway: 'Maximize QPS/$ across connected tiers instead of spamming the cheapest box.',
        },
        componentsGuide: {
          title: 'Indexed Lookup Components',
          summary: 'Choose indexing power carefully within $360.',
          items: [
            { typeId: 'idx_router', role: 'Tier 1 Index Router', tradeoff: '$110 for 380 QPS (3.45 QPS/$) and 3 ports.' },
            { typeId: 'tbl_shard', role: 'Tier 2 Table Shard', tradeoff: '$80 for 120 QPS (1.50 QPS/$); holds indexed row pages.' },
          ],
          keyTakeaway: '2 Index Routers + 1 Table Shard = $300 → 880 QPS (> 850 peak)!',
        },
        bottleneckRule: {
          title: 'Full-Scan Surge Overload',
          summary: 'Spending too heavily on Table Shards leaves you under-powered at peak QPS.',
          threshold: 'Traffic (up to 850 QPS) > Active Capacity for > 5 seconds',
          whyItHappens: ['1 Router + 3 Shards costs $350 and produces only 740 QPS — 110 QPS short of peak.'],
          prevention: 'Invest in a 2nd Index Router to leap past 850 QPS cleanly.',
        },
      },
      quiz: [
        {
          question: 'What time complexity does a balanced B-Tree index achieve for key lookups?',
          options: ['O(1) always on disk', 'O(log n)', 'O(n²)', 'O(2^n)'],
          correctIndex: 1,
          explanation: 'Balanced B-Trees narrow the search space at each tree level, yielding O(log n) lookups.',
        },
        {
          question: 'Which build beats 850 QPS within the $360 budget?',
          options: [
            '1 Index Router + 3 Table Shards ($350 → 740 QPS)',
            '2 Index Routers + 1 Table Shard ($300 → 880 QPS)',
            '4 Table Shards alone ($320 → 0 QPS)',
            '1 Index Router alone ($110 → 0 QPS)',
          ],
          correctIndex: 1,
          explanation: '2×380 + 120 = 880 QPS for just $300, cleanly surpassing 850 QPS.',
        },
        {
          question: 'What is a trade-off of adding too many B-Tree indexes on a real table?',
          options: [
            'Writes become slower because every index must also be updated',
            'SELECT queries stop working entirely',
            'Databases lose ACID durability',
            'Disk usage drops to zero',
          ],
          correctIndex: 0,
          explanation: 'Each extra index speeds up matching reads but adds maintenance work on INSERT/UPDATE/DELETE.',
        },
      ],
      nodeTypes: [
        { typeId: 'idx_router', label: 'Index Router', icon: '🔎', color: 'cyan', cost: 110, capacity: 380, tier: 1, maxOutputs: 3, unit: 'QPS', shortRole: 'Directs lookups via B-Tree keys (3 ports).' },
        { typeId: 'tbl_shard', label: 'Table Shard', icon: '📑', color: 'indigo', cost: 80, capacity: 120, tier: 2, maxOutputs: 0, unit: 'QPS', shortRole: 'Stores indexed table rows and pages.' },
      ],
    },
    {
      id: 'db-s3-query-caching',
      stage: 3,
      stageTheme: 'Single-Point Bottleneck Management',
      topic: 'Database Systems',
      title: 'Query Caching & Index Optimization',
      difficulty: 'Intermediate',
      budget: 750,
      durationSeconds: 60,
      baseTraffic: 100,
      peakTraffic: 850,
      trafficUnit: 'QPS',
      accentColor: 'indigo',
      storyBriefing:
        'Repeated reads during a flash sale are hammering disk I/O! Deploy a 3-tier cache-aside stack — Query Router, Redis Cache, and Indexed SQL DB — and prevent cache misses from saturating any SQL DB above 250 QPS.',
      objective:
        'Build a 3-tier chain (Query Router → Redis Cache → Indexed SQL DB) within $750, reach ≥ 850 QPS, and keep every Indexed SQL DB ≤ 250 QPS load.',
      hint:
        'Each Redis Cache feeds 125 QPS of miss/write load downstream. Wiring 3 caches into 1 SQL DB creates 375 QPS (> 250 limit!). Use 2 Indexed SQL DBs and split caches evenly.',
      learningOutcomes: [
        'Contrast in-memory cache hits (Redis) against persistent disk I/O reads (SQL DB).',
        'Calculate fan-in pressure from cache layers onto relational database instances.',
        'Prevent disk I/O saturation using balanced 3-tier caching topologies.',
      ],
      theory: {
        analogy: {
          title: 'Librarian’s Desk vs. Deep Archive Vault',
          summary: 'Hot cheat-sheets on the desk save trips into a narrow archive vault.',
          details: [
            'Query Router (Tier 1) directs students to the nearest Redis station.',
            'Redis Cache (Tier 2) answers repeated questions straight from fast RAM.',
            'Indexed SQL DB (Tier 3) handles cache misses and writes — jamming above 250 QPS.',
          ],
          keyTakeaway: 'Caching reduces average work, but miss fan-in still needs multiple DBs.',
        },
        coreConcept: {
          title: 'Cache-Aside Pattern & Disk I/O Limits',
          summary: 'Reads check Redis first; misses and writes fall through to durable indexed SQL storage.',
          details: [
            '2 Redis Caches → 1 SQL DB = 250 QPS (exact safe limit).',
            '3 Redis Caches → 1 SQL DB = 375 QPS (150% overload — disk I/O thrashing!).',
          ],
          keyTakeaway: 'Keep every SQL instance ≤ 250 QPS wired load while wiring all 3 tiers end-to-end.',
        },
        componentsGuide: {
          title: 'Cache-Aside Stack',
          summary: 'Memory caches are cheap ($80); durable indexed SQL DBs ($200) enforce hard I/O caps.',
          items: [
            { typeId: 'query_router', role: 'Tier 1 Query Router', tradeoff: '$90 for 300 QPS and 3 ports.' },
            { typeId: 'redis_cache', role: 'Tier 2 Redis Cache', tradeoff: '$80 for 125 QPS; forwards 125 QPS down to 1 SQL DB.' },
            { typeId: 'sql_db', role: 'Tier 3 Indexed SQL DB', tradeoff: '$200 for 250 QPS and strict 250 QPS maxLoadLimit.' },
          ],
          keyTakeaway: '1 Router + 2 Caches + 2 SQL DBs = $650 → 1,050 QPS with each DB at 50%!',
        },
        bottleneckRule: {
          title: 'Disk I/O Saturation (250 QPS Limit)',
          summary: 'Exceeding 250 QPS on one Indexed SQL DB exhausts disk IOPS and lock pools.',
          threshold: 'Indexed SQL DB wired load > 250 QPS (3+ caches on 1 DB)',
          whyItHappens: ['Buffer pool eviction spikes and fsync queues stall concurrent queries.'],
          prevention: 'Deploy 2 SQL DBs and attach no more than 2 Redis Caches to each.',
        },
      },
      quiz: [
        {
          question: 'Why is a Redis Cache hit orders of magnitude faster than a SQL DB disk read?',
          options: [
            'Redis stores hot data in RAM instead of fetching pages from disk',
            'Redis ignores network packets completely',
            'Redis only works on weekends',
            'SQL DBs intentionally sleep for 5 seconds',
          ],
          correctIndex: 0,
          explanation: 'In-memory RAM lookups happen in sub-milliseconds versus slower disk I/O and query planning.',
        },
        {
          question: 'What happens if 3 Redis Caches (125 QPS each) all feed 1 Indexed SQL DB (limit 250 QPS)?',
          options: [
            'The DB runs smoothly at 125 QPS',
            'Wired load hits 375 QPS, triggering disk I/O bottleneck overload',
            'Redis automatically doubles the SQL DB limit',
            'The Query Router deletes itself',
          ],
          correctIndex: 1,
          explanation: '3 × 125 = 375 QPS exceeds the 250 QPS maxLoadLimit and starts the SLA crash countdown.',
        },
        {
          question: 'What is the cleanest fix for an overloaded Indexed SQL DB?',
          options: [
            'Add a second Indexed SQL DB and split Redis Caches across them',
            'Disconnect all Query Routers',
            'Remove indexes from the table',
            'Double the duration timer',
          ],
          correctIndex: 0,
          explanation: 'Partitioning cache fan-in across 2 SQL DBs halves each DB’s disk I/O load.',
        },
      ],
      nodeTypes: [
        { typeId: 'query_router', label: 'Query Router', icon: '🔀', color: 'cyan', cost: 90, capacity: 300, tier: 1, maxOutputs: 3, unit: 'QPS', shortRole: 'Directs queries to up to 3 Redis Caches.' },
        { typeId: 'redis_cache', label: 'Redis Cache', icon: '⚡', color: 'rose', cost: 80, capacity: 125, tier: 2, maxOutputs: 1, unit: 'QPS', shortRole: 'RAM cache layer; forwards 125 QPS to SQL.' },
        { typeId: 'sql_db', label: 'Indexed SQL DB', icon: '🗄️', color: 'indigo', cost: 200, capacity: 250, tier: 3, maxLoadLimit: 250, maxOutputs: 0, unit: 'QPS', shortRole: 'Persistent indexed store; limit 250 QPS.' },
      ],
    },
    {
      id: 'db-s4-read-replicas',
      stage: 4,
      stageTheme: 'Multi-Tier Load Distribution & Resilience',
      topic: 'Database Systems',
      title: 'Read/Write Splitting & Replicas',
      difficulty: 'Advanced',
      budget: 900,
      durationSeconds: 65,
      baseTraffic: 150,
      peakTraffic: 1150,
      trafficUnit: 'QPS',
      accentColor: 'indigo',
      storyBriefing:
        'Analytics dashboards and mobile checkouts now hit 1,150 QPS. Introduce a Read/Write Splitter, Caching Proxy nodes, and Read Replicas while keeping every replica safely at or below 280 QPS.',
      objective:
        'Build a balanced 3-tier replica topology within $900, deliver ≥ 1,150 QPS, and keep every Replica DB ≤ 280 QPS wired load.',
      hint:
        'Each Cache Proxy feeds 140 QPS downstream. Split proxies across 2 Replica DBs ($210 each, limit 280 QPS) so no replica crosses 280 QPS.',
      learningOutcomes: [
        'Explain how read/write splitting isolates heavy SELECT traffic from primary writes.',
        'Balance replication lag and fan-in limits across multiple read replicas.',
        'Design high-throughput multi-tier database systems under budget.',
      ],
      theory: {
        analogy: {
          title: 'One Master Blueprint & Multiple Photocopy Desks',
          summary: 'Only one architect edits the master plan while teams read fresh copies at separate tables.',
          details: [
            'RW Splitter (Tier 1) sends queries through regional caching layers.',
            'Cache Proxy (Tier 2) absorbs repeats and passes misses to a replica.',
            'Replica DB (Tier 3) handles concurrent reads up to 280 QPS before replication lag explodes.',
          ],
          keyTakeaway: 'Horizontal read replicas let read-heavy apps scale past single-primary limits.',
        },
        coreConcept: {
          title: 'Primary-Replica Topology',
          summary: 'Asynchronous replication streams WAL logs to read replicas, distributing SELECT load cleanly.',
          details: [
            'Each Cache Proxy contributes 140 QPS downstream load to its Replica DB.',
            '2 Proxies → 1 Replica = 280 QPS (100% ceiling); a 3rd hits 420 QPS and triggers lag overload.',
          ],
          keyTakeaway: 'Pair multiple splitters or proxies with evenly distributed Replica DBs.',
        },
        componentsGuide: {
          title: 'Replication Tiers',
          summary: 'Balance Tier 1 routers against strictly capped Tier 3 replicas.',
          items: [
            { typeId: 'rw_split', role: 'Tier 1 RW Splitter', tradeoff: '$110 for 340 QPS and 3 ports.' },
            { typeId: 'cache_proxy', role: 'Tier 2 Cache Proxy', tradeoff: '$85 for 140 QPS; feeds 140 QPS to a Replica DB.' },
            { typeId: 'replica_db', role: 'Tier 3 Replica DB', tradeoff: '$210 for 280 QPS and strict 280 QPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 RW Splitters + 2 Proxies + 2 Replicas = $810 → 1,520 QPS with each replica at 50%!',
        },
        bottleneckRule: {
          title: 'Replication Lag Saturation (280 QPS)',
          summary: 'Overloading a Replica DB stalls WAL replay and returns stale reads.',
          threshold: 'Replica DB wired load > 280 QPS',
          whyItHappens: ['Read queries compete with incoming replication log replay for CPU and disk bandwidth.'],
          prevention: 'Deploy at least 2 Replica DBs and cap each at 2 Cache Proxies max.',
        },
      },
      quiz: [
        {
          question: 'Why do read-heavy systems benefit from Read Replicas?',
          options: [
            'SELECT traffic can scale horizontally across multiple replica instances',
            'Replicas prevent all writes forever',
            'Replicas remove the need for network cables',
            'Replicas bypass SQL syntax checking',
          ],
          correctIndex: 0,
          explanation: 'Replicating WAL changes to multiple read nodes spreads SELECT load across hardware.',
        },
        {
          question: 'What common caveat comes with asynchronous read replication?',
          options: [
            'Temporary replication lag where a replica briefly holds slightly stale data',
            'Tables are permanently deleted after 60 seconds',
            'Indexes turn into images',
            'Budget shrinks automatically',
          ],
          correctIndex: 0,
          explanation: 'Async replicas apply changes slightly behind the primary, causing eventual consistency lag.',
        },
        {
          question: 'With Cache Proxies at 140 QPS and Replica DB limit at 280 QPS, what happens if 3 proxies feed 1 replica?',
          options: ['Safe at 280 QPS', 'Overload at 420 QPS', 'Safe at 140 QPS', 'Zero load'],
          correctIndex: 1,
          explanation: '3 × 140 = 420 QPS exceeds the 280 QPS limit and triggers overload.',
        },
      ],
      nodeTypes: [
        { typeId: 'rw_split', label: 'RW Splitter', icon: '⚖️', color: 'cyan', cost: 110, capacity: 340, tier: 1, maxOutputs: 3, unit: 'QPS', shortRole: 'Splits reads across up to 3 Cache Proxies.' },
        { typeId: 'cache_proxy', label: 'Cache Proxy', icon: '⚡', color: 'purple', cost: 85, capacity: 140, tier: 2, maxOutputs: 1, unit: 'QPS', shortRole: 'Buffers hot queries; forwards 140 QPS to replica.' },
        { typeId: 'replica_db', label: 'Replica DB', icon: '📚', color: 'indigo', cost: 210, capacity: 280, tier: 3, maxLoadLimit: 280, maxOutputs: 0, unit: 'QPS', shortRole: 'Serves read queries; max 280 QPS load.' },
      ],
    },
    {
      id: 'db-s5-sharded-capstone',
      stage: 5,
      stageTheme: 'Full-System Capstone Surge',
      topic: 'Database Systems',
      title: 'Distributed Sharding Capstone',
      difficulty: 'Advanced',
      budget: 1050,
      durationSeconds: 75,
      baseTraffic: 200,
      peakTraffic: 1550,
      trafficUnit: 'QPS',
      accentColor: 'indigo',
      storyBriefing:
        'Peak global checkout hits 1,550 QPS of mixed reads and writes! Combine Shard Coordinators, Distributed Cache Nodes, and Partitioned Storage Shards within $1,050 while keeping every Shard ≤ 300 QPS.',
      objective:
        'Deliver ≥ 1,550 QPS across a 3-tier sharded cluster within $1,050 and keep every Storage Shard ≤ 300 QPS wired load for 75 seconds.',
      hint:
        'Each Cache Node sends 150 QPS to its Shard. 2 Shard Coordinators ($115 ea) + 3 Cache Nodes ($85 ea) + 2 Storage Shards ($240 ea) = $965 → 1,790 QPS!',
      learningOutcomes: [
        'Architect a horizontally sharded 3-tier database capable of 1,550+ QPS.',
        'Balance shard key distribution to prevent hot-partition bottlenecks.',
        'Manage live capacity headroom during sustained database surges.',
      ],
      theory: {
        analogy: {
          title: 'Multi-Warehouse Fulfillment Network',
          summary: 'Split inventory by zip code across regional warehouses so no single dock jams.',
          details: [
            'Shard Coordinator (Tier 1) hashes each key (e.g., user_id) to choose the right partition.',
            'Cache Node (Tier 2) keeps hot customer carts in memory.',
            'Storage Shard (Tier 3) persists durable writes safely up to 300 QPS per partition.',
          ],
          keyTakeaway: 'Sharding scales BOTH reads AND writes beyond what one primary server can hold.',
        },
        coreConcept: {
          title: 'Consistent Hashing & Hot-Shard Prevention',
          summary: 'Sharding partitions rows horizontally across independent machines to multiply write IOPS.',
          details: [
            'Uniform distribution avoids "hot shards" where one partition melts while neighbors sit idle.',
            'Each Storage Shard accepts at most 2 Cache Nodes (2 × 150 = 300 QPS ceiling).',
          ],
          keyTakeaway: 'Keep every shard balanced and total wired capacity safely above 1,550 QPS.',
        },
        componentsGuide: {
          title: 'Sharded Cluster Stack',
          summary: 'Coordinate partition routing, hot caching, and durable shards together.',
          items: [
            { typeId: 'shard_coord', role: 'Tier 1 Shard Coordinator', tradeoff: '$115 for 380 QPS and 3 ports; routes by shard key.' },
            { typeId: 'dist_cache', role: 'Tier 2 Cache Node', tradeoff: '$85 for 150 QPS; sends 150 QPS down to 1 Storage Shard.' },
            { typeId: 'storage_shard', role: 'Tier 3 Storage Shard', tradeoff: '$240 for 300 QPS and strict 300 QPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 Coordinators + 3 Caches + 2 Shards = $965 → 1,810 QPS with $85 live safety reserve.',
        },
        bottleneckRule: {
          title: 'Hot-Shard Meltdown (300 QPS Limit)',
          summary: 'Funneling too many Cache Nodes onto one Storage Shard creates a hot partition outage.',
          threshold: 'Storage Shard wired load > 300 QPS',
          whyItHappens: ['Concentrated keys overwhelm a single shard’s write-ahead log and SSD queue.'],
          prevention: 'Deploy at least 2 Storage Shards and attach no more than 2 Cache Nodes per shard.',
        },
      },
      quiz: [
        {
          question: 'What problem does horizontal database sharding solve that read replicas alone cannot?',
          options: [
            'Scaling persistent WRITE throughput across multiple independent servers',
            'Removing the need for shard keys',
            'Replacing all disks with monitors',
            'Reducing network hops to negative numbers',
          ],
          correctIndex: 0,
          explanation: 'Read replicas only scale reads; sharding partitions data so writes also scale horizontally.',
        },
        {
          question: 'What is a "hot shard" (hot partition)?',
          options: [
            'A shard receiving far more load than sibling shards due to uneven key distribution',
            'A shard running in an air-conditioned room',
            'A shard with zero connected caches',
            'A shard storing read-only CSS files',
          ],
          correctIndex: 0,
          explanation: 'Skewed traffic concentrates load onto one shard, triggering a localized bottleneck.',
        },
        {
          question: 'What is the active capacity of 2 Coordinators (380 ea) + 3 Caches (150 ea) + 2 Shards (300 ea)?',
          options: ['1,450 QPS', '1,550 QPS', '1,810 QPS', '2,100 QPS'],
          correctIndex: 2,
          explanation: '2×380 + 3×150 + 2×300 = 760 + 450 + 600 = 1,810 QPS.',
        },
      ],
      nodeTypes: [
        { typeId: 'shard_coord', label: 'Shard Router', icon: '🧭', color: 'cyan', cost: 115, capacity: 380, tier: 1, maxOutputs: 3, unit: 'QPS', shortRole: 'Hashes shard keys across up to 3 Cache Nodes.' },
        { typeId: 'dist_cache', label: 'Cache Node', icon: '⚡', color: 'rose', cost: 85, capacity: 150, tier: 2, maxOutputs: 1, unit: 'QPS', shortRole: 'Hot-key memory tier; forwards 150 QPS to shard.' },
        { typeId: 'storage_shard', label: 'Storage Shard', icon: '🧊', color: 'indigo', cost: 240, capacity: 300, tier: 3, maxLoadLimit: 300, maxOutputs: 0, unit: 'QPS', shortRole: 'Durable partition; hot-shard limit at 300 QPS.' },
      ],
    },
  ],
};
