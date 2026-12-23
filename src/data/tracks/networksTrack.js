export const networksTrack = {
  id: 'track-computer-networks',
  topic: 'Computer Networks',
  title: 'Computer Networks',
  description:
    'Follow packets across the modern internet: from basic packet forwarding and bandwidth trade-offs to CDN/DNS origin shielding, Anycast PoP distribution, and a global edge capstone surge.',
  icon: '🌐',
  accentColor: 'emerald',
  difficultyRange: 'Beginner → Advanced',
  estimatedMinutes: 35,
  stages: [
    {
      id: 'net-s1-packet-routing',
      stage: 1,
      stageTheme: 'Core Pipeline & Basic Flow',
      topic: 'Computer Networks',
      title: 'Edge Routing & Packet Switching',
      difficulty: 'Beginner',
      budget: 450,
      durationSeconds: 50,
      baseTraffic: 60,
      peakTraffic: 540,
      trafficUnit: 'RPS',
      accentColor: 'emerald',
      storyBriefing:
        'A regional campus network is experiencing 540 RPS of live video and web traffic. Deploy an Edge Router and connect Switch Nodes beneath it so every packet reaches its destination!',
      objective:
        'Deploy 1 Edge Router ($100) and connect at least 2 Switch Nodes ($55 each) within $450 to sustain ≥ 540 RPS for 50 seconds.',
      hint:
        '1 Edge Router (360 RPS) + 2 Switch Nodes (100 RPS each) gives 560 RPS for $210 — cleanly beating 540 RPS!',
      learningOutcomes: [
        'Describe how routers forward packets between network hops.',
        'Wire a clean two-tier Edge Router → Switch Node path.',
        'Spot unlinked network hardware contributing zero throughput.',
      ],
      theory: {
        analogy: {
          title: 'Postal Sorting Hub & Delivery Vans',
          summary: 'Letters pass through a central sorting hub before local vans deliver them down each street.',
          details: [
            'Edge Router (Tier 1) reads the destination address and picks the best outgoing link.',
            'Switch Nodes (Tier 2) forward packets rapidly along local network segments.',
          ],
          keyTakeaway: 'Every packet needs a continuous hop-by-hop path from ingress to destination.',
        },
        coreConcept: {
          title: 'Packet-Switched Forwarding',
          summary: 'The internet slices data into small packets routed independently across hops.',
          details: [
            'Routers inspect IP headers using routing tables (longest-prefix match).',
            'Active throughput sums every router and switch connected end-to-end.',
          ],
          keyTakeaway: 'Unlinked switches carry zero traffic — always verify every link is connected.',
        },
        componentsGuide: {
          title: 'Core Network Gear',
          summary: 'Combine one capable router with local forwarding switches.',
          items: [
            { typeId: 'edge_rtr', role: 'Tier 1 Edge Router', tradeoff: '$100 for 360 RPS and 3 downstream output ports.' },
            { typeId: 'switch_node', role: 'Tier 2 Switch Node', tradeoff: '$55 for 100 RPS of local packet forwarding.' },
          ],
          keyTakeaway: '1 Edge Router + 2 Switch Nodes = $210 → 560 RPS.',
        },
        bottleneckRule: {
          title: 'Packet Drop Congestion',
          summary: 'When traffic exceeds link capacity for >5 seconds, routers drop packets and SLA fails.',
          threshold: 'Traffic > Active Capacity for > 5 seconds',
          whyItHappens: ['Full link buffers cause tail-drop packet loss and TCP timeouts.'],
          prevention: 'Connect at least 2 Switch Nodes to achieve ≥ 540 RPS capacity.',
        },
      },
      quiz: [
        {
          question: 'Which header field does an IP router inspect to decide the next hop?',
          options: ['Destination IP address', 'HTML font size', 'Monitor brightness', 'SQL table name'],
          correctIndex: 0,
          explanation: 'Routers match the packet’s destination IP against their forwarding table.',
        },
        {
          question: 'What is the active capacity of 1 Edge Router (360 RPS) wired to 2 Switch Nodes (100 RPS each)?',
          options: ['200 RPS', '360 RPS', '560 RPS', '720 RPS'],
          correctIndex: 2,
          explanation: '360 + 100 + 100 = 560 RPS along connected Tier 1 → Tier 2 links.',
        },
        {
          question: 'What happens to packets when a router’s outgoing buffer completely fills up?',
          options: [
            'Excess packets are dropped, forcing senders to slow down or retransmit',
            'Packets compress to negative size',
            'Routers add free hardware automatically',
            'Bandwidth doubles instantly',
          ],
          correctIndex: 0,
          explanation: 'Buffer overflow triggers packet loss (tail-drop), signaling network congestion.',
        },
      ],
      nodeTypes: [
        { typeId: 'edge_rtr', label: 'Edge Router', icon: '📡', color: 'cyan', cost: 100, capacity: 360, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Routes packets to up to 3 Switch Nodes.' },
        { typeId: 'switch_node', label: 'Switch Node', icon: '🔀', color: 'emerald', cost: 55, capacity: 100, tier: 2, maxOutputs: 0, unit: 'RPS', shortRole: 'Forwards packets across local links.' },
      ],
    },
    {
      id: 'net-s2-bgp-peering-tradeoffs',
      stage: 2,
      stageTheme: 'Throughput & Cost/Capacity Trade-offs',
      topic: 'Computer Networks',
      title: 'Bandwidth Peering & Link Cost',
      difficulty: 'Intermediate',
      budget: 340,
      durationSeconds: 55,
      baseTraffic: 120,
      peakTraffic: 900,
      trafficUnit: 'RPS',
      accentColor: 'emerald',
      storyBriefing:
        'ISP peering bills just spiked! You have exactly $340 to sustain 900 RPS of transit demand. Choose wisely between high-efficiency Peering Gateways and Transit Links.',
      objective:
        'Reach ≥ 900 RPS within $340 by balancing Peering Gateways and Transit Links.',
      hint:
        'Peering Gateways deliver 3.6 RPS/$ ($110 → 400 RPS). Deploying 2 Gateways + 1 Transit Link ($290) yields 920 RPS with $50 spare!',
      learningOutcomes: [
        'Compare settlement-free peering efficiency against paid transit links.',
        'Optimize bandwidth per dollar under constrained ISP budgets.',
        'Avoid single-gateway failure points on high-traffic backbones.',
      ],
      theory: {
        analogy: {
          title: 'Direct Neighbor Bridge vs. Paid Toll Highway',
          summary: 'A direct shortcut to your partner’s neighborhood moves traffic cheaper than renting a national highway.',
          details: [
            'Peering Gateway (Tier 1) swaps traffic directly at huge RPS/$.',
            'Transit Link (Tier 2) carries overflow packets to the wider internet.',
          ],
          keyTakeaway: 'Direct peering cuts transit cost while boosting backbone resilience.',
        },
        coreConcept: {
          title: 'Peering Economics & BGP Multi-Homing',
          summary: 'Connecting to multiple upstream gateways improves both throughput per dollar and route redundancy.',
          details: [
            'Peering Gateway: 400 RPS ÷ $110 ≈ 3.64 RPS/$. Transit Link: 120 RPS ÷ $70 ≈ 1.71 RPS/$.',
            'Two Peering Gateways avoid single-link outages while crushing the 900 RPS peak.',
          ],
          keyTakeaway: 'Invest in high-efficiency peering links before piling on transit capacity.',
        },
        componentsGuide: {
          title: 'Backbone Peering Nodes',
          summary: 'Every dollar counts inside a $340 transit budget.',
          items: [
            { typeId: 'peer_gw', role: 'Tier 1 Peering Gateway', tradeoff: '$110 for 400 RPS (3.6 RPS/$) and 3 ports.' },
            { typeId: 'transit_lnk', role: 'Tier 2 Transit Link', tradeoff: '$70 for 120 RPS (1.7 RPS/$); carries downstream hops.' },
          ],
          keyTakeaway: '2 Peering Gateways + 1 Transit Link = $290 → 920 RPS!',
        },
        bottleneckRule: {
          title: 'Transit Congestion Drop',
          summary: 'Relying on 1 Peering Gateway + 3 Transit Links stops short at 760 RPS.',
          threshold: 'Traffic (up to 900 RPS) > Active Capacity for > 5 seconds',
          whyItHappens: ['All 3 output ports saturate while peak demand keeps climbing past 760 RPS.'],
          prevention: 'Deploy a 2nd Peering Gateway to clear 900 RPS cleanly.',
        },
      },
      quiz: [
        {
          question: 'Why do large networks prefer direct peering over paid transit whenever possible?',
          options: [
            'Lower cost per unit of bandwidth and shorter hop latency',
            'Peering hides websites from all users',
            'Transit links cannot carry TCP',
            'Peering removes IP addresses',
          ],
          correctIndex: 0,
          explanation: 'Direct peering exchanges traffic straight between partners, lowering cost and RTT.',
        },
        {
          question: 'Which build satisfies 900 RPS within $340?',
          options: [
            '1 Peering Gateway + 3 Transit Links (760 RPS)',
            '2 Peering Gateways + 1 Transit Link ($290 → 920 RPS)',
            '4 Transit Links alone (0 RPS)',
            '1 Peering Gateway alone (0 RPS)',
          ],
          correctIndex: 1,
          explanation: '2×400 + 120 = 920 RPS for $290 beats the 900 RPS target with room to spare.',
        },
        {
          question: 'Which routing protocol exchanges reachability paths between Autonomous Systems (ASes)?',
          options: ['BGP (Border Gateway Protocol)', 'CSS Grid', 'SMTP', 'SQLite'],
          correctIndex: 0,
          explanation: 'BGP manages inter-domain routing and peering policies across the internet.',
        },
      ],
      nodeTypes: [
        { typeId: 'peer_gw', label: 'Peering Gateway', icon: '🤝', color: 'cyan', cost: 110, capacity: 400, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Direct high-efficiency peering (3 ports).' },
        { typeId: 'transit_lnk', label: 'Transit Link', icon: '🔗', color: 'emerald', cost: 70, capacity: 120, tier: 2, maxOutputs: 0, unit: 'RPS', shortRole: 'Upstream transit carrier link.' },
      ],
    },
    {
      id: 'net-s3-cdn-dns-routing',
      stage: 3,
      stageTheme: 'Single-Point Bottleneck Management',
      topic: 'Computer Networks',
      title: 'CDN & DNS Routing',
      difficulty: 'Intermediate',
      budget: 850,
      durationSeconds: 70,
      baseTraffic: 150,
      peakTraffic: 1100,
      trafficUnit: 'RPS',
      accentColor: 'emerald',
      storyBriefing:
        'A global live-stream launch hits 1,100 RPS! Build a 3-tier delivery stack — DNS Resolver, CDN Edge PoP, and Origin Server — while protecting every Origin Server from cache-miss stampedes above 300 RPS.',
      objective:
        'Build a 3-tier delivery path (DNS Resolver → CDN Edge PoP → Origin Server) within $850, reach ≥ 1,100 RPS, and keep every Origin Server ≤ 300 RPS load.',
      hint:
        'Each CDN Edge pushes 150 RPS down. Wiring 3 Edges into 1 Origin creates 450 RPS (> 300 limit!). Deploy 2 Origin Servers ($220 each) and split Edges evenly.',
      learningOutcomes: [
        'Trace the request lifecycle from DNS lookup to CDN cache to Origin Server.',
        'Explain how GeoDNS/Anycast minimizes round-trip latency globally.',
        'Prevent cache-miss stampedes from melting authoritative Origin Servers.',
      ],
      theory: {
        analogy: {
          title: 'Global Library Branches & Central Printing Press',
          summary: 'Local branches answer popular requests; too many branches phoning one press jams the machines.',
          details: [
            'DNS Resolver (Tier 1) points readers to the closest branch.',
            'CDN Edge PoP (Tier 2) caches popular content close to users.',
            'Origin Server (Tier 3) serves cache misses — melting above 300 RPS.',
          ],
          keyTakeaway: 'Edge caching helps, yet unshielded fan-in still overwhelms a single Origin.',
        },
        coreConcept: {
          title: 'Anycast DNS & Origin Shielding',
          summary: 'Three cooperating layers lower RTT while keeping authoritative backends safe.',
          details: [
            '2 CDN Edges → 1 Origin = 300 RPS (exact safe ceiling).',
            '3 CDN Edges → 1 Origin = 450 RPS (150% overload — HTTP 502/504 outage!).',
          ],
          keyTakeaway: 'Split Edge PoPs across multiple Origin Servers to bound cache-miss fan-in.',
        },
        componentsGuide: {
          title: 'Global Delivery Stack',
          summary: 'Origin Servers ($220) are expensive and strictly bounded at 300 RPS.',
          items: [
            { typeId: 'dns_resolver', role: 'Tier 1 GeoDNS Resolver', tradeoff: '$100 for 350 RPS and 3 output ports.' },
            { typeId: 'cdn_edge', role: 'Tier 2 CDN Edge PoP', tradeoff: '$80 for 150 RPS; forwards 150 RPS miss load down.' },
            { typeId: 'origin_server', role: 'Tier 3 Origin Server', tradeoff: '$220 for 300 RPS and strict 300 RPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 DNS + 2 Edges + 2 Origins = $800 → 1,600 RPS with each Origin at 50%!',
        },
        bottleneckRule: {
          title: 'Origin Cache-Miss Meltdown (300 RPS)',
          summary: 'More than 2 CDN Edges feeding one Origin triggers cascading 502/504 failures.',
          threshold: 'Origin Server wired load > 300 RPS (3+ Edges on 1 Origin)',
          whyItHappens: ['Simultaneous TTL expirations flood the Origin with uncached dynamic fetches.'],
          prevention: 'Deploy at least 2 Origin Servers and connect max 2 CDN Edges per Origin.',
        },
      },
      quiz: [
        {
          question: 'What happens first before a browser opens a TCP/TLS connection to a new domain?',
          options: [
            'DNS resolution translates the domain name into an IP address',
            'The browser compiles the backend database',
            'A CDN prints the webpage onto paper',
            'Origin Server emails the router',
          ],
          correctIndex: 0,
          explanation: 'DNS lookup resolves the human-readable hostname to the nearest server IP address.',
        },
        {
          question: 'With CDN Edges pushing 150 RPS each and Origin maxLoadLimit at 300 RPS, what happens with 3 Edges on 1 Origin?',
          options: ['Safe at 150 RPS', 'Safe at 300 RPS', 'Overload at 450 RPS (cache-miss meltdown)', 'Zero load'],
          correctIndex: 2,
          explanation: '3 × 150 = 450 RPS exceeds the 300 RPS ceiling and triggers SLA failure.',
        },
        {
          question: 'Why do CDN Edge PoPs drastically reduce page latency for global users?',
          options: [
            'They serve cached content physically closer to users, shortening RTT',
            'They slow down the speed of light',
            'They remove encryption',
            'They delete DNS records',
          ],
          correctIndex: 0,
          explanation: 'Shorter physical distance and fewer hops slash round-trip time (RTT).',
        },
      ],
      nodeTypes: [
        { typeId: 'dns_resolver', label: 'DNS Resolver', icon: '🧭', color: 'cyan', cost: 100, capacity: 350, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Steers clients to up to 3 CDN Edge PoPs.' },
        { typeId: 'cdn_edge', label: 'CDN Edge PoP', icon: '🌐', color: 'emerald', cost: 80, capacity: 150, tier: 2, maxOutputs: 1, unit: 'RPS', shortRole: 'Regional cache; forwards 150 RPS to Origin.' },
        { typeId: 'origin_server', label: 'Origin Server', icon: '🏛️', color: 'orange', cost: 220, capacity: 300, tier: 3, maxLoadLimit: 300, maxOutputs: 0, unit: 'RPS', shortRole: 'Authoritative backend; limit 300 RPS load.' },
      ],
    },
    {
      id: 'net-s4-tls-anycast-mesh',
      stage: 4,
      stageTheme: 'Multi-Tier Load Distribution & Resilience',
      topic: 'Computer Networks',
      title: 'Anycast PoPs & TLS Termination',
      difficulty: 'Advanced',
      budget: 950,
      durationSeconds: 70,
      baseTraffic: 180,
      peakTraffic: 1280,
      trafficUnit: 'RPS',
      accentColor: 'emerald',
      storyBriefing:
        'Encrypted HTTPS traffic just surged to 1,280 RPS worldwide! Balance Anycast VIPs, Edge TLS Terminators, and Backend App Origins while keeping every Origin ≤ 320 RPS.',
      objective:
        'Wire Anycast VIP → TLS Edge → App Origin within $950, deliver ≥ 1,280 RPS, and keep every App Origin ≤ 320 RPS wired load.',
      hint:
        'Each TLS Edge pushes 160 RPS down. Split evenly across 2 App Origins ($220 ea, limit 320 RPS) and add a 2nd Anycast VIP for global resilience!',
      learningOutcomes: [
        'Explain how Anycast BGP announces one shared IP from multiple global sites.',
        'Offload expensive TLS handshakes onto edge terminators close to users.',
        'Balance encrypted traffic evenly across protected backend origins.',
      ],
      theory: {
        analogy: {
          title: 'Same Emergency Phone Number Nationwide',
          summary: 'Dialing 911 connects you to the nearest dispatch center — that is Anycast.',
          details: [
            'Anycast VIP (Tier 1) attracts nearby traffic via BGP shortest paths.',
            'TLS Edge (Tier 2) performs encryption handshakes at the edge.',
            'App Origin (Tier 3) focuses purely on application logic up to 320 RPS.',
          ],
          keyTakeaway: 'Offloading TLS at the edge protects origin CPU and cuts handshake RTT.',
        },
        coreConcept: {
          title: 'Anycast + Edge TLS Offloading',
          summary: 'Terminating TLS closer to users saves multiple cross-ocean round trips during connection setup.',
          details: [
            'Each TLS Edge sends 160 RPS to its backend App Origin.',
            '2 TLS Edges → 1 Origin = 320/320 RPS (exact safe limit).',
          ],
          keyTakeaway: 'Pair redundant Anycast VIPs with symmetrically balanced App Origins.',
        },
        componentsGuide: {
          title: 'Encrypted Edge Stack',
          summary: 'Optimize global handshake offload within $950.',
          items: [
            { typeId: 'anycast_vip', role: 'Tier 1 Anycast VIP', tradeoff: '$115 for 380 RPS and 3 ports.' },
            { typeId: 'tls_edge', role: 'Tier 2 TLS Edge', tradeoff: '$90 for 160 RPS; forwards 160 RPS to an Origin.' },
            { typeId: 'app_origin', role: 'Tier 3 App Origin', tradeoff: '$220 for 320 RPS and strict 320 RPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 Anycast VIPs + 2 TLS Edges + 2 Origins = $850 → 1,720 RPS safely!',
        },
        bottleneckRule: {
          title: 'Origin Handshake/Payload Limit (320 RPS)',
          summary: 'Overloading an App Origin with 3+ TLS Edges causes connection resets.',
          threshold: 'App Origin wired load > 320 RPS',
          whyItHappens: ['3 × 160 = 480 RPS overwhelms the origin’s socket backlog and CPU pool.'],
          prevention: 'Distribute TLS Edges across at least 2 App Origins.',
        },
      },
      quiz: [
        {
          question: 'How does BGP Anycast route a user to a nearby PoP using a single IP address?',
          options: [
            'Multiple PoPs announce the same IP prefix, and BGP routes clients along the shortest path',
            'Each user manually edits their hosts file',
            'Anycast uses broadcast storms across every home router',
            'It replaces IP with Morse code',
          ],
          correctIndex: 0,
          explanation: 'Anycast advertises one IP from many sites so routing naturally selects a close PoP.',
        },
        {
          question: 'What is the main benefit of terminating TLS at the regional edge instead of a distant origin?',
          options: [
            'Eliminates cross-continent handshake RTT and offloads crypto CPU from the origin',
            'Turns off HTTPS security',
            'Makes packets larger on purpose',
            'Prevents DNS caching',
          ],
          correctIndex: 0,
          explanation: 'Local TLS termination cuts setup latency and frees backend origin CPU.',
        },
        {
          question: 'How many TLS Edges (160 RPS each) can safely feed one App Origin (limit 320 RPS)?',
          options: ['1 max', '2 max (320 RPS)', '3 max', '5 max'],
          correctIndex: 1,
          explanation: '2 × 160 = 320 RPS hits the exact safe threshold; 3 would overload at 480 RPS.',
        },
      ],
      nodeTypes: [
        { typeId: 'anycast_vip', label: 'Anycast VIP', icon: '🎯', color: 'cyan', cost: 115, capacity: 380, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Global BGP entry steering to up to 3 TLS Edges.' },
        { typeId: 'tls_edge', label: 'TLS Edge', icon: '🔒', color: 'emerald', cost: 90, capacity: 160, tier: 2, maxOutputs: 1, unit: 'RPS', shortRole: 'Terminates HTTPS; forwards 160 RPS to Origin.' },
        { typeId: 'app_origin', label: 'App Origin', icon: '🏛️', color: 'orange', cost: 220, capacity: 320, tier: 3, maxLoadLimit: 320, maxOutputs: 0, unit: 'RPS', shortRole: 'Backend app server; limit 320 RPS load.' },
      ],
    },
    {
      id: 'net-s5-ddos-edge-capstone',
      stage: 5,
      stageTheme: 'Full-System Capstone Surge',
      topic: 'Computer Networks',
      title: 'Global DDoS Mitigation Capstone',
      difficulty: 'Advanced',
      budget: 1100,
      durationSeconds: 75,
      baseTraffic: 240,
      peakTraffic: 1700,
      trafficUnit: 'RPS',
      accentColor: 'emerald',
      storyBriefing:
        'Final networking crisis! A massive volumetric event pushes 1,700 RPS across 75 seconds. Orchestrate Scrubbing Centers, Edge PoP Shields, and Core Origins within $1,100 while protecting every Core Origin below 340 RPS!',
      objective:
        'Deliver ≥ 1,700 RPS across a complete 3-tier mitigation pipeline within $1,100 and keep every Core Origin ≤ 340 RPS load for 75 seconds.',
      hint:
        'Each PoP Shield sends 170 RPS down. Deploy 2 Scrubbing Centers ($125 ea) + 3 PoP Shields ($90 ea) + 2 Core Origins ($255 ea) = $1,030 → 2,030? (840+510+680 = 2,030 RPS)!',
      learningOutcomes: [
        'Combine DDoS scrubbing, edge shielding, and origin isolation under peak surges.',
        'Maintain end-to-end throughput headroom while bounding downstream origin fan-in.',
        'Respond decisively to live edge network congestion inside a 5-second SLA.',
      ],
      theory: {
        analogy: {
          title: 'Castle Moat, Drawbridge & Inner Keep',
          summary: 'Outer defenses absorb floods before they ever reach the inner keep.',
          details: [
            'Scrubbing Center (Tier 1) filters malicious packets at massive scale.',
            'PoP Shield (Tier 2) collapses repeated requests close to the edge.',
            'Core Origin (Tier 3) stays protected behind a strict 340 RPS shield.',
          ],
          keyTakeaway: 'Layered defense keeps core infrastructure standing during extreme surges.',
        },
        coreConcept: {
          title: 'Defense-in-Depth Network Mitigation',
          summary: 'Stopping bad traffic early prevents amplification from exhausting downstream compute and sockets.',
          details: [
            'Each PoP Shield forwards 170 RPS worst-case clean traffic down to one Core Origin.',
            '2 PoP Shields → 1 Core Origin = 340/340 RPS exact safe ceiling.',
          ],
          keyTakeaway: 'Redundant scrubbing + balanced shielding beats any single-origin design.',
        },
        componentsGuide: {
          title: 'Edge Defense Stack',
          summary: 'Size all 3 defense layers cleanly inside $1,100.',
          items: [
            { typeId: 'scrubber', role: 'Tier 1 Scrubbing Center', tradeoff: '$125 for 420 RPS and 3 ports; filters volumetric floods.' },
            { typeId: 'pop_shield', role: 'Tier 2 PoP Shield', tradeoff: '$90 for 170 RPS; forwards 170 RPS to 1 Core Origin.' },
            { typeId: 'core_origin', role: 'Tier 3 Core Origin', tradeoff: '$255 for 340 RPS and strict 340 RPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 Scrubbers + 3 PoP Shields + 2 Core Origins = $1,030 → 2,030 RPS with $70 spare!',
        },
        bottleneckRule: {
          title: 'Origin Saturation Collapse (340 RPS Limit)',
          summary: 'More than 2 PoP Shields hitting one Core Origin takes down the entire platform.',
          threshold: 'Core Origin wired load > 340 RPS OR Traffic > Capacity (5s)',
          whyItHappens: ['3 × 170 = 510 RPS breaches the origin’s protected bandwidth ceiling.'],
          prevention: 'Deploy 2 Core Origins and split PoP Shields evenly (max 2 per origin).',
        },
      },
      quiz: [
        {
          question: 'Why should volumetric DDoS traffic be scrubbed at Tier 1 rather than at the Core Origin?',
          options: [
            'Dropping bad traffic at the edge stops it from exhausting origin bandwidth and CPU',
            'Origins enjoy processing malicious packets',
            'Scrubbers cannot read IP packets',
            'Tier 1 costs zero electricity',
          ],
          correctIndex: 0,
          explanation: 'Filtering floods close to the source protects scarce downstream links and origin servers.',
        },
        {
          question: 'What happens if 3 PoP Shields (170 RPS each) feed 1 Core Origin (limit 340 RPS)?',
          options: ['Safe at 340 RPS', 'Overload at 510 RPS', 'Safe at 170 RPS', 'Scrubbing increases limit'],
          correctIndex: 1,
          explanation: '3 × 170 = 510 RPS exceeds the 340 RPS maxLoadLimit.',
        },
        {
          question: 'What is the total active capacity of 2 Scrubbers (420 ea) + 3 PoP Shields (170 ea) + 2 Core Origins (340 ea)?',
          options: ['1,650 RPS', '1,820 RPS', '2,030 RPS', '2,400 RPS'],
          correctIndex: 2,
          explanation: '2×420 + 3×170 + 2×340 = 840 + 510 + 680 = 2,030 RPS.',
        },
      ],
      nodeTypes: [
        { typeId: 'scrubber', label: 'Scrubbing Center', icon: '🧹', color: 'cyan', cost: 125, capacity: 420, tier: 1, maxOutputs: 3, unit: 'RPS', shortRole: 'Filters flood traffic to up to 3 PoP Shields.' },
        { typeId: 'pop_shield', label: 'PoP Shield', icon: '🛡️', color: 'emerald', cost: 90, capacity: 170, tier: 2, maxOutputs: 1, unit: 'RPS', shortRole: 'Shielded edge; forwards 170 RPS to Origin.' },
        { typeId: 'core_origin', label: 'Core Origin', icon: '🏛️', color: 'orange', cost: 255, capacity: 340, tier: 3, maxLoadLimit: 340, maxOutputs: 0, unit: 'RPS', shortRole: 'Protected origin; limit 340 RPS load.' },
      ],
    },
  ],
};
