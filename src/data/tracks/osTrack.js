export const osTrack = {
  id: 'track-operating-systems',
  topic: 'Operating Systems',
  title: 'Operating Systems',
  description:
    'Explore kernel internals step-by-step: from basic process dispatching and time-quantum sizing to context-switch thrashing, multi-core affinity, and a real-time OS capstone surge.',
  icon: '⚙️',
  accentColor: 'amber',
  difficultyRange: 'Beginner → Advanced',
  estimatedMinutes: 35,
  stages: [
    {
      id: 'os-s1-process-dispatch',
      stage: 1,
      stageTheme: 'Core Pipeline & Basic Flow',
      topic: 'Operating Systems',
      title: 'Kernel Process Dispatching',
      difficulty: 'Beginner',
      budget: 450,
      durationSeconds: 50,
      baseTraffic: 60,
      peakTraffic: 520,
      trafficUnit: 'OPS',
      accentColor: 'amber',
      storyBriefing:
        'A desktop system is launching dozens of apps at once, pushing the kernel to 520 operations per second (OPS). Deploy a Process Dispatcher and wire Worker Threads beneath it to keep the UI buttery smooth!',
      objective:
        'Deploy 1 Process Dispatcher ($100) and wire at least 2 Worker Threads ($55 each) within $450 to sustain ≥ 520 OPS for 50 seconds.',
      hint:
        '1 Dispatcher (360 OPS) + 2 Worker Threads (100 OPS each) gives 560 OPS for $210 — cleanly above 520 OPS!',
      learningOutcomes: [
        'Explain how the OS dispatcher hands runnable processes to execution threads.',
        'Differentiate between idle/blocked processes and active scheduled threads.',
        'Verify end-to-end Tier 1 → Tier 2 scheduling throughput.',
      ],
      theory: {
        analogy: {
          title: 'Kitchen Ticket Wheel & Line Cooks',
          summary: 'The dispatcher pulls order tickets and hands them evenly to active cooks.',
          details: [
            'Process Dispatcher (Tier 1) picks the next ready job from memory.',
            'Worker Threads (Tier 2) actually execute instructions until their turn completes.',
          ],
          keyTakeaway: 'A process only runs once dispatched to a connected execution thread.',
        },
        coreConcept: {
          title: 'Ready → Running State Transition',
          summary: 'Every OS tracks process states (New, Ready, Running, Waiting, Terminated).',
          details: [
            'The short-term scheduler moves a Ready process to Running by updating CPU registers.',
            'Wiring Tier 1 to Tier 2 represents dispatching runnable work onto active execution lanes.',
          ],
          keyTakeaway: 'Unlinked threads stay stuck outside the scheduling loop and execute 0 OPS.',
        },
        componentsGuide: {
          title: 'Starter Kernel Units',
          summary: 'Combine one dispatcher with multiple runnable threads.',
          items: [
            { typeId: 'os_disp', role: 'Tier 1 Process Dispatcher', tradeoff: '$100 for 360 OPS and 3 output ports.' },
            { typeId: 'os_thread', role: 'Tier 2 Worker Thread', tradeoff: '$55 for 100 OPS of execution capacity.' },
          ],
          keyTakeaway: '1 Dispatcher + 2 Threads = $210 → 560 OPS.',
        },
        bottleneckRule: {
          title: 'Scheduler Starvation',
          summary: 'When runnable OPS exceed execution capacity, frame rates stutter and crash.',
          threshold: 'Load > Active Capacity for > 5 seconds',
          whyItHappens: ['Backlogged runnable tasks wait indefinitely behind insufficient execution capacity.'],
          prevention: 'Connect at least 2 Worker Threads to keep capacity ≥ 520 OPS.',
        },
      },
      quiz: [
        {
          question: 'Which state transition does the OS short-term dispatcher perform?',
          options: [
            'Terminated → New',
            'Ready → Running',
            'Disk → BIOS',
            'Running → Uninstalled',
          ],
          correctIndex: 1,
          explanation: 'The dispatcher selects a process from the Ready queue and moves it to Running.',
        },
        {
          question: 'What is the total active capacity of 1 Dispatcher (360 OPS) linked to 2 Worker Threads (100 OPS each)?',
          options: ['200 OPS', '360 OPS', '560 OPS', '720 OPS'],
          correctIndex: 2,
          explanation: '360 + 100 + 100 = 560 OPS along complete Tier 1 → Tier 2 paths.',
        },
        {
          question: 'What happens to a Worker Thread that is never wired to a Dispatcher?',
          options: [
            'It executes 0 OPS because no work is dispatched to it',
            'It triples system speed',
            'It automatically becomes Tier 1',
            'It turns into RAM',
          ],
          correctIndex: 0,
          explanation: 'Without a dispatching edge, a thread receives no runnable tasks.',
        },
      ],
      nodeTypes: [
        { typeId: 'os_disp', label: 'Process Dispatch', icon: '🗂️', color: 'cyan', cost: 100, capacity: 360, tier: 1, maxOutputs: 3, unit: 'OPS', shortRole: 'Dispatches ready jobs to up to 3 Worker Threads.' },
        { typeId: 'os_thread', label: 'Worker Thread', icon: '🧵', color: 'amber', cost: 55, capacity: 100, tier: 2, maxOutputs: 0, unit: 'OPS', shortRole: 'Executes scheduled OS instructions.' },
      ],
    },
    {
      id: 'os-s2-round-robin-quantum',
      stage: 2,
      stageTheme: 'Throughput & Cost/Capacity Trade-offs',
      topic: 'Operating Systems',
      title: 'Round-Robin & Time Quanta',
      difficulty: 'Intermediate',
      budget: 340,
      durationSeconds: 55,
      baseTraffic: 110,
      peakTraffic: 880,
      trafficUnit: 'OPS',
      accentColor: 'amber',
      storyBriefing:
        'A burst of interactive tasks hits 880 OPS while your kernel memory budget is capped at $340. Balance preemptive Quantum Schedulers against Exec Slots to keep response time low and throughput high!',
      objective:
        'Deliver ≥ 880 OPS within $340 using Quantum Schedulers and Exec Slots.',
      hint:
        'Quantum Schedulers deliver 3.6 OPS/$ ($110 → 400 OPS). Deploying 2 Schedulers + 1 Exec Slot ($285) yields 910 OPS!',
      learningOutcomes: [
        'Explain how Round-Robin time slices balance fairness and responsiveness.',
        'Evaluate overhead trade-offs between tiny quanta and large quanta.',
        'Optimize kernel scheduling capacity per dollar under fixed budget.',
      ],
      theory: {
        analogy: {
          title: 'Timed Chess Clock Turns',
          summary: 'Giving every player 10 seconds ensures fairness — giving them 0.1 seconds wastes time slapping the clock.',
          details: [
            'Quantum Scheduler (Tier 1) sets smart time slices so jobs advance briskly.',
            'Exec Slots (Tier 2) run each slice to completion or preemption.',
          ],
          keyTakeaway: 'Well-tuned scheduling multiplies effective OPS far better than adding raw slots.',
        },
        coreConcept: {
          title: 'Preemptive Round-Robin Trade-offs',
          summary: 'If the quantum is too large, Round-Robin degrades into slow FCFS; too small, context-switch overhead dominates.',
          details: [
            'Quantum Scheduler: 400 OPS ÷ $110 ≈ 3.6 OPS/$. Exec Slot: 110 OPS ÷ $65 ≈ 1.7 OPS/$.',
            'Prioritizing efficient schedulers lets you hit 880 OPS with budget to spare.',
          ],
          keyTakeaway: 'Optimize the highest OPS/$ scheduling tier first while keeping full links.',
        },
        componentsGuide: {
          title: 'Time-Sharing Units',
          summary: 'Stay strictly inside your $340 budget ceiling.',
          items: [
            { typeId: 'rr_sched', role: 'Tier 1 Quantum Scheduler', tradeoff: '$110 for 400 OPS (3.6 OPS/$) and 3 ports.' },
            { typeId: 'exec_slot', role: 'Tier 2 Exec Slot', tradeoff: '$65 for 110 OPS (1.7 OPS/$); executes allotted slices.' },
          ],
          keyTakeaway: '2 Quantum Schedulers + 1 Exec Slot = $285 → 910 OPS!',
        },
        bottleneckRule: {
          title: 'Quantum Starvation Under Load',
          summary: 'Buying too many Exec Slots behind 1 scheduler stalls below peak demand.',
          threshold: 'Load (up to 880 OPS) > Active Capacity for > 5 seconds',
          whyItHappens: ['1 Scheduler + 3 Exec Slots costs $305 and yields only 730 OPS — 150 OPS short.'],
          prevention: 'Scale Tier 1 with a 2nd Quantum Scheduler before hitting peak.',
        },
      },
      quiz: [
        {
          question: 'What happens in Round-Robin scheduling if the time quantum is set WAY too small?',
          options: [
            'Context-switch overhead eats up CPU time and hurts throughput',
            'Jobs run instantaneously in zero cycles',
            'Disk storage doubles',
            'All processes merge into one',
          ],
          correctIndex: 0,
          explanation: 'Constant preemption wastes cycles saving and restoring PCBs instead of doing useful work.',
        },
        {
          question: 'Which topology beats 880 OPS inside $340?',
          options: [
            '1 Quantum Scheduler + 3 Exec Slots (730 OPS)',
            '2 Quantum Schedulers + 1 Exec Slot ($285 → 910 OPS)',
            '4 Exec Slots alone (0 OPS)',
            '1 Quantum Scheduler alone (0 OPS)',
          ],
          correctIndex: 1,
          explanation: '2×400 + 110 = 910 OPS for $285, cleanly beating the 880 OPS peak.',
        },
        {
          question: 'If the time quantum is infinitely large, Round-Robin behaves like which algorithm?',
          options: [
            'First-Come, First-Served (FCFS)',
            'Random Priority Drop',
            'Page Replacement LRU',
            'DNS Anycast',
          ],
          correctIndex: 0,
          explanation: 'With no preemption, every process simply runs to completion in arrival order (FCFS).',
        },
      ],
      nodeTypes: [
        { typeId: 'rr_sched', label: 'Quantum Sched', icon: '⏱️', color: 'cyan', cost: 110, capacity: 400, tier: 1, maxOutputs: 3, unit: 'OPS', shortRole: 'Preemptively schedules slices to up to 3 slots.' },
        { typeId: 'exec_slot', label: 'Exec Slot', icon: '💻', color: 'amber', cost: 65, capacity: 110, tier: 2, maxOutputs: 0, unit: 'OPS', shortRole: 'Executes assigned time quanta.' },
      ],
    },
    {
      id: 'os-s3-cpu-scheduling',
      stage: 3,
      stageTheme: 'Single-Point Bottleneck Management',
      topic: 'Operating Systems',
      title: 'CPU Process Scheduling',
      difficulty: 'Intermediate',
      budget: 750,
      durationSeconds: 70,
      baseTraffic: 100,
      peakTraffic: 950,
      trafficUnit: 'OPS',
      accentColor: 'amber',
      storyBriefing:
        'Concurrent background jobs, UI frames, and compiler threads hit 950 OPS! Build a 3-tier pipeline — Job Dispatcher, Ready Queue, and CPU Core — without piling too many queues onto one core and triggering context-switch thrashing!',
      objective:
        'Wire Job Dispatcher → Ready Queue → CPU Core within $750, reach ≥ 950 OPS, and keep every CPU Core at or below 250 OPS wired load.',
      hint:
        'Each Ready Queue sends 120 OPS down. Wiring 3 queues to 1 CPU Core creates 360 OPS (> 250 limit = thrashing!). Deploy 2 CPU Cores ($180 each) and split queues across them.',
      learningOutcomes: [
        'Trace the 3-tier OS pipeline from job admission to physical CPU execution.',
        'Explain why excessive context switching degrades throughput (thrashing).',
        'Resolve multi-core load imbalance visually with live load bars.',
      ],
      theory: {
        analogy: {
          title: 'Air Traffic Control Tower & Runways',
          summary: 'Adding holding patterns without building another runway overwhelms the single runway.',
          details: [
            'Job Dispatcher (Tier 1) admits incoming flights into holding patterns.',
            'Ready Queue (Tier 2) lines up runnable planes waiting for clearance.',
            'CPU Core (Tier 3) is the physical runway — overloading it above 250 OPS causes thrashing!',
          ],
          keyTakeaway: 'More queues need more cores so switching overhead stays bounded.',
        },
        coreConcept: {
          title: 'Multi-Core Ready Queues & Context Switching',
          summary: 'Modern kernels isolate runnable queues per core to preserve L1/L2 cache warmth.',
          details: [
            '2 Ready Queues → 1 CPU Core = 240 OPS (96% safe).',
            '3 Ready Queues → 1 CPU Core = 360 OPS (144% overload — thrashing!).',
          ],
          keyTakeaway: 'Respect the 250 OPS per-core ceiling across complete Tier 1 → 2 → 3 paths.',
        },
        componentsGuide: {
          title: 'Kernel Pipeline Units',
          summary: 'Multi-core silicon ($180) is expensive, tempting learners into overloading one core.',
          items: [
            { typeId: 'dispatcher', role: 'Tier 1 Job Dispatcher', tradeoff: '$120 for 300 OPS and 3 output ports.' },
            { typeId: 'ready_queue', role: 'Tier 2 Ready Queue', tradeoff: '$70 for 120 OPS; pushes 120 OPS down to 1 CPU Core.' },
            { typeId: 'cpu_core', role: 'Tier 3 CPU Core', tradeoff: '$180 for 250 OPS and strict 250 OPS maxLoadLimit.' },
          ],
          keyTakeaway: '1 Dispatcher + 3 Queues + 2 Cores = $690 → 1,160 OPS safely split (240 & 120).',
        },
        bottleneckRule: {
          title: 'Context-Switch Thrashing (250 OPS Limit)',
          summary: 'Exceeding 250 OPS on one CPU Core stalls useful execution behind register/cache swaps.',
          threshold: 'CPU Core wired load > 250 OPS (3+ Ready Queues on 1 Core)',
          whyItHappens: ['PCB saves/restores and L1/L2 cache misses dominate CPU cycles above threshold.'],
          prevention: 'Deploy at least 2 CPU Cores and wire max 2 Ready Queues to each.',
        },
      },
      quiz: [
        {
          question: 'What happens to CPU caches during frequent context switches?',
          options: [
            'Cache warmth is lost as different processes evict each other’s data (cache thrashing)',
            'Caches grow infinitely larger',
            'Disks become faster than registers',
            'Nothing changes',
          ],
          correctIndex: 0,
          explanation: 'Switching processes frequently pollutes L1/L2 caches and TLBs, slowing execution.',
        },
        {
          question: 'With Ready Queues at 120 OPS each and a CPU Core maxLoadLimit of 250 OPS, how many queues fit on 1 core?',
          options: ['1 max', '2 max (240 OPS)', '3 max (360 OPS)', '5 max'],
          correctIndex: 1,
          explanation: '2 × 120 = 240 ≤ 250 is safe; a 3rd queue hits 360 OPS and triggers thrashing.',
        },
        {
          question: 'Which metadata structure stores a paused process’s registers and Program Counter?',
          options: ['Process Control Block (PCB)', 'DNS Zone File', 'CSS Stylesheet', 'HTTP Cookie'],
          correctIndex: 0,
          explanation: 'The kernel saves and restores each thread’s execution state inside its PCB.',
        },
      ],
      nodeTypes: [
        { typeId: 'dispatcher', label: 'Job Dispatcher', icon: '🗂️', color: 'cyan', cost: 120, capacity: 300, tier: 1, maxOutputs: 3, unit: 'OPS', shortRole: 'Admits jobs into up to 3 Ready Queues.' },
        { typeId: 'ready_queue', label: 'Ready Queue', icon: '⏳', color: 'purple', cost: 70, capacity: 120, tier: 2, maxOutputs: 1, unit: 'OPS', shortRole: 'Buffers runnable threads; feeds 120 OPS to a core.' },
        { typeId: 'cpu_core', label: 'CPU Core', icon: '⚙️', color: 'amber', cost: 180, capacity: 250, tier: 3, maxLoadLimit: 250, maxOutputs: 0, unit: 'OPS', shortRole: 'Executes threads; thrashes above 250 OPS.' },
      ],
    },
    {
      id: 'os-s4-smp-affinity',
      stage: 4,
      stageTheme: 'Multi-Tier Load Distribution & Resilience',
      topic: 'Operating Systems',
      title: 'SMP Multi-Core & CPU Affinity',
      difficulty: 'Advanced',
      budget: 940,
      durationSeconds: 70,
      baseTraffic: 160,
      peakTraffic: 1220,
      trafficUnit: 'OPS',
      accentColor: 'amber',
      storyBriefing:
        'A multi-socket server is compiling kernels and running containers simultaneously up to 1,220 OPS! Pin NUMA Runqueues evenly across Physical Core Clusters while keeping every cluster ≤ 300 OPS.',
      objective:
        'Wire SMP Load Balancer → NUMA Runqueue → Core Cluster within $940, deliver ≥ 1,220 OPS, and keep every Core Cluster ≤ 300 OPS load.',
      hint:
        'Each NUMA Runqueue feeds 150 OPS down. Split evenly across 2 Core Clusters ($215 ea, limit 300 OPS) and add a 2nd SMP Balancer for massive throughput!',
      learningOutcomes: [
        'Explain why CPU affinity preserves L1/L2 cache locality across SMP cores.',
        'Balance work across symmetric multi-processing clusters without overloading one socket.',
        'Recognize NUMA memory access penalties when tasks migrate too frequently.',
      ],
      theory: {
        analogy: {
          title: 'Two Workshop Benches With Separate Toolboxes',
          summary: 'Keeping carpenters at their own workbench avoids wasting time walking across the shop.',
          details: [
            'SMP Balancer (Tier 1) distributes incoming jobs across NUMA zones.',
            'NUMA Runqueue (Tier 2) keeps related threads pinned close to local RAM.',
            'Core Cluster (Tier 3) runs pinned threads cleanly up to 300 OPS.',
          ],
          keyTakeaway: 'CPU affinity prevents costly cross-socket memory migrations.',
        },
        coreConcept: {
          title: 'Symmetric Multi-Processing & NUMA Locality',
          summary: 'Multi-core CPUs deliver highest throughput when threads stick to the same socket and local memory node.',
          details: [
            'Each Runqueue supplies 150 OPS; 2 per Core Cluster hits exactly 300/300 OPS.',
            'Balanced affinity eliminates idle cores and hot sockets simultaneously.',
          ],
          keyTakeaway: 'Pin Tier 2 queues symmetrically across Tier 3 Core Clusters.',
        },
        componentsGuide: {
          title: 'SMP Architecture Units',
          summary: 'Balance high-efficiency balancers against pinned socket clusters.',
          items: [
            { typeId: 'smp_bal', role: 'Tier 1 SMP Balancer', tradeoff: '$120 for 380 OPS and 3 output ports.' },
            { typeId: 'numa_q', role: 'Tier 2 NUMA Runqueue', tradeoff: '$85 for 150 OPS; feeds 150 OPS to 1 Core Cluster.' },
            { typeId: 'core_cluster', role: 'Tier 3 Core Cluster', tradeoff: '$215 for 300 OPS and strict 300 OPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 SMP Balancers + 2 NUMA Queues + 2 Clusters = $840 → 1,660 OPS safely!',
        },
        bottleneckRule: {
          title: 'Socket Contention Limit (300 OPS)',
          summary: 'Migrating 3+ Runqueues onto one Core Cluster triggers bus contention and thrashing.',
          threshold: 'Core Cluster wired load > 300 OPS',
          whyItHappens: ['3 × 150 = 450 OPS saturates the local memory controller and cache coherence bus.'],
          prevention: 'Deploy 2 Core Clusters and cap each at 2 NUMA Runqueues.',
        },
      },
      quiz: [
        {
          question: 'Why does CPU affinity improve performance on multi-core processors?',
          options: [
            'Keeping a thread on the same core preserves warm L1/L2 cache entries',
            'It turns off the cooling fan',
            'It deletes virtual memory',
            'It prevents interrupts forever',
          ],
          correctIndex: 0,
          explanation: 'Running a thread on the same core reuses data still hot in that core’s caches.',
        },
        {
          question: 'In a NUMA system, what makes remote memory access slower than local access?',
          options: [
            'Requests must traverse the inter-socket interconnect bus to another CPU’s memory controller',
            'Remote RAM is stored on magnetic tape',
            'Local RAM is actually inside the monitor',
            'Nothing — all memory accesses have identical latency',
          ],
          correctIndex: 0,
          explanation: 'Cross-socket interconnect hops add measurable latency compared to local DRAM channels.',
        },
        {
          question: 'How many NUMA Runqueues (150 OPS each) can safely feed one Core Cluster (limit 300 OPS)?',
          options: ['1 max', '2 max (300 OPS)', '3 max', '4 max'],
          correctIndex: 1,
          explanation: '2 × 150 = 300 OPS matches the exact safe ceiling; 3 would overload at 450 OPS.',
        },
      ],
      nodeTypes: [
        { typeId: 'smp_bal', label: 'SMP Balancer', icon: '🎛️', color: 'cyan', cost: 120, capacity: 380, tier: 1, maxOutputs: 3, unit: 'OPS', shortRole: 'Balances jobs across up to 3 NUMA Runqueues.' },
        { typeId: 'numa_q', label: 'NUMA Runqueue', icon: '📦', color: 'purple', cost: 85, capacity: 150, tier: 2, maxOutputs: 1, unit: 'OPS', shortRole: 'Pins local threads; feeds 150 OPS down.' },
        { typeId: 'core_cluster', label: 'Core Cluster', icon: '🔩', color: 'amber', cost: 215, capacity: 300, tier: 3, maxLoadLimit: 300, maxOutputs: 0, unit: 'OPS', shortRole: 'Multi-core socket; limit 300 OPS load.' },
      ],
    },
    {
      id: 'os-s5-realtime-capstone',
      stage: 5,
      stageTheme: 'Full-System Capstone Surge',
      topic: 'Operating Systems',
      title: 'Real-Time Kernel Capstone',
      difficulty: 'Advanced',
      budget: 1080,
      durationSeconds: 75,
      baseTraffic: 210,
      peakTraffic: 1600,
      trafficUnit: 'OPS',
      accentColor: 'amber',
      storyBriefing:
        'Final OS stress test! An autonomous robotics control loop fires 1,600 OPS of strict real-time tasks over 75 seconds. Orchestrate Interrupt Routers, RT Priority Queues, and Isolated RT Cores within $1,080 while keeping every RT Core ≤ 320 OPS.',
      objective:
        'Deliver ≥ 1,600 OPS across a complete 3-tier RTOS pipeline within $1,080 and keep every Isolated Core ≤ 320 OPS load for 75 seconds.',
      hint:
        'Each RT Queue pushes 160 OPS down. Deploy 2 Interrupt Routers ($120 ea) + 3 RT Queues ($90 ea) + 2 Isolated Cores ($250 ea) = $1,010 → 1,920 OPS!',
      learningOutcomes: [
        'Guarantee deterministic scheduling deadlines under heavy real-time surges.',
        'Balance interrupt routing, priority queuing, and isolated core execution.',
        'Apply full-stack systems budgeting with zero deadline misses.',
      ],
      theory: {
        analogy: {
          title: 'Hospital Emergency Triage & Operating Rooms',
          summary: 'Critical emergencies cannot wait behind routine paperwork — they get dedicated rooms.',
          details: [
            'Interrupt Router (Tier 1) classifies urgent sensor signals immediately.',
            'RT Queue (Tier 2) orders hard real-time tasks by deadline priority.',
            'Isolated Core (Tier 3) guarantees deterministic execution up to 320 OPS.',
          ],
          keyTakeaway: 'Deterministic isolation prevents deadline misses during peak bursts.',
        },
        coreConcept: {
          title: 'Hard Real-Time Deadlines & Core Isolation',
          summary: 'In robotics and avionics, a late answer is a wrong answer — missed deadlines fail the entire system.',
          details: [
            'Isolating dedicated cores removes jitter from background OS daemons.',
            'Each Isolated Core accepts at most 2 RT Queues (2 × 160 = 320 OPS).',
          ],
          keyTakeaway: 'Combine redundant Interrupt Routers with strictly bounded Isolated Cores.',
        },
        componentsGuide: {
          title: 'RTOS Capstone Units',
          summary: 'Budget carefully to maintain headroom through the full 75-second burst.',
          items: [
            { typeId: 'irq_rtr', role: 'Tier 1 Interrupt Router', tradeoff: '$120 for 400 OPS and 3 output ports.' },
            { typeId: 'rt_queue', role: 'Tier 2 RT Queue', tradeoff: '$90 for 160 OPS; feeds 160 OPS down to 1 RT Core.' },
            { typeId: 'rt_core', role: 'Tier 3 Isolated Core', tradeoff: '$250 for 320 OPS and strict 320 OPS maxLoadLimit.' },
          ],
          keyTakeaway: '2 IRQ Routers + 3 RT Queues + 2 Isolated Cores = $1,010 → 1,920 OPS!',
        },
        bottleneckRule: {
          title: 'Deadline Miss Overload (320 OPS Limit)',
          summary: 'Exceeding 320 OPS on any Isolated Core breaks real-time determinism immediately.',
          threshold: 'Isolated Core wired load > 320 OPS OR Load > Capacity (5s)',
          whyItHappens: ['Priority queues pile up past their worst-case execution time (WCET) budget.'],
          prevention: 'Partition RT Queues evenly across at least 2 Isolated Cores.',
        },
      },
      quiz: [
        {
          question: 'What defines a "hard real-time" operating system requirement?',
          options: [
            'Missing a scheduling deadline is treated as a complete system failure',
            'Average throughput matters more than latency',
            'Tasks can finish whenever convenient',
            'Deadlines only apply to wallpapers',
          ],
          correctIndex: 0,
          explanation: 'Hard RTOS tasks (brakes, flight controls) must finish within deterministic time bounds.',
        },
        {
          question: 'What happens when 3 RT Queues (160 OPS each) connect to 1 Isolated Core (limit 320 OPS)?',
          options: [
            'Runs safely at 160 OPS',
            'Overloads at 480 OPS and triggers SLA failure',
            'Splits automatically into 2 cores',
            'Reduces traffic to 0',
          ],
          correctIndex: 1,
          explanation: '3 × 160 = 480 OPS exceeds the 320 OPS maxLoadLimit.',
        },
        {
          question: 'Why do RTOS engineers isolate critical threads onto dedicated CPU cores?',
          options: [
            'To eliminate scheduling jitter and cache interference from background tasks',
            'To increase power usage on purpose',
            'To disable all sensors',
            'To double file sizes',
          ],
          correctIndex: 0,
          explanation: 'Dedicated cores deliver predictable latency without competing system daemons.',
        },
      ],
      nodeTypes: [
        { typeId: 'irq_rtr', label: 'IRQ Router', icon: '⚡', color: 'cyan', cost: 120, capacity: 400, tier: 1, maxOutputs: 3, unit: 'OPS', shortRole: 'Prioritizes interrupts to up to 3 RT Queues.' },
        { typeId: 'rt_queue', label: 'RT Queue', icon: '🚨', color: 'rose', cost: 90, capacity: 160, tier: 2, maxOutputs: 1, unit: 'OPS', shortRole: 'Deadline-ordered queue; sends 160 OPS down.' },
        { typeId: 'rt_core', label: 'Isolated Core', icon: '🛡️', color: 'amber', cost: 250, capacity: 320, tier: 3, maxLoadLimit: 320, maxOutputs: 0, unit: 'OPS', shortRole: 'Deterministic RT core; limit 320 OPS load.' },
      ],
    },
  ],
};
