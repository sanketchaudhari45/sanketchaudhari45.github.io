export const MAIL_ADDRESS = 'sanketchaudhari2018@gmail.com'
export const PHONE = '917620232851'
const topmate = (id: number) => `https://topmate.io/sanket_chaudhari45/${id}`
export const LINKS = {
  offer: topmate(1913479),
  linkedin: 'https://www.linkedin.com/in/sanketscro',
  github: 'https://github.com/sanketchaudhari45',
  whatsapp: `https://wa.me/${PHONE}`,
  mail: `mailto:${MAIL_ADDRESS}`,
}

export type Job = { role: string; place: string; date: string; length: string; points: string[]; tags: string[]; ask?: string }
export const JOBS: Job[] = [
  {
    role: 'Freelancer & Founder', place: '@scromind', date: 'Open to work now', length: 'My own brand, ongoing',
    points: [
      'Advise people, businesses and small organisations on where AI and automation can save them time.',
      'Build automations that take over slow, repeated work.',
      'Join teams as a collaborator, from the first idea to a working tool.',
      'Test new AI models and tools, so I can recommend what fits the job.',
      'Share what I learn and keep sharpening my AI skills.',
    ],
    tags: ['AI advisory', 'Automation', 'Workflow improvement', 'AI model testing', 'Collaboration', 'Knowledge sharing'],
    ask: 'Work with me',
  },
  {
    role: 'Pre-Production Analyst, DevOps Operations', place: 'blkbox.ai, Pune', date: 'Apr 2026 to Aug 2026', length: '5 months',
    points: [
      'Validated pre-production environments and signed off deployments of microservices before release.',
      'Supported CI/CD in Jenkins and GitLab for build, test and deployment automation.',
      'Ran Kubernetes, Docker and Terraform for container deployments and infrastructure provisioning.',
      'Watched Linux environments and application health in Nagios, Prometheus and Grafana to catch issues before release.',
      'Worked with SAST/DAST scans in the pre-production checks and agreed release readiness with development teams.',
    ],
    tags: ['Kubernetes', 'Docker', 'Terraform', 'Jenkins', 'GitLab', 'Prometheus', 'Grafana', 'Nagios', 'SAST/DAST', 'Linux'],
  },
  {
    role: 'DevOps Engineer', place: 'AIQOD, Pune', date: 'June 2024 to Feb 2025', length: '9 months',
    points: [
      'Set up development, UAT and production environments and their databases for new projects, with Jenkins CI/CD pipelines.',
      'Deployed MERN stack applications through CI/CD and fixed what broke.',
      'Worked extensively with AWS: EC2, S3 (with a focus on cost) and Route 53.',
      'Led the deployment of Python services, including generative AI chatbot microservices.',
      'Connected MongoDB to frontend and backend systems, and monitored it with Node.js scripts.',
      'Deployed microservices across many Docker containers with a one-click deployment setup.',
      'Managed company credentials and shared them only with manager approval.',
    ],
    tags: ['AWS', 'Jenkins', 'Docker', 'MERN', 'MongoDB', 'Node.js'],
  },
  {
    role: 'YouTube Content Creator', place: 'Freelance', date: 'Feb 2016 to Jan 2023', length: '7 years',
    points: [
      'Tech creator, Feb 2016 to Jun 2020: ran a channel about fixing technical problems and new technology. It passed 10,000 subscribers and 1M views.',
      'Esports player and streamer, Jun 2020 to Jan 2023: streamed gameplay with OBS Studio, played tournaments and managed sponsorships.',
      'Learned YouTube SEO and analytics to improve how the channel performed.',
      'Built audience engagement and managed the community.',
    ],
    tags: ['YouTube SEO', 'Content strategy', 'OBS Studio', 'Digital marketing', 'Analytics'],
  },
  {
    role: 'Social Media Manager & Content Producer', place: 'Corporate IT solutions company, freelance', date: '2019 to 2021', length: '1.5 years',
    points: [
      'Built the company\'s whole social media presence and its content strategy.',
      'Created and ran its YouTube channel: product demos, tutorials and promotional videos.',
      'Designed graphics for campaigns, product presentations and marketing.',
      'Planned content calendars and engagement campaigns that improved its online presence.',
    ],
    tags: ['Social media', 'Video production', 'Brand strategy', 'Graphic design'],
  },
]

export const SKILLS: [string, string[]][] = [
  ['Cloud & DevOps', ['AWS (EC2, S3, Route 53)', 'Kubernetes', 'Docker', 'Jenkins', 'GitLab CI/CD', 'Terraform']],
  ['Monitoring & release', ['Prometheus', 'Grafana', 'Nagios', 'Pre-production validation', 'SAST/DAST']],
  ['AI-assisted development', ['Prompt engineering', 'Rapid prototyping in AI IDEs', 'AI-driven debugging', 'Code generation with LLMs']],
  ['Scripting & systems', ['Python', 'Node.js', 'Shell', 'Linux', 'Windows Server', 'Git']],
  ['Data & MERN', ['MongoDB', 'Express.js deployment', 'React.js CI/CD']],
  ['Media automation', ['MoviePy', 'Pillow', 'FFmpeg', 'GEO management']],
  ['People', ['Collaboration', 'Communication', 'Problem solving']],
]

export const CERTS = [
  { name: 'AWS APAC Solutions Architecture Job Simulation', by: 'Forage', date: 'April 2024', text: 'Designed a scalable hosting architecture on Elastic Beanstalk for a client with fast growth and slow response times.' },
  { name: 'Consultant Program', by: 'Accenture', date: 'August 2021', text: 'Project prioritisation, planning, user journey redesign and outcome analysis.' },
  { name: 'Gaming Industry DevOps Webinar', by: 'Hirovired', date: 'December 2023', text: 'How game companies handle many players at once, ship updates quickly with CI/CD, and stay secure and fast.' },
  { name: 'YouTube Content Creation', by: 'Self-driven', date: 'December 2023', text: 'Performance tracking, content strategy and SEO.' },
]

export type Kind = 'AI' | 'Automation' | 'DevOps'
export const MORE: { name: string; icon: string; color: string; kind: Kind[]; text: string; tech: string[]; note?: string }[] = [
  { name: 'YouTube Shorts Automation', icon: 'shorts', color: '#ffd9d2', kind: ['Automation', 'AI'], note: 'Paid freelance work', text: 'A Python pipeline that creates Shorts from scratch, from making the video to uploading it with tags.', tech: ['Python', 'YouTube API'] },
  { name: 'Instagram Reel Automation', icon: 'reels', color: '#ffdfea', kind: ['Automation', 'AI'], note: 'For sale', text: 'Creates, edits, exports and uploads Reels, with AI captions and descriptions, GEO management and scheduling.', tech: ['Python', 'Instagram API', 'AI captions'] },
  { name: 'JARVIS', icon: 'jarvis', color: '#d3ecfb', kind: ['AI'], text: 'A voice-controlled AI assistant for daily tasks, written in Python.', tech: ['Python', 'AI/ML', 'Voice control'] },
  { name: 'AI Chatbot Microservices', icon: 'chat', color: '#cdeee8', kind: ['AI', 'DevOps'], text: 'Deployment of Python generative AI chatbots with automated CI/CD and Docker.', tech: ['Python', 'Docker', 'Jenkins'] },
  { name: 'MERN Stack CI/CD Pipeline', icon: 'pipes', color: '#d9efcf', kind: ['DevOps'], text: 'Pipelines that test, deploy and monitor MERN applications.', tech: ['MongoDB', 'Express.js', 'React', 'Node.js'] },
  { name: 'AWS Cost Optimization', icon: 'cost', color: '#ffe9b3', kind: ['DevOps'], text: 'S3 cost strategies and EC2 management for better use of resources.', tech: ['EC2', 'S3', 'Route 53'] },
  { name: 'Automated Environment Setup', icon: 'button', color: '#e3defb', kind: ['DevOps', 'Automation'], text: 'One-click deployment for development, UAT and production, databases included.', tech: ['Jenkins', 'Automation'] },
  { name: 'MongoDB Monitoring Scripts', icon: 'mongo', color: '#cfeedd', kind: ['DevOps'], text: 'Node.js scripts that watch MongoDB between frontend and backend.', tech: ['Node.js', 'MongoDB'] },
]

export const CALLS = [
  { name: 'Automation Project Chat', text: 'Tell me what you want to automate.', say: 'Bring the most boring task you do. We will plan how a script can do it for you.', link: topmate(1913464), note: 'Popular' },
  { name: '1:1 Mentorship', text: 'DevOps, cloud and career questions.', say: 'Stuck with Docker, Kubernetes or your next career step? Ask me anything.', link: topmate(1913470) },
  { name: 'Resume Review', text: 'Clear feedback on your resume.', say: 'Send your resume first. I will tell you what I would change and why.', link: topmate(1913467) },
  { name: 'Content Creation Discussion', text: 'YouTube, SEO and growing a channel.', say: 'I did this for 7 years and passed 1M views. Let us talk about your channel.', link: topmate(1913469) },
  { name: 'Buying Guide', text: 'Help choosing the right tech to buy.', say: 'Tell me your budget and what you need it for. I will help you choose.', link: topmate(1913465) },
]

/** What each seat can do. Every answer points to something real on this page. */
export const SEATS = [
  {
    role: 'AI-Assisted Developer', pose: 'hire', color: '#ffc21f',
    pitch: 'Give me an idea and I\'ll bring back a working product. AI coding agents give me speed. I decide what is good enough to ship.',
    tools: ['Claude Code', 'Antigravity', 'Codex', 'Python', 'Node.js', 'React', 'Git'],
    needs: [
      { ask: 'Build an MVP', answer: 'I plan the screens first, then build in small steps with Claude Code and Codex. Lakshat, my family reminder app, was built this way and it is live.', proof: 'Try Lakshat', to: '#lakshat' },
      { ask: 'Make something people play with', answer: 'I direct AI tools, Blender and Three.js together. Maplewick Station and this whole page came out of that.', proof: 'Play Maplewick', to: '#maplewick' },
      { ask: 'Automate boring work', answer: 'I build pipelines that run from the first step to the last. Mine writes, renders and uploads a finished video.', proof: 'See the pipeline', to: '#youtube' },
      { ask: 'Trust AI-written code', answer: 'I test it before it ships: 86 tests in Maplewick Station and 33 in Mystic Expedition, plus a bot that plays every level.', proof: 'Try Mystic Expedition', to: '#mystic' },
    ],
  },
  {
    role: 'DevOps Engineer', pose: 'crew', color: '#14a08f',
    pitch: 'I set up environments, automate releases and keep services healthy. I\'ve done it for microservices, MERN apps and AI chatbots.',
    tools: ['Kubernetes', 'Docker', 'Terraform', 'Jenkins', 'GitLab', 'AWS', 'Prometheus', 'Grafana'],
    needs: [
      { ask: 'Set up CI/CD', answer: 'At AIQOD I set up development, UAT and production with Jenkins pipelines, databases included.', proof: 'See my work', to: '#work' },
      { ask: 'Keep services healthy', answer: 'At blkbox.ai I watched services in Prometheus, Grafana and Nagios and caught problems before release.', proof: 'Break my cluster', to: '#cluster' },
      { ask: 'Control the AWS bill', answer: 'I managed EC2, S3 and Route 53 with a focus on storage cost.', proof: 'See my work', to: '#work' },
      { ask: 'Ship AI services', answer: 'I led the deployment of Python services, including generative AI chatbots, across Docker containers.', proof: 'See my work', to: '#work' },
    ],
  },
]
