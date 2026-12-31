// Each row supplies a concept, its definition, an applied case and a teaching note.
// Keep row order stable. New rows are append-only within a block.
topics[6]='System Design · Solutions Architect'
topics.push('Basic Networking','Offensive Security','Defensive Security')
const levels=['Foundations','Core skills','Application','Advanced','Architecture & trade-offs']
const syllabus={}
const prefixes=['java','node','python','spring','sql','dsa','design','network','offense','defense']
function register(topic,base,stage,source,modes){
 const rows=source.trim().split('\n').map(line=>line.split('~'))
 rows.forEach(([name,meaning,caseStudy,note],i)=>{
   const prompts=['Which concept fits this definition? '+meaning,'What best describes '+name+'?',caseStudy,'Which question is best answered by '+name+'?']
   modes.forEach((mode,index)=>{
     const id=prefixes[topic]+'.'+(base+mode*100+i),field=[0,1,0,2][mode]
     const pick=n=>rows[(i+n)%rows.length][field]
     const entry=[topic,prompts[mode],'',pick(0),pick(1+mode%2),pick(3+mode%2),name+' — '+meaning+'. '+note,id]
     bank.push(entry);bankById[id]=entry
     syllabus[id]={stage:Math.min(4,stage+Math.floor(i/5)),order:Math.floor(i/5)*100+index*5+i%5}
   })
 })
}
register(7,1000,0,`
IP address~A logical address used to deliver packets across networks~Which identifier might look like 192.0.2.15 on a laptop?~A device can have multiple addresses, and they can change.
Port~A number identifying a transport endpoint on a host~Which part of example.org:8443 is represented by 8443?~An address identifies where to send data. A port helps direct it to a service.
DNS~The system that resolves names into records such as addresses~Which service can translate a website name into an IPv4 address?~An A record carries an IPv4 address. Cached records can outlast a change.
Router~A device that forwards packets between IP networks~Which device carries home traffic from the local network to another network?~The default gateway is the next hop for destinations without a more specific route.
Switch~A device that normally forwards local Ethernet frames using MAC addresses~What connects wired devices on the same LAN using a table of link-layer addresses?~A basic switch learns source addresses and uses them to forward frames.
TCP~An ordered reliable byte stream~Which transport lets a reader receive bytes in order despite packet loss?~Retransmission can delay later bytes. Applications still need message boundaries.
UDP~A datagram transport with no built-in delivery guarantee~Which transport lets a voice application discard late packets without waiting for retransmission by the transport?~The application decides how to handle missing datagrams.
DHCP~Automatic assignment of network settings using leases~Which service supplies an address and default gateway when a laptop joins a LAN?~Lease renewal lets addresses be reused over time.
Subnet prefix~The leading address bits shared within a network block~What does the /24 in an IPv4 network block specify?~The other eight bits give 256 total addresses in the block.
NAT~Translation of addresses at a network boundary~What lets many private IPv4 devices share one public address using port mappings?~Return traffic needs the right mapping.
HTTP~A request and response protocol with methods and status codes~Where do GET and a 404 response belong?~The method expresses intent and the status describes the result.
TLS~A protocol for protecting data in transit and authenticating endpoints~Which layer normally provides the secure channel for HTTPS?~The server certificate is checked against the requested name.
ARP~Mapping a local IPv4 address to a link-layer address~Which protocol can find the MAC address of the IPv4 default gateway on Ethernet?~For a remote target the sender needs its next hop’s address.
VLAN~Logical separation of a switched network into broadcast domains~What separates staff and guest Ethernet broadcasts on shared switches?~Routing policy controls traffic between the resulting networks.
MTU~The largest network packet a link carries without fragmentation~Which link property may need adjustment when tunnel headers leave less room for data?~Encapsulation consumes part of the packet budget.
Longest prefix match~Selection of the most specific matching route~Why does a matching /24 route take precedence over a /16?~More matching leading bits indicate a narrower destination block.
Flow control~Protection of a slow receiver from an overly fast sender~What does a TCP receive window shrinking to zero signal?~The receiver can limit outstanding data to its buffer capacity.
Congestion control~Adjustment of sending rate to available network capacity~What reduces a sender’s load when the path shows signs of congestion?~A fast receiver can still sit behind a congested path.
Round-trip time~Elapsed time for a request signal and its reply~What latency measure covers the outward and return path together?~Sequential exchanges multiply this delay.
Bandwidth-delay product~The volume of data needed in flight to fill a path~What estimates the window needed to saturate a fast long-distance link?~Multiply bottleneck rate by round-trip time using consistent units.
Anycast~Advertising the same service address from multiple locations~What lets routing policy choose between sites advertising one destination IP?~Routing proximity need not equal geographic distance.
Split-horizon DNS~Different name answers for different resolver contexts~What can return a private address internally and a public address externally for the same name?~Check which resolver the client actually uses.
Layer 7 balancing~Routing based on application-level request properties~What can route /images and /checkout to separate services on a shared domain?~Encrypted requests need to be readable at the routing point.
Connection draining~Stopping new assignments while existing requests finish~How can a load balancer retire a backend without cutting off its active requests?~A deadline bounds how long retirement can take.
Path diversity~Using independent routes to reduce correlated failures~Which design avoids two redundant circuits sharing the same physical conduit?~Verify physical dependencies as well as logical paths.`,[0,1,2,3])
register(8,1000,0,`
Authorization~Explicit permission from an authorized owner for an assessment~What must be obtained before starting an assessment of an organization’s systems?~Being able to access a system does not confer permission to test it.
Scope~The agreed list of included and excluded assets and activities~Which document section answers whether a newly acquired subsidiary is included?~Pause and clarify ambiguous boundaries.
Rules of engagement~An agreement covering timing, contacts and permitted conduct~Where should the owner specify allowed hours and escalation procedures?~Both teams should know who can halt the exercise.
Stop condition~An agreed event requiring assessment work to pause~What is a pre-agreed instruction to halt if service quality declines?~Notify the designated owner and wait for clearance.
Evidence minimization~Collecting only what is necessary to support a finding~What principle favors a redacted example over a full customer record?~Limit access and retention for evidence as well.
Asset~Something valuable that an organization wants to protect~What role does a company’s payroll data play in a risk review?~Value depends on the business process.
Threat~A circumstance that could cause harm~What term describes the possibility of unauthorized disclosure?~Separate a potential event from its consequences.
Control~A safeguard designed to reduce risk~What is a mandatory approval step for payments an example of?~The existence of a safeguard alone does not demonstrate effectiveness.
Impact~The consequence if an undesirable event occurs~Which risk dimension includes lost revenue during an outage?~Describe harm in business terms.
Likelihood~The estimated chance of an event occurring~What risk dimension changes when an event becomes more probable?~Document uncertainties behind the estimate.
Threat model~A representation of potential harms, assets and safeguards~What design artifact organizes the ways a proposed process might fail and the safeguards available?~Review it when dependencies or business flows change.
Trust boundary~A transition between different levels of trust or authority~What separates user-controlled input from a privileged internal service in a diagram?~Assumptions need review when information crosses the boundary.
Abuse case~A description of an unwanted use of a feature~What describes the undesirable outcome of a rewards program issuing duplicate credits?~Pair each unwanted outcome with an expected business safeguard.
Assumption register~A list of unverified premises behind an assessment~Where should an unconfirmed claim about third-party oversight be recorded?~Give each premise an owner and review date.
Tabletop exercise~A discussion-based simulation of a hypothetical incident~What lets participants rehearse decisions without interacting with live systems?~Use fictional events and record decision gaps.
False positive~A reported problem that is absent on review~What describes a finding disproved by authoritative evidence?~Record why it was closed so the conclusion can be reviewed.
False negative~An actual problem missed by an assessment~What describes a known issue omitted from an assessment that was intended to cover it?~Absence of findings provides limited assurance.
Residual risk~Exposure remaining after safeguards are considered~What should a business owner evaluate after a mitigation is implemented?~Remaining exposure may require more work or explicit acceptance.
Compensating control~An alternative safeguard used when a preferred control is unavailable~What is a temporary independent approval while automated enforcement is being built?~Check that it addresses the same objective.
Evidence confidence~Strength of support for a conclusion~Which rating can be low even if the potential consequence is severe?~Separate uncertainty from business severity.
Executive summary~A concise account of business exposure and decisions needed~What part of a report should help a board prioritize funding?~Summarize the decision and its consequences without unnecessary technical detail.
Remediation owner~The accountable party responsible for correcting an issue~Who should track a corrective action to its due date?~Assign named responsibility and acceptance criteria.
Retest~An authorized follow-up assessment of a previous finding~What checks whether an agreed correction achieved its intended result?~Record the updated evidence and remaining limitations.
Risk acceptance~A documented decision by the accountable authority to tolerate exposure~What formal decision allows a known residual risk to remain until a review date?~The assessor advises while the business owner decides.
Coverage limitation~A restriction on what can be concluded from an assessment~What should a report disclose when a critical third-party process was excluded?~Avoid extending conclusions beyond the agreed scope.`,[0,1,2,3])
register(9,1000,0,`
Confidentiality~Keeping information available only to authorized parties~Which property is lost when private records are made public?~Restricting access limits disclosure.
Integrity~Protecting information from improper changes~Which property suffers if invoice amounts change without approval?~Validation and independent review help preserve accuracy.
Availability~Keeping services usable when needed~What property is affected by a prolonged outage?~Redundancy and recovery plans help maintain service.
Authentication~Verifying a claimed identity~What step establishes who is signing in?~Identity checks precede decisions about permissions.
Access control~Enforcing which actions an identity may perform~What prevents a viewer from editing a document after login?~Enforce permissions where the action is performed.
Least privilege~Granting only the permissions required for a task~What principle gives a reporting job read-only access?~Review permissions when responsibilities change.
Separation of duties~Requiring different people for conflicting responsibilities~What principle keeps the person requesting a payment from approving it?~Independent approval limits unilateral actions.
Asset inventory~A maintained record of systems and their owners~What helps identify which teams must receive a software update notice?~Include version information and ownership.
Patch management~Planning, applying and verifying software fixes~What practice stages an update on a subset of systems before wider rollout?~Include compatibility checks and a recovery plan.
Data classification~Assigning handling categories based on sensitivity~What process labels a dataset as public or restricted?~Labels guide access, retention and sharing.
Audit trail~A record of who did what and when~What can establish which administrator approved a policy change?~Protect the records and synchronize time sources.
Baseline~A reference describing expected activity~What helps distinguish an ordinary monthly traffic peak from an unusual event?~Include seasonality in the reference.
Triage~Prioritizing alerts by credibility, urgency and impact~What helps a response team decide which of many alerts to investigate first?~Consider the business value of affected services.
Containment~Limiting the spread or immediate impact of an incident~What phase includes authorized isolation of an affected device?~Preserve evidence and coordinate disruption with owners.
Recovery~Returning affected services to a verified working state~What phase includes restoring a known-good copy and validating service health?~Monitor for recurrence after restoration.
Recovery point objective~Maximum tolerable loss of recent data measured in time~Which target says no more than fifteen minutes of records may be lost?~Check actual recoverable data against the target.
Recovery time objective~Target time for restoring a service after disruption~Which objective sets a two-hour deadline for bringing payroll back online?~Include the time needed to verify restored data.
Immutable backup~A backup protected against modification during a retention period~What protects a retained copy from premature alteration?~Test restorability separately.
Restore drill~A rehearsal of restoring data and validating the result~What shows that archived records can actually be brought back into use?~Measure time and compare restored content against expectations.
Chain of custody~A record of evidence handling and transfers~What documents who received incident evidence and when?~Record every transfer and its purpose.
Defense in depth~Several independent safeguards protecting one objective~What design combines restricted permissions, monitoring and recovery capabilities?~Review shared dependencies that could defeat multiple layers.
Zero trust~Explicit access decisions without implicit trust based solely on network location~Which model evaluates identity and device context even on an office network?~Reassess access as context changes.
Control effectiveness~Evidence that a safeguard achieves its intended outcome~What does a successful quarterly access review measure when it confirms excess grants were removed?~Measure outcomes alongside completion rates.
Shared responsibility~Allocation of security duties between customer and provider~What clarifies who manages operating system patches for a hosted service?~Responsibilities vary with service type and contract.
Blameless retrospective~A review that identifies contributing conditions and improvements~What meeting turns an incident timeline into owned preventive actions without personal blame?~Track each action to completion.`,[0,1,2,3])
const paths=[
`Variable~A named place to hold a value~What is count in int count = 3?~The declared type determines which values can be assigned.
String~A Java type for text~Which type represents "Hello"?~Double quotes delimit a string literal.
Boolean expression~An expression that evaluates to true or false~What does age >= 18 represent?~An if statement uses this result to choose a branch.
Loop~A control structure for repeated work~What lets you visit each item in a list?~A for loop can bind each element in turn.
Method~A callable block of behavior in a class~What can you define once and call repeatedly with different arguments?~A method can accept parameters and return a result.
Bounded executor~A worker pool with a limited waiting queue~Which design stops a burst of tasks from creating an unbounded queue?~Choose an explicit rejection policy and monitor queue delay.
Defensive copy~An independent copy at an ownership boundary~What prevents a caller from changing the structure of an internal list through a returned reference?~A shallow copy can still share mutable elements.
Atomic map update~A single indivisible operation on a key~Which approach avoids lost increments from separate get and put calls on ConcurrentHashMap?~Use merge with an addition function for that key.
Resource ordering~Consistent acquisition order across threads~What avoids circular waits when two account locks are required?~Order by a stable unique key and follow it in every path.
Safe publication~Making initialized state visible across threads with a happens-before relationship~What does handing a fully constructed object to a reader through a volatile reference provide?~Later mutations still need coordination.`,
`Runtime~An environment that executes JavaScript outside the browser~What role does Node.js play for a server program?~It provides APIs for files and networking.
Module~A reusable unit of code with exports~What lets another file import an exported function?~A module defines an interface for other code.
Callback~A function supplied for another function to invoke~What is the function passed into setTimeout called?~It can run after the current work finishes.
Promise~An object representing eventual success or failure~What does an async JavaScript function return?~Await lets the enclosing async function pause until settlement.
Event loop~The mechanism that coordinates ready callbacks~What handles ready timer callbacks when synchronous JavaScript finishes?~Long synchronous operations delay other callbacks.
Backpressure~Slowing production to match a slower consumer~What prevents a fast file reader from overwhelming a network writer?~Use a pipeline that respects the writable buffer.
Graceful shutdown~Stopping intake and allowing active work to finish within a deadline~How can a server avoid dropping active requests during deployment?~Close listeners, drain active work and release resources.
Worker pool~Reusable threads for parallel computation~What avoids creating a new thread for every CPU-intensive task?~Bound parallelism and measure message transfer costs.
Cancellation signal~An explicit notification to stop cooperating work~What should be propagated to an upstream fetch when a client disconnects?~An AbortSignal lets supported operations stop early.
Async context propagation~Carrying request-local metadata across asynchronous calls~How can logging preserve a correlation ID across nested callbacks without a global mutable ID?~AsyncLocalStorage associates values with an asynchronous execution context.`,
`Assignment~Binding a name to a value~What does total = 5 do?~Python names refer to objects.
List~An ordered mutable collection~What does [3, 4] create?~Positions start at zero.
Dictionary~A collection mapping keys to values~Which structure associates a username with a score?~Look up a value by its key.
For loop~A statement that visits items in an iterable~What repeats print(item) once per element in a sequence?~Each iteration binds the next item.
Function~Reusable behavior defined with def~What can accept parameters and return a result in Python?~Calling it executes its body.
Generator pipeline~Incremental transformation of values on demand~What lets a parser handle a file larger than memory without building a list?~Keep each stage lazy and avoid collecting the final sequence.
Context manager~An object defining entry and exit behavior~What supports reliable cleanup even when a with block raises?~The exit method receives exception details.
Task group~A structured scope that waits for child tasks~Which asyncio abstraction cancels sibling tasks on an ordinary unhandled child error?~TaskGroup reports failures together after cleanup.
Process pool~A collection of separate interpreter processes~What can parallelize pure Python CPU work on multiple cores in standard GIL-enabled CPython?~Serialization overhead can outweigh the gain for small tasks.
Descriptor~An object implementing attribute access hooks~What protocol underlies property access on a Python class?~A descriptor can implement __get__ and optionally __set__.`,
`Bean~An object managed by the Spring container~What does a method annotated with @Bean normally supply?~The container manages its lifecycle.
Dependency injection~Supplying collaborators to an object from outside~What is happening when Spring supplies a repository through a service constructor?~Tests can supply a substitute implementation.
Controller~A component handling incoming web requests~Which layer maps an HTTP route to an application action?~Keep transport concerns close to this boundary.
Service~A component coordinating business behavior~Which layer usually coordinates a checkout use case?~It can combine several repositories in one operation.
Repository~An abstraction for accessing stored entities~Which component commonly exposes findById to a service?~Hide persistence details behind its interface.
Transactional outbox~Recording an event and a business update in the same database transaction~How can an order survive a crash between saving it and publishing its event?~A relay delivers committed events and consumers handle duplicates.
Optimistic locking~Checking the entity version when writing~Which strategy detects a stale edit without holding a database lock during user input?~Handle a version conflict by reloading or reconciling changes.
Fetch join~Loading a related association in the same query~What can eliminate one extra select per order when loading its customer?~Measure result size before fetching collections this way.
Readiness indicator~A signal that an instance can accept traffic~What should temporarily fail when a service cannot currently serve requests but restarting would not help?~A dependency outage should not automatically trigger a restart storm.
Transaction propagation~Rules for joining or creating a transaction at a method boundary~Which setting governs whether an audit operation commits independently of the calling transaction?~REQUIRES_NEW uses a separate transaction and may require another connection.`,
`Table~A named collection of rows with defined columns~What holds the records in SELECT * FROM orders?~A row can represent one order.
SELECT~The clause specifying output expressions~Which clause lists the columns to return?~Use explicit columns for a stable result shape.
WHERE~The clause filtering individual input rows~What filters orders to those placed yesterday before aggregation?~Only true conditions retain rows.
ORDER BY~The clause defining result order~What requests highest prices first?~Add a unique tie-breaker for deterministic results.
JOIN~An operation combining rows from related sources~What connects orders to customers using a shared key?~The match condition determines which pairs appear.
Keyset pagination~Continuing from the last ordered key~What avoids walking a large offset when listing later pages of an indexed feed?~Include a unique tie-breaker in the cursor.
Composite index~An index ordered on multiple columns~What supports equality on tenant and then a timestamp range in one B-tree?~Place the equality key before the range key for this access pattern.
Serializable isolation~An isolation level requiring an outcome equivalent to a serial ordering~What isolation level rules out write skew between concurrent transactions?~Applications must handle serialization failures by retrying the transaction.
Window function~Calculation over related rows without collapsing them~What produces a running total alongside each original transaction?~Specify an order and explicit frame for deterministic cumulative sums.
Conditional update~A write guarded by a predicate on the affected row~How can a single statement decrement stock only when sufficient quantity remains?~Check the affected row count and handle zero rows as a failed reservation.`,
`Array index~A position used to access an element~What does the 0 in nums[0] specify?~Python starts counting positions from zero.
Linear scan~Visiting elements one by one~How can you find a maximum in an unsorted list in one pass?~Track the largest value seen so far.
Stack~A last-in first-out collection~Which structure restores the most recent edit first?~Push adds and pop removes the newest entry.
Queue~A first-in first-out collection~Which structure serves arrivals in their original order?~Use deque for efficient removals from the front in Python.
Set~A collection of distinct values~What can track previously seen integers without storing duplicates?~Membership tests are expected constant time in a Python hash set.
Monotonic deque~A double-ended queue that maintains an ordered sequence of candidates~What computes every sliding maximum in linear total time?~Remove expired indices and discard weaker candidates at the back.
Union-find~A structure maintaining disjoint connected components~What supports repeated component merges and connectivity checks as undirected edges arrive?~Rank and path compression give near-constant amortized cost.
Topological ordering~A linear order respecting directed dependencies~How should build tasks be sequenced if each prerequisite must finish first?~A cycle makes a full ordering impossible.
Interval DP~Dynamic programming over contiguous subranges~Which technique minimizes the multiplication cost of a chain of matrices by considering split points?~Solve shorter ranges before longer ones.
Multi-source BFS~Breadth-first search seeded with several origins~What finds each cell’s distance to the nearest exit on an unweighted grid in one traversal?~Enqueue all exits at distance zero before expanding layers.`,
`Functional requirement~A capability the system must provide~What kind of requirement is letting customers cancel an order?~Describe the user action and observable outcome.
Quality attribute~A measurable expectation for how a system operates~What kind of requirement specifies that 99% of reads finish within 200 ms?~Define the workload and measurement window.
API contract~An agreement defining requests, responses and errors~What lets mobile and backend teams agree on the shape of an order request?~Include error behavior and compatibility rules.
Capacity estimate~A forecast of traffic, storage or compute needs~What converts expected daily users and actions into peak requests per second?~Document peak factors and test the estimate.
Architecture decision record~A short account of a design choice and its consequences~Where should the architect explain why a managed database was selected over a self-hosted one?~Include rejected options and when to revisit the choice.
Strangler migration~Incremental replacement of legacy capabilities behind a routing boundary~How can a team replace checkout independently while the existing catalog remains live?~Move one capability at a time and define rollback and data ownership.
Warm standby~A scaled-down working recovery environment~Which recovery model trades ongoing compute cost for faster recovery than rebuilding from backups?~Estimate scale-up time and test failover against the recovery objective.
Data residency~A constraint on where information is stored or processed~What drives region selection when customer records and backups must stay in one jurisdiction?~Include logs, replicas and support workflows in the design.
Total cost of ownership~A comparison including operating, transition and maintenance costs~How should an architect compare a managed service with a cheaper server requiring on-call staff?~Model staffing, egress, support and exit costs over the same period.
Bulkhead isolation~Partitioning resource pools to limit failure propagation~What prevents heavy analytics queries from consuming the entire checkout connection pool?~Independent limits trade some utilization for a smaller failure radius.`]
paths.forEach((path,t)=>{
 const lines=path.split('\n')
 register(t,1000,0,lines.slice(0,5).join('\n'),[0,2])
 register(t,2000,4,lines.slice(5).join('\n'),[2,3])
})
// Permanent question numbers, ordered by prerequisites within each subject.
// Do not shuffle new material. Due items are mixed back in only after introduction.
const routes=[
 ['92 13-17 20-23 10 1 19 90 100 40 42 24 26 11 25 31 9 4 2 27 33 5 44 47 95',
  '18 93-94 41 43 37-39 97 96 28-30 32 34-36 45 8 48 55-56 7 3 49-52 57-58 62-64 66-70 98',
  '46 53-54 12 59-61 87-89 91 65 6 71-86 99'],
 ['13-15 17-25 27 31-33 9 61-63 67-68 70-73 38 3 35 74-79 12 88 95',
  '16 26 28-30 34 6 64-66 69 1 2 4 10-11 36-37 39-41 44-50 57-60 7 80-84 94 96 100',
  '42-43 51-56 5 8 85-87 89-93 97-99 101'],
 ['12 40-45 3 14-16 5 13 32 23 29 31 33 20-22 1 8 9 46 17-19 28 37-39 60 76-79 93 98',
  '6 7 24-27 30 34-36 47-51 2 53-56 4 58-59 61 63 66-71 73-75 80-87 94-97 99-101',
  '52 11 57 62 64-65 10 72 88-92 102-103'],
 ['1 13-15 17 8 2 6 16 9 25-27 29 7 33 5 30-32 34 38 52-53 57 69 10',
  '11 28 18-24 35-37 12 39-42 54-56 58-59 4 46 49-50 67 70-77 79-81 83-84 86-90 92 95',
  '43-45 3 47-48 51 60-66 68 78 82 85 91 93-94 96-100'],
 ['10 13 18-20 4 8 21 14-16 2 36 1 51-55 9 28 3 11 29-32 5 47 68 84',
  '17 22-27 7 33-35 37-42 6 43 12 45 48 56-62 69 72-75 79 85-88 90-91 101-103',
  '44 46 49-50 63-67 70-71 76-78 80-83 89 92-100'],
 ['13-16 1 18 21-22 3 26-29 5 4 30 32-33 35 2 10 11 23-25 17',
  '19-20 31 34 36-37 39-44 46-51 9 59-61 7 63-66 54-56 8 67-71 6 72 91 93-94 84-85 12 100-101',
  '38 45 52-53 57-58 62 73-83 86-90 92 95-99'],
 ['13 1 14-18 12 19-21 28 6 10 3 11 31 65-67 84 88-92 98 100 105',
  '22-26 29-30 32-38 8-9 39 5 2 49-51 4 54 61-63 7 68-81 85-87 94-97 106-107',
  '27 40-48 52-53 55-60 64 82-83 93 99 101-104 108-109']
]
routes.forEach((groups,t)=>groups.forEach((group,index)=>{
 let order=0
 for(const range of group.split(' ')){
  const [first,last=first]=range.split('-').map(Number)
  for(let n=first;n<=last;n++){
   const id=prefixes[t]+'.'+String(n).padStart(2,'0')
   if(!bankById[id]||syllabus[id])throw Error('Check course map '+id)
   syllabus[id]={stage:index+1,order:order++}
  }
 }
}))
function lessonQueue(subject,cards,today){
 const list=bank.filter(q=>q[0]===subject).map(q=>q[7])
 const byPath=(a,b)=>syllabus[a].stage-syllabus[b].stage||syllabus[a].order-syllabus[b].order
 const ordered=list.sort(byPath)
 const next=ordered.find(k=>!cards[k]||cards[k].level===0)
 const stage=next?syllabus[next].stage:4
 const allowed=ordered.filter(k=>syllabus[k].stage<=stage)
 const fresh=allowed.filter(k=>!cards[k])
 const seen=allowed.filter(k=>cards[k]).sort((a,b)=>cards[a].due.localeCompare(cards[b].due)||cards[a].level-cards[b].level||byPath(a,b))
 const due=seen.filter(k=>cards[k].due<=today)
 const queue=[]
 // Keep two places for new material even when a large backlog is due.
 for(const id of [...due.slice(0,3),...fresh.slice(0,2),...due,...fresh,...seen]){
   if(!queue.includes(id))queue.push(id)
   if(queue.length===5)break
 }
 return queue
}
const primers=[
 'Java uses types to describe values. In int count = 3, int is the type, count is a variable, and 3 is its value. A String holds text. Conditions give true or false, loops repeat work, and methods group reusable steps.',
 'Node.js runs JavaScript outside a browser. Modules share code. A callback is a function you give to other code, and a promise represents a future result. The event loop coordinates ready callbacks.',
 'In Python, = gives a value a name. Lists store items in order and dictionaries associate keys with values. A for loop visits items, and def defines a reusable function.',
 'Spring manages objects called beans. A controller receives a web request, a service coordinates business decisions, and a repository accesses stored data. Spring can supply these dependencies through a constructor.',
 'A table stores rows of related values. SELECT chooses what to show, FROM names the source, JOIN connects related rows, WHERE filters them, and ORDER BY sorts the result.',
 'An index tells you where an item sits. A linear scan examines items in sequence. A stack removes the newest item first, a queue removes the oldest, and a set stores distinct values.',
 'Begin with what users need to do and how well the system must perform. Estimate demand, define the API contract, and record important choices with their alternatives and consequences.',
 'DNS turns a name into records such as IP addresses. IP addresses identify network destinations, ports direct traffic to services, switches move frames locally, and routers connect networks.',
 'Start with written permission, an explicit scope, rules of engagement and stop conditions. Agree what evidence is necessary and collect as little sensitive information as possible.',
 'Confidentiality protects against disclosure, integrity protects against improper changes, and availability keeps services usable. Authentication verifies identity. Access control decides what that identity can do.'
]
const challenges=[
 ['A Java checkout service keeps inventory in memory on three instances. Two buyers can claim the final unit. Design a fix and describe a concurrency test.','A JVM lock only coordinates one process. Use an authoritative conditional write, verify the affected row count, and deduplicate retries. Race two instances and assert one sale and nonnegative inventory.'],
 ['An upload endpoint accepts 2 GB files. Memory grows with every slow client. Explain how to bound memory and handle disconnects.','Stream with backpressure, cap concurrent uploads, propagate cancellation and clean partial files. Verify memory stays bounded when storage slows down.'],
 ['Process a 50 GB log on a laptop with 16 GB RAM. Report the most common error codes and explain what changes with millions of distinct keys.','Iterate lazily and count by key. Memory follows distinct keys. Spill partitions to disk for exact high-cardinality counts or state the error bounds of an approximation.'],
 ['An order commits, then the process crashes before publishing its event. Design a reliable Spring workflow.','Write the order and outbox row in one transaction. Retry publication, deduplicate consumers, and monitor the oldest pending event. Test crashes before and after broker acknowledgement.'],
 ['A feed has duplicate timestamps and new rows arriving during pagination. Write a stable cursor query and propose an index.','Use a deterministic pair such as created_at and id, compare both with the previous cursor, order both descending and limit the result. Index the same keys after equality filters. Specify snapshot semantics for mutable rows.'],
 ['In Python, find every maximum over windows of size k in a stream. Explain why discarding candidates is safe.','Keep decreasing values with their indices in a deque. Expire old indices and discard smaller trailing entries before appending. Each index enters and exits once, giving O(n) time and O(k) space.'],
 ['Design a checkout for 2,000 requests per second with regional data restrictions. A region may fail. Recovery must take under 15 minutes with at most one minute of lost data. Draw the request path and compare two recovery plans.','Clarify allowed replica locations and payment consistency. Separate stateless compute from durable orders. Compare warm standby and active-active cost, lag and write conflicts. Include idempotency, failover fencing, restoration drills and reconciliation. If no second region is permitted, negotiate the outage objective.'],
 ['A global site feels slow overseas even at low server CPU. Draw the network path and propose measurements before choosing a fix.','Separate DNS, connection setup, TLS, server time and transfer time by region. Compare reuse and edge caching against freshness requirements. Measure both median and tail latency.'],
 ['A client asks for assurance about a payment system but excludes the payment provider. Draft a scope statement and a conclusion with honest limitations.','Name the approving owner, included systems, prohibited activities, escalation contacts and evidence retention. State that provider controls remain unassessed. Assign owners and review dates for unresolved risk.'],
 ['A recovery drill restores yesterday’s backup in 30 minutes. The service allows one hour of downtime but only 10 minutes of lost data. Is this acceptable?','The measured restore time may fit the recovery time objective after validation. Yesterday’s backup alone fails the data loss objective. Propose more frequent recoverable copies or log replay and measure the actual restored point.']
]
// The final scenario is a normal graded card in each topic's spaced review.
const decisions=[
 ['Guard the decrement at the shared database and simulate concurrent buyers across instances','Lock a separate Java object on each server and test one server at a time','Read the count into each server cache and reconcile sales at midnight'],
 ['Stream with backpressure and cancel downstream work on disconnect','Buffer each upload fully and raise the request timeout','Start an unlimited number of pending writes per client'],
 ['Count codes in a single pass and partition to disk if distinct keys exceed memory','Sort every raw line in a Python list in RAM','Use a set of unique codes and discard all counts'],
 ['Commit the order and an outbox entry together, then publish with retries and deduplication','Publish before the transaction and assume the database will commit','Publish only in memory after commit without storing pending work'],
 ['Order by timestamp and unique ID and continue from the same pair','Use timestamp alone and exclude rows equal to the last timestamp','Order only by timestamp and use increasing offsets'],
 ['Keep a decreasing deque of candidates indexed by position','Maintain only the latest value and the current maximum','Sort a fresh copy of every window to achieve linear total time'],
 ['Check allowed replica locations and measure failover and replication lag against both objectives','Assume a nightly copy meets the one-minute recovery point','Choose the cheapest foreign replica before confirming location restrictions'],
 ['Compare regional name lookup, connection, TLS, server and transfer timings','Increase server CPU capacity based on aggregate response time alone','Cache all responses globally without checking freshness requirements'],
 ['State the exclusion explicitly and limit conclusions to assessed business processes','Assert provider coverage because checkout depends on it','Drop all scope limitations from the executive summary'],
 ['The time target may be feasible, but daily backups alone miss the data-loss target','Meeting the time target also proves the data-loss target','Only the time taken to copy files matters']
]
challenges.forEach(([task,guide],i)=>{
 const id=prefixes[i]+'.3000'
 const row=[i,task+' Which approach would you choose?','',...decisions[i],guide,id]
 bank.push(row);bankById[id]=row;syllabus[id]={stage:4,order:999}
})
