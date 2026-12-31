export type CsSubjectId = 'os' | 'dbms' | 'cn' | 'oops' | 'sql'

export interface CsCheatSheet {
  id: string
  subject: CsSubjectId
  title: string
  examWeight: 'High' | 'Medium'
  keyRule: string
  shortcutTrick: string
  interviewExample: string
  commonTrap: string
}

export interface CsQuestion {
  id: string
  subject: CsSubjectId
  topic: string
  difficulty: 'easy' | 'intermediate' | 'hard' | 'complex'
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const CS_SUBJECT_META: { id: 'all' | CsSubjectId; label: string }[] = [
  { id: 'all', label: 'All CS Subjects' },
  { id: 'os', label: 'Operating Systems (OS)' },
  { id: 'dbms', label: 'DBMS' },
  { id: 'cn', label: 'Computer Networks (CN)' },
  { id: 'oops', label: 'OOPs' },
  { id: 'sql', label: 'SQL' },
]

export const CS_CHEAT_SHEETS: CsCheatSheet[] = [
  // OS
  {
    id: 'os-deadlock',
    subject: 'os',
    title: 'Deadlock: 4 Coffman Conditions & Banker’s Algorithm',
    examWeight: 'High',
    keyRule: 'Mutual Exclusion + Hold & Wait + No Preemption + Circular Wait',
    shortcutTrick: 'All 4 conditions MUST hold simultaneously for a deadlock. Breaking ANY ONE prevents deadlock. Banker’s Algorithm is for Deadlock Avoidance (not prevention).',
    interviewExample: 'How do you break Circular Wait in production?',
    commonTrap: 'Confusing Deadlock Prevention (breaking 1 of 4 conditions) with Deadlock Avoidance (Banker’s safe-state check).',
  },
  {
    id: 'os-sched',
    subject: 'os',
    title: 'CPU Scheduling: FCFS, SJF, SRTF, Round Robin',
    examWeight: 'High',
    keyRule: 'TAT = CT - AT  |  WT = TAT - BT  |  SJF/SRTF gives minimum average WT',
    shortcutTrick: 'FCFS suffers from Convoy Effect. SJF/Priority can cause Starvation (fixed by Aging). Round Robin quantum too large → behaves like FCFS; too small → high context-switch overhead.',
    interviewExample: 'Which scheduling algorithm minimizes average waiting time?',
    commonTrap: 'Forgetting that SRTF is the preemptive version of SJF.',
  },
  {
    id: 'os-paging',
    subject: 'os',
    title: 'Virtual Memory, Paging, TLB & Thrashing',
    examWeight: 'High',
    keyRule: 'EMAT = h(TLB + Mem) + (1 - h)(TLB + 2·Mem)  |  Belady’s Anomaly affects FIFO only',
    shortcutTrick: 'Paging eliminates External Fragmentation (still has small Internal Fragmentation on last page). LRU and Optimal are stack algorithms so they NEVER suffer from Belady’s Anomaly.',
    interviewExample: 'What causes Thrashing and how is it solved?',
    commonTrap: 'Saying Paging eliminates internal fragmentation (it eliminates EXTERNAL fragmentation).',
  },
  {
    id: 'os-sync',
    subject: 'os',
    title: 'Process vs Thread, Mutex vs Semaphore',
    examWeight: 'High',
    keyRule: 'Threads share Code, Data, Heap & Open Files — each thread has its OWN Stack & Registers',
    shortcutTrick: 'Mutex has OWNERSHIP (only the locking thread can unlock it). Semaphore is a signaling counter (any thread can signal/increment it).',
    interviewExample: 'Why is thread context switch faster than process context switch?',
    commonTrap: 'Saying threads share the stack — every thread MUST have its own stack.',
  },

  // DBMS
  {
    id: 'dbms-acid',
    subject: 'dbms',
    title: 'ACID Properties & Transaction Isolation Levels',
    examWeight: 'High',
    keyRule: 'Atomicity (Log/Undo), Consistency, Isolation (Locks/MVCC), Durability (WAL/Redo)',
    shortcutTrick: 'Dirty Read → fixed by Read Committed. Non-Repeatable Read → fixed by Repeatable Read. Phantom Read → fixed by Serializable.',
    interviewExample: 'Which isolation level prevents Dirty Reads but allows Non-Repeatable Reads?',
    commonTrap: 'Mixing up Non-Repeatable Read (same row updated) with Phantom Read (new rows inserted/deleted).',
  },
  {
    id: 'dbms-norm',
    subject: 'dbms',
    title: 'Normalization: 1NF, 2NF, 3NF & BCNF',
    examWeight: 'High',
    keyRule: '1NF: Atomic | 2NF: No Partial Dep | 3NF: No Transitive Dep | BCNF: Every determinant is a Super Key',
    shortcutTrick: 'Remember: "The Key, the Whole Key (2NF), and Nothing But the Key (3NF)." 3NF is ALWAYS lossless & dependency-preserving; BCNF is lossless but may NOT preserve all dependencies.',
    interviewExample: 'Does BCNF always preserve functional dependencies?',
    commonTrap: 'Assuming BCNF is always dependency-preserving (only 3NF guarantees both lossless join AND dependency preservation).',
  },
  {
    id: 'dbms-index',
    subject: 'dbms',
    title: 'B+ Trees, Clustered vs Non-Clustered Indexes',
    examWeight: 'High',
    keyRule: 'B+ Tree stores all data pointers ONLY at leaf nodes linked as a doubly-linked list',
    shortcutTrick: 'A table can have AT MOST 1 Clustered Index (physical row order) but many Non-Clustered Indexes. B+ Trees crush range queries (`BETWEEN`, `>`) because leaf nodes are linked.',
    interviewExample: 'Why do databases prefer B+ Trees over Hash Indexes for general queries?',
    commonTrap: 'Forgetting that indexes speed up SELECTs but slow down INSERT/UPDATE/DELETE.',
  },

  // CN
  {
    id: 'cn-osi',
    subject: 'cn',
    title: 'OSI 7 Layers & TCP/IP Protocols',
    examWeight: 'High',
    keyRule: 'Physical(Bits) → Data Link(Frames/MAC) → Network(Packets/IP) → Transport(Segments/TCP-UDP) → App',
    shortcutTrick: 'Mnemonic: "Please Do Not Throw Sausage Pizza Away." Switch = Layer 2 (MAC), Router = Layer 3 (IP), Hub/Repeater = Layer 1.',
    interviewExample: 'Which layer handles end-to-end reliability and port numbers?',
    commonTrap: 'Confusing Switch (Layer 2) with Router (Layer 3).',
  },
  {
    id: 'cn-tcp',
    subject: 'cn',
    title: 'TCP 3-Way Handshake, Flow vs Congestion Control',
    examWeight: 'High',
    keyRule: 'SYN → SYN-ACK → ACK  |  Teardown = 4-Way (FIN/ACK × 2)',
    shortcutTrick: 'Flow Control = Receiver’s buffer (Sliding Window). Congestion Control = Network’s capacity (Slow Start, AIMD). UDP is connectionless & faster (DNS, Video, VoIP).',
    interviewExample: 'Why does TCP use a 3-way handshake instead of 2-way?',
    commonTrap: 'Confusing Flow Control (sender vs receiver) with Congestion Control (sender vs network).',
  },
  {
    id: 'cn-http',
    subject: 'cn',
    title: 'HTTP/HTTPS, DNS, REST Status Codes',
    examWeight: 'High',
    keyRule: '200 OK | 201 Created | 301 Redirect | 400 Bad Req | 401 Unauth | 403 Forbidden | 404 Not Found | 500 Server Error',
    shortcutTrick: '401 = Who are you? (Unauthenticated). 403 = I know who you are, but no permission! (Unauthorized/Forbidden). HTTPS = HTTP + TLS (Asymmetric handshake → Symmetric data encryption).',
    interviewExample: 'Difference between 401 and 403 HTTP status codes?',
    commonTrap: 'Thinking HTTPS uses asymmetric encryption for the entire payload (too slow — it only uses it for key exchange!).',
  },

  // OOPs
  {
    id: 'oops-pillars',
    subject: 'oops',
    title: '4 Pillars: Encapsulation, Abstraction, Inheritance, Polymorphism',
    examWeight: 'High',
    keyRule: 'Compile-Time Poly = Overloading | Run-Time Poly = Overriding (Dynamic Dispatch / vtable)',
    shortcutTrick: 'Encapsulation = Hiding DATA (private fields + getters). Abstraction = Hiding IMPLEMENTATION COMPLEXITY (interfaces / abstract classes).',
    interviewExample: 'Can you override a static or private method in Java/C++?',
    commonTrap: 'Confusing Method Overloading (same name, different params, compile-time) with Overriding (same signature in subclass, runtime).',
  },
  {
    id: 'oops-solid',
    subject: 'oops',
    title: 'SOLID Principles & Diamond Problem',
    examWeight: 'Medium',
    keyRule: 'S: Single Resp | O: Open-Closed | L: Liskov Sub | I: Interface Seg | D: Dependency Inversion',
    shortcutTrick: 'Diamond Problem (multiple inheritance ambiguity) is solved via Virtual Inheritance in C++ and Interfaces in Java.',
    interviewExample: 'What does Open-Closed Principle state?',
    commonTrap: 'Thinking Open-Closed means editing existing tested code instead of extending via interfaces/subclasses.',
  },

  // SQL
  {
    id: 'sql-order',
    subject: 'sql',
    title: 'SQL Execution Order: WHERE vs HAVING',
    examWeight: 'High',
    keyRule: 'FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT',
    shortcutTrick: 'WHERE filters individual ROWS BEFORE grouping (cannot use SUM/COUNT). HAVING filters GROUPS AFTER GROUP BY.',
    interviewExample: 'Why can’t you use an alias defined in SELECT inside WHERE?',
    commonTrap: 'Using aggregate functions like COUNT(*) inside a WHERE clause.',
  },
  {
    id: 'sql-joins',
    subject: 'sql',
    title: 'JOINs, Window Functions & Nth Highest Salary',
    examWeight: 'High',
    keyRule: 'RANK: 1,1,3 (skips) | DENSE_RANK: 1,1,2 (no skip) | ROW_NUMBER: 1,2,3 (unique)',
    shortcutTrick: 'For 2nd/Nth highest salary with ties handled cleanly, ALWAYS use DENSE_RANK() OVER (ORDER BY salary DESC).',
    interviewExample: 'Difference between DELETE, TRUNCATE, and DROP?',
    commonTrap: 'Using RANK() instead of DENSE_RANK() when duplicate salaries exist.',
  },
]

export const CS_QUESTIONS: CsQuestion[] = [
  // OS
  {
    id: 'cs-os-1',
    subject: 'os',
    topic: 'Deadlock',
    difficulty: 'easy',
    question: 'Which of the following is NOT one of the four Coffman conditions required for a deadlock?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'],
    correctIndex: 2,
    explanation: 'The 4 Coffman conditions are Mutual Exclusion, Hold and Wait, NO Preemption, and Circular Wait. Allowing Preemption actually prevents deadlock.',
  },
  {
    id: 'cs-os-2',
    subject: 'os',
    topic: 'CPU Scheduling',
    difficulty: 'intermediate',
    question: 'Which CPU scheduling algorithm is provably optimal for minimizing average waiting time (when burst times are known)?',
    options: ['First-Come First-Served (FCFS)', 'Shortest Job First (SJF / SRTF)', 'Round Robin', 'Multilevel Queue'],
    correctIndex: 1,
    explanation: 'SJF (non-preemptive) and SRTF (preemptive) always execute the shortest remaining job first. This minimizes the waiting time experienced by all subsequent processes.',
  },
  {
    id: 'cs-os-3',
    subject: 'os',
    topic: 'Virtual Memory & Paging',
    difficulty: 'hard',
    question: 'Which page replacement algorithm can suffer from Belady’s Anomaly (more frames causing MORE page faults)?',
    options: ['LRU (Least Recently Used)', 'Optimal Page Replacement', 'FIFO (First-In First-Out)', 'LFU with Aging'],
    correctIndex: 2,
    explanation: 'Only non-stack algorithms like FIFO suffer from Belady’s Anomaly. LRU and Optimal satisfy the inclusion property (stack algorithms), so adding frames never increases faults.',
  },
  {
    id: 'cs-os-4',
    subject: 'os',
    topic: 'Threads & Processes',
    difficulty: 'easy',
    question: 'Which memory segment is PRIVATE to each thread within the same process (NOT shared with sibling threads)?',
    options: ['Heap memory', 'Global / Static Data', 'Call Stack & CPU Registers', 'Code (Text) segment'],
    correctIndex: 2,
    explanation: 'Threads inside the same process share Code, Data, Heap, and Open Files. Each thread maintains its own Call Stack, Program Counter, and Registers to track independent execution.',
  },
  {
    id: 'cs-os-5',
    subject: 'os',
    topic: 'Memory Calculation (TLB)',
    difficulty: 'complex',
    question: 'A system has a TLB hit ratio of 80%, TLB access time = 10 ns, and Main Memory access time = 100 ns. What is the Effective Memory Access Time (EMAT)?',
    options: ['110 ns', '130 ns', '150 ns', '180 ns'],
    correctIndex: 1,
    explanation: 'EMAT = h(TLB + Mem) + (1 - h)(TLB + 2·Mem). Hit part: 0.8 × (10 + 100) = 88 ns. Miss part: 0.2 × (10 + 200) = 42 ns. Total EMAT = 88 + 42 = 130 ns.',
  },

  // DBMS
  {
    id: 'cs-dbms-1',
    subject: 'dbms',
    topic: 'Normalization',
    difficulty: 'intermediate',
    question: 'A relation is in 2NF if it is in 1NF and has NO:',
    options: ['Transitive dependencies', 'Partial dependencies of non-prime attributes on a candidate key', 'Multivalued dependencies', 'Foreign keys'],
    correctIndex: 1,
    explanation: '1NF ensures atomic values. 2NF eliminates partial dependencies (a non-prime attribute depending on only part of a composite candidate key). 3NF eliminates transitive dependencies.',
  },
  {
    id: 'cs-dbms-2',
    subject: 'dbms',
    topic: 'Transactions & Isolation',
    difficulty: 'hard',
    question: 'Which SQL isolation level prevents Dirty Reads AND Non-Repeatable Reads, but may still allow Phantom Reads (in standard SQL-92)?',
    options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
    correctIndex: 2,
    explanation: 'Read Committed prevents Dirty Reads. Repeatable Read prevents both Dirty Reads and Non-Repeatable Reads. Only Serializable prevents Phantom Reads in strict SQL-92.',
  },
  {
    id: 'cs-dbms-3',
    subject: 'dbms',
    topic: 'Indexing (B+ Trees)',
    difficulty: 'intermediate',
    question: 'Why do relational databases use B+ Trees instead of Hash Indexes as the default index structure?',
    options: [
      'Hash indexes cannot do O(1) equality lookups',
      'B+ Trees support efficient range queries (BETWEEN, >, ORDER BY) via linked leaf nodes',
      'B+ Trees use zero disk space',
      'Hash indexes do not support primary keys',
    ],
    correctIndex: 1,
    explanation: 'Hash indexes only support exact equality (=) lookups. B+ Trees store keys in sorted order with doubly-linked leaf nodes, enabling fast range scans and sorted retrieval.',
  },
  {
    id: 'cs-dbms-4',
    subject: 'dbms',
    topic: 'BCNF vs 3NF',
    difficulty: 'complex',
    question: 'Which statement about 3NF and BCNF decomposition is ALWAYS true?',
    options: [
      'BCNF always guarantees both lossless join and dependency preservation',
      '3NF always guarantees both lossless join and dependency preservation',
      'Neither 3NF nor BCNF guarantees lossless join',
      'Every 3NF relation is automatically in BCNF',
    ],
    correctIndex: 1,
    explanation: '3NF decomposition ALWAYS guarantees both Lossless Join AND Dependency Preservation. BCNF always guarantees Lossless Join, but sometimes cannot preserve all functional dependencies.',
  },

  // Computer Networks
  {
    id: 'cs-cn-1',
    subject: 'cn',
    topic: 'OSI Model',
    difficulty: 'easy',
    question: 'At which layer of the OSI model does a Network Router primarily operate?',
    options: ['Layer 1 — Physical', 'Layer 2 — Data Link', 'Layer 3 — Network', 'Layer 4 — Transport'],
    correctIndex: 2,
    explanation: 'Routers forward IP packets across networks at Layer 3 (Network Layer). Switches operate at Layer 2 (MAC frames), and Hubs operate at Layer 1 (bits).',
  },
  {
    id: 'cs-cn-2',
    subject: 'cn',
    topic: 'HTTP Status Codes',
    difficulty: 'easy',
    question: 'A user is logged in with a valid JWT token, but tries to access an Admin-only endpoint. Which HTTP status code should the server return?',
    options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
    correctIndex: 2,
    explanation: '401 means Unauthenticated (missing/invalid login). 403 Forbidden means the server knows who you are, but you lack permission for that resource.',
  },
  {
    id: 'cs-cn-3',
    subject: 'cn',
    topic: 'TCP vs UDP',
    difficulty: 'intermediate',
    question: 'During a TCP connection establishment (3-way handshake), what is the exact sequence of flags exchanged?',
    options: ['SYN → ACK → FIN', 'SYN → SYN-ACK → ACK', 'ACK → SYN → SYN-ACK', 'FIN → ACK → SYN'],
    correctIndex: 1,
    explanation: 'Client sends SYN (with initial sequence number). Server replies SYN-ACK. Client confirms with ACK, establishing a full-duplex reliable connection.',
  },
  {
    id: 'cs-cn-4',
    subject: 'cn',
    topic: 'HTTPS & TLS',
    difficulty: 'complex',
    question: 'How does HTTPS achieve both secure key exchange AND fast encrypted data transfer?',
    options: [
      'Uses Asymmetric encryption (RSA/ECDHE) for the entire HTTP payload',
      'Uses Symmetric encryption only without certificates',
      'Uses Asymmetric encryption during TLS handshake to agree on a shared Symmetric session key for data transfer',
      'Compresses data with Base64 encoding',
    ],
    correctIndex: 2,
    explanation: 'Asymmetric cryptography is slow, so TLS uses it ONLY during the handshake to authenticate the server and exchange a symmetric session key (AES-GCM) for fast bulk encryption.',
  },

  // OOPs
  {
    id: 'cs-oops-1',
    subject: 'oops',
    topic: 'Polymorphism',
    difficulty: 'easy',
    question: 'Method Overriding in OOP is an example of:',
    options: ['Compile-time Polymorphism', 'Run-time Polymorphism (Dynamic Dispatch)', 'Static Binding', 'Encapsulation'],
    correctIndex: 1,
    explanation: 'Method Overloading is resolved at compile time. Method Overriding is resolved at runtime based on the actual object type via dynamic dispatch (vtable).',
  },
  {
    id: 'cs-oops-2',
    subject: 'oops',
    topic: 'SOLID Principles',
    difficulty: 'intermediate',
    question: 'What does the "O" (Open-Closed Principle) in SOLID state?',
    options: [
      'Classes should be open for deletion and closed for creation',
      'Software entities should be open for extension, but closed for modification',
      'All variables must be public (open) and methods private (closed)',
      'Objects should close database connections automatically',
    ],
    correctIndex: 1,
    explanation: 'Open-Closed Principle means you should add new behavior by extending classes or implementing interfaces rather than modifying existing tested code.',
  },
  {
    id: 'cs-oops-3',
    subject: 'oops',
    topic: 'Abstraction vs Encapsulation',
    difficulty: 'hard',
    question: 'Which statement cleanly distinguishes Encapsulation from Abstraction?',
    options: [
      'Encapsulation hides internal data via access modifiers; Abstraction hides implementation complexity via interfaces/abstract classes',
      'They are exact synonyms with no difference',
      'Abstraction is only for C++; Encapsulation is only for Java',
      'Encapsulation removes inheritance from classes',
    ],
    correctIndex: 0,
    explanation: 'Encapsulation wraps data + methods together and restricts direct access (private fields). Abstraction exposes ONLY what an object does while hiding HOW it does it.',
  },

  // SQL
  {
    id: 'cs-sql-1',
    subject: 'sql',
    topic: 'SQL Execution Order',
    difficulty: 'intermediate',
    question: 'What is the correct logical execution order of clauses in a SQL SELECT query?',
    options: [
      'SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY',
      'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY',
      'WHERE → FROM → SELECT → GROUP BY → ORDER BY → HAVING',
      'FROM → SELECT → WHERE → HAVING → GROUP BY → ORDER BY',
    ],
    correctIndex: 1,
    explanation: 'SQL executes FROM/JOIN first, filters rows with WHERE, groups with GROUP BY, filters groups with HAVING, projects columns in SELECT, and finally sorts with ORDER BY.',
  },
  {
    id: 'cs-sql-2',
    subject: 'sql',
    topic: 'Window Functions',
    difficulty: 'hard',
    question: 'Given salaries [100, 100, 80, 60], what rank does salary 80 receive from RANK() vs DENSE_RANK()?',
    options: ['RANK = 2, DENSE_RANK = 2', 'RANK = 3, DENSE_RANK = 2', 'RANK = 2, DENSE_RANK = 3', 'RANK = 3, DENSE_RANK = 3'],
    correctIndex: 1,
    explanation: 'RANK() skips numbers after ties: 100→1, 100→1, 80→3. DENSE_RANK() does NOT skip: 100→1, 100→1, 80→2. Always use DENSE_RANK() for Nth highest salary.',
  },
  {
    id: 'cs-sql-3',
    subject: 'sql',
    topic: 'DELETE vs TRUNCATE vs DROP',
    difficulty: 'easy',
    question: 'Which SQL command removes ALL rows from a table very quickly (DDL), resets identity counters, and cannot use a WHERE clause?',
    options: ['DELETE', 'TRUNCATE', 'DROP', 'REMOVE'],
    correctIndex: 1,
    explanation: 'DELETE is DML (row-by-row, supports WHERE). TRUNCATE is DDL (deallocates data pages, no WHERE, keeps table structure). DROP removes the entire table schema + data.',
  },
]

export function pickRandomCsQuestion(
  subject: 'all' | CsSubjectId,
  difficulty: 'easy' | 'intermediate' | 'hard' | 'complex',
  excludeId?: string
): CsQuestion {
  let pool = subject === 'all' ? CS_QUESTIONS : CS_QUESTIONS.filter((q) => q.subject === subject)
  const diffPool = pool.filter((q) => q.difficulty === difficulty)
  if (diffPool.length > 0) pool = diffPool
  const nonDup = pool.filter((q) => q.id !== excludeId)
  const finalPool = nonDup.length > 0 ? nonDup : pool
  return finalPool[Math.floor(Math.random() * finalPool.length)]
}

export function generateCsMockTest(
  subject: 'all' | CsSubjectId,
  difficulty: 'easy' | 'intermediate' | 'hard' | 'complex',
  count: number
): CsQuestion[] {
  const base = subject === 'all' ? CS_QUESTIONS : CS_QUESTIONS.filter((q) => q.subject === subject)
  const shuffled = [...base].sort(() => Math.random() - 0.5)
  const out: CsQuestion[] = []
  for (let i = 0; i < count; i++) {
    const q = shuffled[i % shuffled.length]
    out.push({ ...q, id: `${q.id}-mock-${Date.now()}-${i}` })
  }
  return out
}
