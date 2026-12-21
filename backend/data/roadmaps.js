// Scraped roadmap data from blog.cybersamir.com/learn/* (summary + modules)
// Used for free classes and learning roadmaps.

const buildModules = (rows) => rows.map(([title, weeks, lessons]) => ({
  title,
  weeks,
  lessons,
}));

const ROADMAPS = [
  {
    slug: 'ethical-hacking',
    number: '01',
    title: 'Ethical Hacking Roadmap',
    description: 'A complete path into offensive security: understand systems first, then learn to find, exploit and report vulnerabilities in a legal and professional way.',
    duration: '9–15 months at about 10 hours a week',
    stages: [
      {
        number: '01', label: 'Foundation', summary: 'Build the base',
        modules: buildModules([
          ['How computers work', '2–3 weeks', ['Hardware, CPU, memory and storage', 'Operating systems, processes and files', 'Binary, hexadecimal and character encoding', 'Virtual machines, snapshots and isolated networks']],
          ['Linux fundamentals', '3–4 weeks', ['Filesystem layout and navigation', 'Users, groups and permissions', 'Processes, services and system logs', 'Package management', 'Text processing with grep, sed and awk', 'SSH and remote access']],
          ['Networking fundamentals', '4–6 weeks', ['OSI and TCP/IP models', 'IP addressing and subnetting', 'TCP, UDP and ports', 'DNS, DHCP and ARP', 'HTTP and TLS basics', 'Routing, NAT and firewalls']],
          ['Security mindset, law and ethics', '1 week', ['The CIA triad, threats and risk', 'Authorisation, scope and rules of engagement', 'Cyber law basics: Nepal Electronic Transactions Act', 'Responsible and coordinated disclosure', 'Planning a safe home lab']],
        ]),
      },
      {
        number: '02', label: 'Beginner', summary: 'Learn to script and read the web',
        modules: buildModules([
          ['Python and Bash scripting', '4–6 weeks', ['Python syntax, data types and functions', 'Files, HTTP requests and JSON', 'Bash scripting basics', 'Automating repetitive tasks', 'Reading and adapting existing tools']],
          ['How the web works', '3–4 weeks', ['HTTP methods, status codes and headers', 'Cookies, sessions and tokens', 'HTML, forms and JavaScript in the browser', 'Same-origin policy and CORS', 'REST APIs and JSON', 'Web servers, frameworks and databases']],
          ['Information gathering', '2–3 weeks', ['Passive reconnaissance and public sources', 'DNS records and subdomains', 'Host and port discovery', 'Technology fingerprinting', 'Recording the attack surface']],
        ]),
      },
      {
        number: '03', label: 'Intermediate', summary: 'Find and exploit vulnerabilities',
        modules: buildModules([
          ['Vulnerability assessment', '2–3 weeks', ['CVE, CWE and CVSS explained', 'Network vulnerability scanning', 'Template-based scanning', 'Validating results and false positives', 'Prioritising with known-exploited data']],
          ['Core web vulnerabilities', '6–8 weeks', ['Broken access control and IDOR', 'SQL injection', 'Cross-site scripting', 'Authentication and session flaws', 'Server-side request forgery', 'Security misconfiguration']],
          ['Network penetration testing', '6–8 weeks', ['Scan types and scanning methodology', 'Enumerating SMB, FTP, SSH, SNMP and HTTP', 'Exploiting known vulnerabilities', 'Password attacks against in-scope services', 'Pivoting and tunnelling concepts']],
        ]),
      },
      {
        number: '04', label: 'Advanced', summary: 'Go deeper',
        modules: buildModules([
          ['Privilege escalation', '4–6 weeks', ['Linux: sudo, SUID binaries, cron and capabilities', 'Windows: services, stored credentials and token privileges', 'Automated enumeration and its limits', 'Kernel exploits and why to avoid them in production']],
          ['Active Directory fundamentals', '3–5 weeks', ['Domains, forests and organisational units', 'Users, groups and Group Policy', 'Kerberos and NTLM authentication', 'Common misconfigurations and attack paths', 'Building a small lab domain']],
        ]),
      },
      {
        number: '05', label: 'Specialist', summary: 'Work like a professional',
        modules: buildModules([
          ['Reporting and remediation', '2–3 weeks', ['Report structure: executive summary to technical detail', 'Evidence, reproduction steps and impact', 'Severity scoring with CVSS', 'Practical remediation advice', 'Retesting and closing findings']],
        ]),
      },
    ],
  },
  {
    slug: 'bug-bounty',
    number: '02',
    title: 'Bug Bounty Roadmap',
    description: 'Web fundamentals, recon, high-impact bugs and reports that get paid.',
    duration: '6–12 months at about 10 hours a week',
    stages: [
      {
        number: '01', label: 'Foundation', summary: 'Understand the web',
        modules: buildModules([
          ['How the web works', '3–4 weeks', ['HTTP methods, status codes and headers', 'Cookies, sessions and tokens', 'HTML, forms and JavaScript in the browser', 'Same-origin policy and CORS', 'REST APIs and JSON', 'Web servers, frameworks and databases']],
          ['Linux fundamentals', '3–4 weeks', ['Filesystem layout and navigation', 'Users, groups and permissions', 'Processes, services and system logs', 'Package management', 'Text processing with grep, sed and awk', 'SSH and remote access']],
          ['Security mindset, law and ethics', '1 week', ['The CIA triad, threats and risk', 'Authorisation, scope and rules of engagement', 'Cyber law basics', 'Responsible and coordinated disclosure', 'Planning a safe home lab']],
        ]),
      },
      {
        number: '02', label: 'Beginner', summary: 'Read code and map targets',
        modules: buildModules([
          ['HTML, JavaScript and APIs', '3–4 weeks', ['The DOM and browser storage', 'Reading and debugging JavaScript', 'REST and GraphQL APIs', 'JSON Web Tokens and OAuth basics']],
          ['Reconnaissance and subdomain enumeration', '3–4 weeks', ['Reading scope and programme rules', 'Passive subdomain enumeration', 'Probing live hosts', 'Content and parameter discovery', 'JavaScript and archive analysis']],
        ]),
      },
      {
        number: '03', label: 'Intermediate', summary: 'Find high-impact bugs',
        modules: buildModules([
          ['Authentication and broken access control', '4–6 weeks', ['Login and registration flaws', 'Password reset weaknesses', 'Multi-factor authentication bypasses', 'IDOR and horizontal access control', 'Privilege escalation in web apps']],
          ['SQL injection, XSS and SSRF', '6–8 weeks', ['SQL injection: detection and safe confirmation', 'Reflected, stored and DOM-based XSS', 'Content Security Policy and XSS impact', 'Server-side request forgery', 'Blind and out-of-band techniques']],
        ]),
      },
      {
        number: '04', label: 'Advanced', summary: 'Think like the developer',
        modules: buildModules([
          ['Business logic and chained bugs', '4–6 weeks', ['Understanding the business flow', 'Price, quantity and workflow manipulation', 'Race conditions', 'Chaining vulnerabilities']],
        ]),
      },
      {
        number: '05', label: 'Specialist', summary: 'Report and disclose',
        modules: buildModules([
          ['Responsible disclosure and professional reports', '2 weeks', ['Programme policies, safe harbour and disclosure', 'Report structure and clear reproduction steps', 'Demonstrating impact responsibly', 'Severity, duplicates and triage communication']],
        ]),
      },
    ],
  },
  {
    slug: 'web-penetration-testing',
    number: '03',
    title: 'Web Application Penetration Testing Roadmap',
    description: 'Methodical web testing based on the OWASP WSTG.',
    duration: '6–10 months at about 10 hours a week',
    stages: [
      {
        number: '01', label: 'Foundation', summary: 'Web foundations',
        modules: buildModules([
          ['How the web works', '3–4 weeks', ['HTTP methods, status codes and headers', 'Cookies, sessions and tokens', 'HTML, forms and JavaScript in the browser', 'Same-origin policy and CORS', 'REST APIs and JSON', 'Web servers, frameworks and databases']],
          ['Linux fundamentals', '3–4 weeks', ['Filesystem layout and navigation', 'Users, groups and permissions', 'Processes, services and system logs', 'Package management', 'Text processing with grep, sed and awk', 'SSH and remote access']],
          ['Security mindset, law and ethics', '1 week', ['The CIA triad, threats and risk', 'Authorisation, scope and rules of engagement', 'Cyber law basics', 'Responsible and coordinated disclosure', 'Planning a safe home lab']],
        ]),
      },
      {
        number: '02', label: 'Beginner', summary: 'Architecture and sessions',
        modules: buildModules([
          ['HTTP, HTTPS and web architecture', '2–3 weeks', ['TLS handshakes and certificates', 'Proxies, CDNs and load balancers', 'Application frameworks and templates', 'Databases and caches behind the app']],
          ['Authentication and session management', '2–3 weeks', ['Password policies and account lockout', 'Session cookies and their flags', 'JWT attacks and validation', 'Session fixation, expiry and logout']],
        ]),
      },
      {
        number: '03', label: 'Intermediate', summary: 'Core vulnerability classes',
        modules: buildModules([
          ['Core web vulnerabilities', '6–8 weeks', ['Broken access control and IDOR', 'SQL injection', 'Cross-site scripting', 'Authentication and session flaws', 'Server-side request forgery', 'Security misconfiguration']],
          ['Misconfigurations and file upload security', '3–4 weeks', ['Security headers and server configuration', 'Exposed files, backups and debug pages', 'File upload validation bypasses', 'Path traversal']],
        ]),
      },
      {
        number: '04', label: 'Advanced', summary: 'APIs and methodology',
        modules: buildModules([
          ['API security testing', '4–5 weeks', ['The OWASP API Security Top 10', 'Broken object level authorisation', 'Mass assignment and excessive data exposure', 'GraphQL introspection and batching', 'Rate limiting and resource consumption']],
          ['Testing methodology with the OWASP WSTG', '3–4 weeks', ['Scoping and test planning', 'Working through WSTG categories', 'Tracking coverage and evidence', 'Combining automated and manual testing']],
        ]),
      },
      {
        number: '05', label: 'Specialist', summary: 'Professional delivery',
        modules: buildModules([
          ['Reporting and remediation', '2–3 weeks', ['Report structure: executive summary to technical detail', 'Evidence, reproduction steps and impact', 'Severity scoring with CVSS', 'Practical remediation advice', 'Retesting and closing findings']],
        ]),
      },
    ],
  },
  {
    slug: 'network-penetration-testing',
    number: '04',
    title: 'Network Penetration Testing Roadmap',
    description: 'Protocols, scanning, exploitation, Active Directory and reporting.',
    duration: '6–10 months at about 10 hours a week',
    stages: [
      {
        number: '01', label: 'Foundation', summary: 'Networking in depth',
        modules: buildModules([
          ['Networking fundamentals', '4–6 weeks', ['OSI and TCP/IP models', 'IP addressing and subnetting', 'TCP, UDP and ports', 'DNS, DHCP and ARP', 'HTTP and TLS basics', 'Routing, NAT and firewalls']],
          ['TCP/IP, DNS, routing and switching', '4–5 weeks', ['Deep packet analysis', 'DNS resolution paths', 'Routing and switching basics', 'Network segmentation']],
        ]),
      },
      {
        number: '02', label: 'Beginner', summary: 'Windows and scanning',
        modules: buildModules([
          ['Windows fundamentals', '2–3 weeks', ['Users, groups and UAC', 'Registry, services and scheduled tasks', 'Windows Event Logs', 'PowerShell basics', 'NTFS permissions']],
          ['Network scanning and service enumeration', '3–4 weeks', ['Scan types and methodology', 'Service enumeration', 'SMB, FTP, SSH and SNMP', 'Output analysis']],
        ]),
      },
      {
        number: '03', label: 'Intermediate', summary: 'Assess and exploit',
        modules: buildModules([
          ['Vulnerability assessment', '2–3 weeks', ['CVE, CWE and CVSS explained', 'Network vulnerability scanning', 'Template-based scanning', 'Validating results and false positives', 'Prioritising with known-exploited data']],
          ['Network segmentation and firewalls', '2–3 weeks', ['Segmentation concepts', 'Firewall rules and bypasses', 'Pivoting and tunnelling', 'DMZ and internal networks']],
        ]),
      },
      {
        number: '04', label: 'Advanced', summary: 'Domains and escalation',
        modules: buildModules([
          ['Active Directory fundamentals', '3–5 weeks', ['Domains, forests and organisational units', 'Users, groups and Group Policy', 'Kerberos and NTLM authentication', 'Common misconfigurations and attack paths', 'Building a small lab domain']],
          ['Privilege escalation', '4–6 weeks', ['Linux: sudo, SUID binaries, cron and capabilities', 'Windows: services, stored credentials and token privileges', 'Automated enumeration and its limits', 'Kernel exploits and why to avoid them in production']],
        ]),
      },
      {
        number: '05', label: 'Specialist', summary: 'Report and remediate',
        modules: buildModules([
          ['Reporting and remediation', '2–3 weeks', ['Report structure: executive summary to technical detail', 'Evidence, reproduction steps and impact', 'Severity scoring with CVSS', 'Practical remediation advice', 'Retesting and closing findings']],
        ]),
      },
    ],
  },
  {
    slug: 'red-team',
    number: '05',
    title: 'Red Team Operations Roadmap',
    description: 'Adversary simulation that makes defenders stronger.',
    duration: '12–24 months after you can already pass practical pentest labs',
    stages: [
      {
        number: '01', label: 'Foundation', summary: 'Systems foundation',
        modules: buildModules([
          ['Networking fundamentals', '4–6 weeks', ['OSI and TCP/IP models', 'IP addressing and subnetting', 'TCP, UDP and ports', 'DNS, DHCP and ARP', 'HTTP and TLS basics', 'Routing, NAT and firewalls']],
          ['Linux fundamentals', '3–4 weeks', ['Filesystem layout and navigation', 'Users, groups and permissions', 'Processes, services and system logs', 'Package management', 'Text processing with grep, sed and awk', 'SSH and remote access']],
          ['Windows fundamentals', '2–3 weeks', ['Users, groups and UAC', 'Registry, services and scheduled tasks', 'Windows Event Logs', 'PowerShell basics', 'NTFS permissions']],
        ]),
      },
      {
        number: '02', label: 'Beginner', summary: 'Enterprise and adversaries',
        modules: buildModules([
          ['Active Directory fundamentals', '3–5 weeks', ['Domains, forests and organisational units', 'Users, groups and Group Policy', 'Kerberos and NTLM authentication', 'Common misconfigurations and attack paths', 'Building a small lab domain']],
          ['MITRE ATT&CK', '1–2 weeks', ['Tactics, techniques and procedures', 'Mapping an incident to ATT&CK', 'Finding detection and coverage gaps', 'Using ATT&CK Navigator']],
        ]),
      },
      {
        number: '03', label: 'Intermediate', summary: 'Plan and emulate',
        modules: buildModules([
          ['Threat modelling', '2–3 weeks', ['What is valuable and who would target it', 'STRIDE or attack trees', 'Turning a threat model into test objectives', 'Scoping and rules of engagement']],
          ['Adversary emulation', '3–5 weeks', ['Planning an emulation', 'Executing an emulation safely', 'Mapping to ATT&CK', 'Documenting results']],
        ]),
      },
      {
        number: '04', label: 'Advanced', summary: 'Detection and OPSEC',
        modules: buildModules([
          ['Detection, evasion concepts and operational security', '4–6 weeks', ['Defense evasion tactics', 'OPSEC principles', 'Detection engineering basics', 'Sysmon and logging']],
        ]),
      },
      {
        number: '05', label: 'Specialist', summary: 'Improve the defence',
        modules: buildModules([
          ['Reporting and defensive recommendations', '2 weeks', ['Attack narrative for leaders', 'Mapping findings to ATT&CK', 'Detections and control gaps', 'Actions the blue team can take']],
        ]),
      },
    ],
  },
  {
    slug: 'osint',
    number: '06',
    title: 'OSINT Roadmap',
    description: 'Open-source intelligence, done accurately and ethically.',
    duration: '3–6 months at about 6–8 hours a week',
    stages: [
      { number: '01', label: 'Foundation', summary: 'Investigation basics', modules: buildModules([['OSINT fundamentals', '1–2 weeks', ['The intelligence cycle', 'Defining requirements and questions', 'Source reliability and verification', 'Protecting yourself while researching']]]) },
      { number: '02', label: 'Beginner', summary: 'Search and infrastructure', modules: buildModules([['Search engine research', '2 weeks', ['Advanced search operators', 'Web archives and cached pages', 'Reverse image search', 'Searching documents and file types']], ['Domain and infrastructure research', '2 weeks', ['WHOIS and RDAP', 'DNS record types for investigators', 'Certificate transparency logs', 'IP addresses, ASNs and hosting']]]) },
      { number: '03', label: 'Intermediate', summary: 'People and media', modules: buildModules([['Metadata and image analysis', '2 weeks', ['EXIF metadata in photos', 'Document metadata', 'Geolocation from visual clues', 'Removing metadata before sharing']], ['Social media investigations', '3 weeks', ['Platform search features and limits', 'Username correlation', 'Verifying identities and avoiding false matches', 'Archiving evidence']]]) },
      { number: '04', label: 'Advanced', summary: 'Organisations', modules: buildModules([['Digital footprint research', '2–3 weeks', ['Organisational footprint and attack surface', 'Breach data and responsible handling', 'Employee exposure and social engineering risk', 'Reducing exposure']]]) },
      { number: '05', label: 'Specialist', summary: 'Report responsibly', modules: buildModules([['Intelligence reporting', '1–2 weeks', ['Source grading and confidence levels', 'Timelines and link analysis', 'Writing assessments', 'Preserving and citing evidence']], ['Privacy and legal considerations', '1 week', ['Privacy law and data protection', 'Platform terms of service', 'Ethics: harm, consent and proportionality', 'Storing and deleting personal data']]]) },
    ],
  },
  {
    slug: 'digital-forensics',
    number: '07',
    title: 'Digital Forensics Roadmap',
    description: 'File systems, evidence handling, disk, memory and log analysis.',
    duration: '6–12 months at about 10 hours a week',
    stages: [
      { number: '01', label: 'Foundation', summary: 'Systems and storage', modules: buildModules([['How computers work', '2–3 weeks', ['Hardware, CPU, memory and storage', 'Operating systems, processes and files', 'Binary, hexadecimal and character encoding', 'Virtual machines and snapshots']], ['Operating systems and file systems', '3–4 weeks', ['NTFS and FAT', 'EXT and file system metadata', 'Timestamps and artefacts', 'Partitioning and images']]]) },
      { number: '02', label: 'Beginner', summary: 'Handle evidence correctly', modules: buildModules([['Evidence preservation and chain of custody', '2 weeks', ['Order of volatility', 'Disk and memory acquisition', 'Hashing and verification', 'Chain of custody documentation', 'Legal admissibility basics']]]) },
      { number: '03', label: 'Intermediate', summary: 'Disk and logs', modules: buildModules([['Disk and Windows artefact forensics', '4–6 weeks', ['Windows artefacts', 'Event logs', 'Registry forensics', 'File recovery and carving']]]) },
      { number: '04', label: 'Advanced', summary: 'Memory', modules: buildModules([['Memory forensics', '3–4 weeks', ['Memory acquisition', 'Process and network artefacts', 'Malware in memory', 'Volatility basics']]]) },
      { number: '05', label: 'Specialist', summary: 'Report findings', modules: buildModules([['Investigation reports', '1–2 weeks', ['Factual and reproducible reports', 'Timelines and evidence tables', 'Clear conclusions', 'Peer review']]]) },
    ],
  },
  {
    slug: 'malware-analysis',
    number: '08',
    title: 'Malware Analysis Roadmap',
    description: 'Safe labs, static and dynamic analysis, and reverse engineering basics.',
    duration: '9–18 months at about 10 hours a week',
    stages: [
      { number: '01', label: 'Foundation', summary: 'Safe lab and internals', modules: buildModules([['Safe malware analysis environment', '1–2 weeks', ['Isolated lab design', 'Snapshots and restoration', 'Network isolation', 'Safety rules']], ['Operating system internals', '3–4 weeks', ['Processes and threads', 'PE format basics', 'Virtual memory', 'Windows internals']]]) },
      { number: '02', label: 'Beginner', summary: 'Static analysis', modules: buildModules([['Static analysis', '3–4 weeks', ['Hashes, strings and file identification', 'PE headers, imports and sections', 'Packers and obfuscation', 'YARA rules']]]) },
      { number: '03', label: 'Intermediate', summary: 'Behaviour and traffic', modules: buildModules([['Dynamic and behavioural analysis', '3–4 weeks', ['Process, file and registry monitoring', 'Persistence mechanisms', 'Automated sandboxes and their limits', 'Anti-analysis techniques']], ['Network traffic analysis for malware', '2–3 weeks', ['Command-and-control patterns', 'DNS, HTTP and TLS indicators', 'Extracting IOCs', 'Network detection rules']]]) },
      { number: '04', label: 'Advanced', summary: 'Reverse engineering', modules: buildModules([['Reverse engineering fundamentals', '6–10 weeks', ['x86-64 assembly and calling conventions', 'Disassembly with Ghidra', 'Debugging with x64dbg', 'Unpacking basics', 'Decrypting strings and configuration']]]) },
      { number: '05', label: 'Specialist', summary: 'Share what you find', modules: buildModules([['Detections and malware reports', '2 weeks', ['Writing a clear malware analysis report', 'Sharing indicators in standard formats', 'Mapping behaviour to MITRE ATT&CK', 'Detection recommendations']]]) },
    ],
  },
  {
    slug: 'cloud-security',
    number: '09',
    title: 'Cloud Security Roadmap',
    description: 'Identity, networking, storage, auditing, logging and containers in the cloud.',
    duration: '6–12 months at about 10 hours a week',
    stages: [
      { number: '01', label: 'Foundation', summary: 'Cloud basics', modules: buildModules([['Cloud computing fundamentals', '2–3 weeks', ['Shared responsibility model', 'Regions and availability zones', 'Cloud service models', 'Account setup and billing safety']]]) },
      { number: '02', label: 'Beginner', summary: 'Identity and network', modules: buildModules([['Identity and access management', '3–4 weeks', ['Users, roles and policies', 'Least privilege', 'Federation and SSO', 'Access reviews']], ['Cloud networking', '2–3 weeks', ['VPCs, VNets and subnets', 'Security groups and network ACLs', 'Private endpoints and gateways', 'Flow logs']]]) },
      { number: '03', label: 'Intermediate', summary: 'Data and configuration', modules: buildModules([['Storage and data security', '2 weeks', ['Bucket and blob access controls', 'Encryption at rest and in transit', 'Key management services', 'Snapshots and backup exposure']], ['Configuration auditing', '2–3 weeks', ['CIS Benchmarks for cloud', 'Automated scanners', 'Infrastructure as code scanning', 'Prioritising findings']]]) },
      { number: '04', label: 'Advanced', summary: 'Visibility and workloads', modules: buildModules([['Cloud logging and monitoring', '3 weeks', ['Audit logs: CloudTrail, Azure Activity Log, Cloud Audit Logs', 'Protecting and centralising logs', 'Native threat detection services', 'Alerting on risky changes']], ['Container and Kubernetes security', '4–5 weeks', ['Container images and scanning', 'Runtime isolation', 'Kubernetes RBAC and service accounts', 'Network policies and Pod Security Standards', 'Supply chain and image signing']]]) },
      { number: '05', label: 'Specialist', summary: 'Respond', modules: buildModules([['Cloud incident response', '2–3 weeks', ['Preparation and access for responders', 'Containing compromised keys and roles', 'Collecting logs, snapshots and memory', 'Recovery and lessons learned']]]) },
    ],
  },
  {
    slug: 'soc-analyst',
    number: '10',
    title: 'SOC Analyst & Threat Intelligence Roadmap',
    description: 'Logs, SIEM, monitoring, investigation, threat intelligence and detection engineering.',
    duration: '6–9 months at about 10 hours a week',
    stages: [
      { number: '01', label: 'Foundation', summary: 'Know your data', modules: buildModules([['Networking fundamentals', '4–6 weeks', ['OSI and TCP/IP models', 'IP addressing and subnetting', 'TCP, UDP and ports', 'DNS, DHCP and ARP', 'HTTP and TLS basics', 'Routing, NAT and firewalls']], ['Windows fundamentals', '2–3 weeks', ['Users, groups and UAC', 'Registry, services and scheduled tasks', 'Windows Event Logs', 'PowerShell basics', 'NTFS permissions']], ['Windows and Linux logs', '3 weeks', ['Windows event IDs', 'Syslog and auth logs', 'Log sources and formats', 'Normalisation basics']]]) },
      { number: '02', label: 'Beginner', summary: 'SIEM and monitoring', modules: buildModules([['SIEM fundamentals', '3–4 weeks', ['Ingest and normalise logs in a SIEM', 'Write searches and dashboards', 'Triage alerts consistently', 'Phishing email triage']]]) },
      { number: '03', label: 'Intermediate', summary: 'Investigate', modules: buildModules([['Incident investigation and response', '3–4 weeks', ['Follow the incident response lifecycle', 'Scope, contain and investigate an incident', 'Work with forensics and IT teams', 'Containment and eradication']], ['MITRE ATT&CK', '1–2 weeks', ['Tactics, techniques and procedures', 'Navigating the Enterprise matrix', 'Mapping real incidents to techniques', 'Coverage layers in ATT&CK Navigator']]]) },
      { number: '04', label: 'Advanced', summary: 'Intelligence and detection', modules: buildModules([['Threat intelligence', '3–4 weeks', ['The intelligence lifecycle', 'Turn reports into indicators and behaviours', 'Share intelligence in standard formats', 'Threat actor tracking']]]) },
      { number: '05', label: 'Specialist', summary: 'Report', modules: buildModules([['Incident reporting', '1–2 weeks', ['Incident summaries and timelines', 'Impact and root cause', 'Lessons learned', 'Regulatory and law-enforcement reporting']]]) },
    ],
  },
];

module.exports = ROADMAPS;
