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

// Additional decks are opt-in. Topic IDs are stable across devices and restores.
topics.push('Music Theory','Mathematics','Morse Code','Astronomy','Electronics')
prefixes.push('music','math','morse','space','electronics')
primers.push(
 'Pitch describes how high or low a sound is. Rhythm is the pattern of sounds and rests. The beat is the steady pulse, tempo sets its speed, and dynamics describe loudness.',
 'Start with whole numbers. Multiply and divide before adding and subtracting. A fraction divides the top number by the bottom number. A percentage is a fraction out of 100.',
 'A dot lasts one unit and a dash lasts three. Leave one unit between signals within a letter, three between letters and seven between words. Start with E (.), T (-), I (..), A (.-) and N (-.).',
 'Gravity holds planets in orbit around stars. A moon orbits a planet or another small body. Rotation means spinning, while revolution means traveling around another object.',
 'Voltage is a difference in electrical potential. Current measures the flow of charge. Resistance opposes current. A closed circuit provides a continuous path for current.'
)
register(10,1000,0,`
Pitch~How high or low a sound seems~What changes when a ukulele string is tightened and sounds higher?~Increasing frequency raises this property.
Beat~The regular pulse underlying a piece~What are you tracking when you tap a steady pulse under an irregular rhythm?~Several sounds can occur during one pulse.
Tempo~The speed of the underlying pulse~What changes when a metronome goes from 60 to 80 BPM?~BPM counts beats per minute.
Rhythm~The arrangement of durations and silences in time~What changes if you rearrange short and long sounds while keeping the pulse steady?~A pattern can change without changing speed.
Dynamics~Variations in loudness~What are you controlling when you strum more softly at the same speed?~Volume and pitch are separate properties.
Semitone~The distance of one adjacent fret on a standard ukulele~What interval separates C and C sharp?~Twelve equal steps span an octave in equal temperament.
Whole tone~A distance of two semitones~What interval separates C and the D immediately above it?~Move two adjacent fret positions along one string.
Octave~An interval corresponding to a doubling of frequency~Which interval connects A at 220 Hz to A at 440 Hz?~The letter name repeats in a new register.
Rest~A notated duration of silence~Which symbol tells a player to remain silent for a measured duration?~Count through the silence to stay in time.
Time signature~A notation describing the meter of a measure~What is the name of the 3/4 marking at the beginning of a score?~In 3/4 each bar holds three quarter-note beats.
Major third~An interval of four semitones spelled across three letter names~What interval runs upward from C to E in the same octave?~Count the steps without counting the starting note.
Minor third~An interval of three semitones spelled across three letter names~What interval runs upward from C to E flat?~Lowering the upper note of a major third by a semitone makes this interval.
Perfect fifth~A seven-semitone interval spanning five letter names~What is the ascending interval from C to the nearest G?~This interval appears above the root in major and minor triads.
Major triad~A root, major third and perfect fifth~How would you classify the isolated chord C E G?~Its third is four semitones above the root.
Minor triad~A root, minor third and perfect fifth~How would you classify the isolated chord C E flat G?~The lowered third distinguishes it from the major chord on the same root.
Root position~A chord with its root in the bass~How is a C major triad arranged when C is the lowest pitch?~The order of higher voices does not affect the inversion.
First inversion~A chord with its third in the bass~What position is a C major triad in when E is lowest?~The bass note alone determines this inversion.
Second inversion~A chord with its fifth in the bass~What position is a C major triad in when G is lowest?~The chord still has C as its root.
Diminished triad~A triad built from two stacked minor thirds~How would you classify an isolated B D F chord?~Its fifth lies six semitones above the root.
Augmented triad~A triad built from two stacked major thirds~How would you classify an isolated C E G sharp chord?~Its fifth is raised a semitone from a perfect fifth.
Relative minor~A minor key sharing a key signature with a given major key~How is A minor related to C major?~They have different tonal centers.
Parallel minor~A minor key with the same tonic as a given major key~How is C minor related to C major?~Their tonal centers match while their key signatures differ.
Transposition~Moving all pitches by the same interval~What operation changes the key while preserving interval relationships?~Preserve distances rather than absolute pitches.
Syncopation~Emphasis on normally weak beats or subdivisions~What rhythmic effect comes from accenting offbeats while the meter stays fixed?~The underlying pulse continues.
Polyrhythm~Simultaneous contrasting rhythmic divisions of the same span~What describes three evenly spaced pulses against two over the same duration?~The cycles meet at their shared boundary.`,[0,1,2,3])
register(13,1000,0,`
Star~A luminous body like the Sun powered during its main sequence by nuclear fusion~What kind of object is the Sun?~Hydrogen fusion supplies the Sun’s energy.
Planet~A large rounded body like Earth orbiting a star and dominating its orbital neighborhood~How is Earth classified in the solar system?~Planets generally shine in visible light by reflection.
Natural satellite~A naturally occurring body orbiting a planet or smaller body~What is Earth’s Moon in relation to Earth?~Many planets have multiple moons.
Rotation~Spinning around an internal axis~What causes the daily alternation of daylight and darkness on Earth?~One solar day takes about 24 hours.
Revolution~One trip around another body~Which motion takes Earth about a year to complete around the Sun?~Axial tilt changes how sunlight falls during this trip.
Astronomical unit~A length close to the mean Earth–Sun distance~Which unit puts Earth roughly one unit from the Sun?~It is convenient for solar system distances.
Light-year~The distance light travels through vacuum in one year~Which length unit directly expresses a year of light travel?~It measures distance even though its name includes time.
Galaxy~A gravitationally bound system of stars, gas and other matter~What kind of system is the Milky Way?~Our solar system is just one small part of it.
Nebula~An interstellar cloud of gas or dust~What term describes the Orion cloud where new stars form?~Some glow and others block background light.
Asteroid~A small rocky or metallic solar system body orbiting the Sun~What type of object is Vesta in the belt between Mars and Jupiter?~Many have irregular shapes.
Solar eclipse~The Moon passing between an observer on Earth and the Sun and obscuring it~What event can cast the Moon’s shadow on Earth?~It requires alignment at new moon.
Lunar eclipse~The Moon passing through Earth’s shadow~What event may turn the full Moon reddish as it crosses our planet’s shadow?~Earth’s atmosphere bends some sunlight into the shadow.
Parallax~An apparent positional shift caused by changing viewpoint~What effect lets us estimate nearby stellar distances from observations six months apart?~Closer stars show larger angular shifts.
Transit~The passage of a smaller body across the visible face of a larger one~What is Venus crossing the visible disk of the Sun called?~A similar alignment can reveal an exoplanet through a dip in brightness.
Axial tilt~The inclination of a planet’s spin axis from the perpendicular to its orbital plane~What primarily explains opposite seasons in Earth’s two hemispheres?~It changes daylight length and the angle of sunlight.
Perihelion~The point in a solar orbit nearest the Sun~Where does a comet in an elliptical solar orbit move fastest?~A body speeds up as it approaches the Sun.
Aphelion~The point in a solar orbit farthest from the Sun~Where is the Sun’s apparent diameter smallest along Earth’s orbit?~Greater distance reduces apparent size.
Eccentricity~A measure of how far an orbit departs from circular shape~What orbital parameter is zero for a circle?~A bound ellipse has a value below one.
Inclination~An orbital plane’s angle relative to a reference plane~What orbital parameter distinguishes an equatorial orbit from a polar one?~The reference plane must be specified.
Escape speed~Minimum initial speed to escape a body’s gravity without further propulsion in an ideal two-body model~What speed threshold corresponds to zero total orbital energy?~It decreases with increasing distance from the body.
White dwarf~A compact stellar remnant supported by electron degeneracy pressure~What remnant is the Sun expected to leave after shedding its outer layers?~It cools slowly after fusion ends.
Neutron star~An extremely dense stellar remnant composed largely of neutrons~What kind of compact star can appear as a radio pulsar?~Rotation can sweep a narrow beam across Earth.
Event horizon~A boundary beyond which outward signals cannot escape to distant observers~What marks the point of no return around a black hole?~It is a causal boundary rather than a solid surface.
Gravitational lensing~Bending of light paths by mass and spacetime curvature~What effect can make multiple images of one background galaxy?~The distortion can reveal otherwise invisible mass.
Cosmological redshift~Stretching of light wavelengths due to cosmic expansion~What effect moves distant galaxy spectral lines to longer wavelengths as the universe expands?~Compare observed wavelengths with laboratory values.`,[0,1,2,3])
register(14,1000,0,`
Voltage~Electric potential difference measured in volts~What does a voltmeter measure between two points?~Each volt is one joule per coulomb.
Current~Rate of flow of electric charge~What quantity is measured in amperes?~One ampere is one coulomb per second.
Resistance~Opposition to current measured in ohms~What property of an ideal resistor equals voltage divided by current?~At fixed voltage, increasing this quantity reduces current.
Closed circuit~A continuous conducting path around a loop~What circuit condition lets a simple battery and lamp conduct through a complete path?~Opening a switch breaks the path.
Power~The rate at which energy is transferred~What electrical quantity is expressed in watts?~For steady DC multiply voltage by current.
Resistor~A passive component that provides a chosen resistance~Which component is commonly placed in series with a small LED to limit current?~The voltage across it sets its current through Ohm’s law.
Capacitor~A component storing energy in an electric field~Which part can briefly supply charge during a sudden demand near a microcontroller?~An ideal capacitor resists sudden changes of voltage.
Inductor~A component storing energy in a magnetic field~What component opposes a sudden change in current through its winding?~Changing current induces a voltage.
Diode~A device that conducts much more readily in one direction~Which two-terminal device is commonly used for rectification?~Forward conduction differs from reverse behavior.
Transistor~A semiconductor device used as a controlled switch or amplifier~Which device lets a small control signal govern a larger load current?~Select its type and ratings for the application.
Series circuit~An arrangement with one shared path for current~What arrangement makes the same current pass through two successive resistors?~Series resistances add.
Parallel circuit~An arrangement with branches across the same pair of nodes~What arrangement gives two resistors the same voltage across them?~Branch currents add at a junction.
Voltage divider~A circuit taking an output from a point between series impedances~What simple resistor network halves an unloaded DC voltage using equal resistances?~A connected load can alter the output ratio.
Pull-up resistor~A weak connection to the positive logic supply~What gives an open switch input a default high state?~A closed switch to ground can override it.
Pull-down resistor~A weak connection to the ground reference~What keeps a disconnected digital input at a defined low state?~It helps prevent a floating input.
GPIO~A programmable general-purpose digital pin~What microcontroller feature can read a button or drive a logic signal?~Software configures its direction and mode.
ADC~Conversion of analog voltage to a digital number~What peripheral lets a microcontroller sample a potentiometer voltage?~Resolution and reference voltage determine ideal step size.
PWM~Periodic switching with a variable fraction of on time~What technique dims an LED by changing duty cycle?~Average delivered power changes with the on fraction.
UART~An asynchronous serial interface with transmit and receive lines~Which interface can send debug text with a shared baud rate and no separate clock?~Peers need compatible framing.
I²C~A two-wire addressed bus with shared data and clock lines~Which common sensor bus uses SDA and SCL?~Devices share lines and are selected by address.
SPI~A clocked peripheral interface often using separate data lines and chip selects~Which interface commonly uses SCLK, MOSI, MISO and CS?~Check the clock phase and polarity of both endpoints.
Debouncing~Filtering rapid transitions from a mechanical contact~What technique prevents one button press from being counted several times?~A short stable period distinguishes a real change from chatter.
Decoupling~Providing local charge storage near a supply pin to reduce voltage disturbances~Why place a small capacitor very close to a digital IC’s supply pins?~Short connections limit parasitic inductance.
Interrupt~An event that requests immediate processor attention outside the normal execution flow~What allows a pin transition to request service without constant polling?~Keep handlers short and defer lengthy work.
Watchdog timer~A timer that triggers recovery if software stops servicing it~What mechanism can reset a microcontroller after its program hangs?~Service it only when required tasks are healthy.`,[0,1,2,3])
function addExercise(t,n,stage,question,right,wrong1,wrong2,note,code=''){
 const id=prefixes[t]+'.'+n
 const item=[t,question,code,String(right),String(wrong1),String(wrong2),note,id]
 bank.push(item);bankById[id]=item;syllabus[id]={stage,order:n}
}
// Five sets of four skills, each with five numerical examples.
for(let j=1;j<=5;j++){
 const x=j+2,y=j+6
 const task=(skill,...args)=>addExercise(11,1000+skill*5+j,Math.floor(skill/4),...args)
 task(0,'What is '+y+' + '+x+'?',y+x,y-x,y+x+1,'Start at '+y+' and count forward '+x+' places.')
 task(1,'Subtract '+x+' from '+(y+j)+'.',y+j-x,y+j+x,y+j-x+1,'Subtracting moves left on the number line.')
 task(2,'What is '+x+' × '+y+'?',x*y,x+y,x*(y-1),'Add '+y+' to itself '+x+' times.')
 task(3,'Evaluate '+x+' + 3 × '+y+'.',x+3*y,(x+3)*y,x+3+y,'Do the multiplication first, then add '+x+'.')
 task(4,'What is one third of '+(3*y)+'?',y,y*3-3,y*9,'Divide into three equal shares.')
 task(5,'What is '+(10*j)+'% of '+(10*y)+'?',j*y,10*y-j,j*y*10,'Multiply by '+j+'/10 because percent means per hundred.')
 task(6,'A mix contains red and blue in a 2 to 3 ratio. If there are '+(2*x)+' red pieces, how many are blue?',3*x,2*x,5*x,'Each part represents '+x+' pieces. Blue has three parts.')
 task(7,'What is the mean of '+x+', '+(x+3)+' and '+(x+6)+'?',x+3,x+2,3*x+9,'Add the three values and divide by three.')
 task(8,'Solve 2x + 3 = '+(2*y+3)+'.',y,2*y,y+3,'Subtract three from both sides and divide by two.')
 task(9,'If f(x) = x² − 1, what is f('+x+')?',x*x-1,(x-1)**2,x*x+1,'Square the input first and subtract one.')
 task(10,'A right triangle has legs '+3*j+' and '+4*j+'. How long is the hypotenuse?',5*j,7*j,25*j*j,'The Pythagorean theorem gives the square root of the sum of the squared legs.')
 task(11,'A line passes through (0, 1) and (2, '+(2*x+1)+'). What is its slope?',x,2*x,x+1,'Divide the change in height by the change in horizontal position.')
 task(12,'What is log₂('+2**x+')?',x,x+1,x-1,'Find the exponent that turns 2 into '+2**x+'.')
 task(13,'A fair coin is flipped '+x+' times. What is the probability of all heads?','1/'+2**x,'1/'+x,'1/'+(2**x-1),'Multiply one half by itself once for each independent flip.')
 task(14,'How many pairs can be chosen from '+y+' people if order does not matter?',y*(y-1)/2,y*(y-1),y*y,'Choose two distinct people in order, then divide by two to remove duplicate orderings.')
 task(15,'Find the dot product of ('+x+', 2) and (3, '+y+').',3*x+2*y,3*x+y,x+2+3+y,'Multiply corresponding components and add the results.')
 task(16,'Find the derivative of f(t) = t² at t = '+x+'.',2*x,x*x,x,'The power rule gives a rate of change of 2t.')
 task(17,'What is the area under y = 2x from 0 to '+y+'?',y*y,2*y*y,2*y,'Use the triangle area formula with base '+y+' and height '+2*y+'.')
 task(18,'A geometric series starts at '+y+' and halves forever. What is its sum?',2*y,y,3*y,'Divide the first term by one minus the common ratio of one half.')
 task(19,'A process adds '+x+' items with probability 0.5 and removes '+(x-2)+' otherwise. What is the expected net change?',1,2,-1,'Weight both signed outcomes equally. Their sum is 2, so the mean is 1.')
}
const morseLetters='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const morseTable=Object.fromEntries(morseLetters.split('').map((c,i)=>[c,'.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(' ')[i]]))
const encodeMorse=s=>s.split('').map(c=>morseTable[c]).join(' ')
const signals={}
const symbols='ETIANMSURWDKGOHVFLPJBXCYZQ1234567890'
for(let n=0;n<symbols.length;n++){
 const c=symbols[n],a=symbols[(n+1)%symbols.length],b=symbols[(n+2)%symbols.length]
 const stage=n<6?0:n<14?1:n<26?2:3,pattern=morseTable[c]
 addExercise(12,1000+n,stage,'Which character is this?',c,a,b,c+' is '+pattern+'. Read each group from left to right.',pattern)
 addExercise(12,1200+n,stage,'Which signal represents '+c+'?',pattern,morseTable[a],morseTable[b],c+' is '+pattern+'. Compare the lengths and order of the signals.')
 signals['morse.'+(1000+n)]=pattern
}
;['dot duration','dash duration','gap within a character','gap between letters','gap between words'].forEach((name,i)=>{
 const v=[1,3,1,3,7][i]
 addExercise(12,1100+i,0,'How many dot units make up the '+name+'?',v,...[1,3,7].filter(n=>n!==v),'A dot takes one unit and a dash three. Gaps are one, three and seven units respectively.')
})
const words='HI GO IT ON UP AT KEY CAT SUN MAP SKY SEA FOX RUN RED BLUE STAR JAVA DATA CODE NODE RADIO LIGHT'.split(' ')
words.forEach((word,i)=>{
 const signal=encodeMorse(word)
 addExercise(12,1400+i,4,'Decode these letter groups.',word,word.split('').reverse().join(''),word.slice(0,-1)+'Z','Read each space as a letter boundary. '+word.split('').map(c=>c+' '+morseTable[c]).join(', ')+'.',signal)
 signals['morse.'+(1400+i)]=signal
})
;[
 [10,'A ukulele player moves every fretted note up two frets on the same strings. What changes?','All notes rise by a whole tone and the intervals stay the same','Every interval doubles','Only the rhythm changes','Each fret adds one semitone. Adding the same two semitones preserves relative distances.'],
 [11,'A price increases by 20% and then falls by 20%. What is the net change?','4% decrease','No change','4% increase','Start at 100. The increase gives 120 and the decrease removes 24, leaving 96.'],
 [12,'A dot lasts 80 ms. How long should the silence between words be?','560 ms','240 ms','80 ms','A word gap lasts seven dot units, so multiply 80 by seven.'],
 [13,'Two stars have the same luminosity. One is three times farther away. With no absorption, how bright does it appear relative to the closer one?','One ninth','One third','One sixth','Light spreads over an area proportional to distance squared. Tripling distance divides flux by nine.'],
 [14,'An ESP32 button sometimes counts one press three times. What should you try first?','Require a stable input state before counting a new press','Increase the polling rate and count every transition','Use a higher-resolution ADC','Mechanical contacts can bounce. A brief stability check prevents counting the extra transitions.']
].forEach(([t,...data])=>addExercise(t,3000,4,...data))

// Revisit weak cards, then sample across the whole syllabus without stage gates.
function refreshQueue(subject,cards,today){
 const ids=shuffle(bank.filter(q=>q[0]===subject).map(q=>q[7]))
 const due=ids.filter(k=>cards[k]?.due<=today)
   .sort((a,b)=>cards[a].level-cards[b].level||cards[a].due.localeCompare(cards[b].due))
 const queue=due.slice(0,2)
 const stages=new Set(queue.map(k=>syllabus[k].stage))
 const pool=[...ids.filter(k=>!cards[k]),...due]
 for(const k of pool){
   if(queue.length===5)break
   if(!stages.has(syllabus[k].stage)){queue.push(k);stages.add(syllabus[k].stage)}
 }
 return [...new Set([...queue,...pool,...ids])].slice(0,5)
}
