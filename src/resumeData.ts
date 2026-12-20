// Full-time career start (July 2022). Years of experience derive from this so the summary never goes stale.
const CAREER_START = new Date(2022, 6, 1);
const yearsOfExperience = (() => {
  const months = (new Date().getFullYear() - CAREER_START.getFullYear()) * 12 + (new Date().getMonth() - CAREER_START.getMonth());
  const halfYears = Math.floor(months / 6) / 2;
  return `${halfYears}`;
})();

export const resumeData = {
  personalInfo: {
    name: "SRIJITH BHARADWAJ D",
    displayName: "Srijith Bharadwaj D",
    title: "Software Engineer",
    headline: "I build search platforms, data pipelines and mobile apps that scale.",
    currentCompany: "Databahn",
    yearsOfExperience,
    location: "Trichy, Tamil Nadu",
    city: "Trichy, India",
    phone: "8754113045",
    email: "srijithbharadwajd@gmail.com",
    linkedin: "http://www.linkedin.com/in/srijith-bharadwaj-d",
    summary: `Software Engineer with over ${yearsOfExperience} years of experience building scalable data platforms, mobile apps and web applications. Currently at Databahn, building AI-powered log search and real-time anomaly detection for security data pipelines. Previously at Swiggy, where I architected retail mobile platforms in React Native and migrated legacy systems to Golang microservices.`
  },
  // Rough share of day-to-day code, largest first. Drives the Toolkit bar and its 3D chart.
  languages: [
    { name: "Go", percent: 40 },
    { name: "JavaScript", percent: 20 },
    { name: "Java", percent: 20 },
    { name: "TypeScript", percent: 15 },
    { name: "C++", percent: 5 },
  ],
  skills: {
    languages: ["JavaScript (ES6+)", "Golang", "TypeScript", "Java", "C/C++"],
    mobileFrontend: ["React Native", "Expo", "React.js", "Redux"],
    backend: ["Microservices Architecture", "Event-Driven Pipelines", "Quarkus", "gRPC", "REST APIs"],
    dataSecurity: ["LLM-Powered Search", "Anomaly Detection", "SIEM", "SOAR", "Microsoft Sentinel", "Amazon Security Lake"],
    databasesMessaging: ["Postgres", "MySQL", "MongoDB", "Redis", "Kafka"],
    toolsCloud: ["AWS (S3)", "Azure Blob Storage", "Git", "Docker", "Jira"]
  },
  experience: [
    {
      company: "Databahn",
      role: "Software Engineer 2",
      period: "May 2026 – Present",
      techStack: ["Apache Kafka", "LLMs", "AWS S3", "Azure Blob", "Microsoft Sentinel", "Amazon Security Lake", "SIEM", "SOAR"],
      achievements: [
        {
          team: "Search",
          title: "Unified Log Search Platform",
          description: "Built a log search platform from scratch that brings querying across S3, Azure Blob, Microsoft Sentinel and Amazon Security Lake into a single interface."
        },
        {
          team: "Search",
          title: "AI Query Layer",
          description: "Built an LLM-driven query layer that lets users search diverse customer datasets in natural language instead of writing source-specific queries."
        },
        {
          team: "Search",
          title: "Schema Inference & Secret Validation",
          description: "Developed schema inference and secret validation so heterogeneous data sources are mapped automatically and connected securely."
        },
        {
          team: "Search",
          title: "Event-Driven Pipelines",
          description: "Engineered scalable, event-driven Kafka pipelines that process high-throughput streams and enrich metadata catalogs in real time."
        },
        {
          team: "QuickSignals",
          title: "Pre-SIEM Anomaly Detection",
          description: "Developed a mechanism that detects anomalies in data flowing through the pipeline before it reaches the SIEM, so issues surface earlier."
        },
        {
          team: "QuickSignals",
          title: "SOAR Dispatcher",
          description: "Engineered a scalable SOAR dispatcher that responds to detected anomalies by triggering alerts, launching workflows or opening cases."
        }
      ]
    },
    {
      company: "Swiggy",
      role: "Software Engineer 1",
      period: "April 2024 – April 2026",
      techStack: ["React Native", "Expo", "Golang", "Quarkus", "Kafka", "Redis", "SQL"],
      achievements: [
        {
          title: "Tezz (Retailer App)",
          description: "Played a pivotal role in developing Tezz from scratch, a mobile application dedicated to retailers. Laid the architectural foundation in React Native, establishing the project structure, navigation patterns, and core component library."
        },
        {
          title: "Assure Project",
          description: "Contributed as a key developer for Assure, ensuring high-quality feature delivery and system reliability for stakeholders."
        },
        {
          title: "Systems Migration",
          description: "Migrated legacy monolithic systems to a scalable Golang and Quarkus-based microservices architecture, improving system maintainability."
        },
        {
          title: "Performance Optimization",
          description: "Optimized complex SQL queries, achieving a 40% reduction in API response time."
        },
        {
          title: "Real-time Data",
          description: "Leveraged Kafka and Redis to handle high-throughput messaging and caching for low-latency performance."
        }
      ]
    },
    {
      company: "Swiggy",
      role: "Associate Software Dev Engineer",
      period: "July 2022 – March 2024",
      techStack: ["React.js", "TypeScript", "Redux", "HTML/CSS"],
      achievements: [
        {
          title: "UI Development",
          description: "Developed multiple front-end projects using React.js, focusing on building responsive and user-centric interfaces."
        },
        {
          title: "Cross-Functional Collaboration",
          description: "Partnered with product and design teams to translate business requirements into technical specifications."
        }
      ]
    },
    {
      company: "Lynk Logistics (acquired by Swiggy)",
      role: "Software Developer Intern",
      period: "Feb 2022 – Jun 2022",
      techStack: ["React.js", "Golang", "Microservices", "MongoDB"],
      achievements: [
        {
          title: "On-Demand Logistics Platform",
          description: "Built an online vehicle booking platform for house-shifting and delivery needs."
        },
        {
          title: "Tech Stack",
          description: "Implemented a React.js frontend and Golang microservices backend with MongoDB for order management."
        }
      ]
    }
  ],
  education: {
    degree: "Bachelor of Technology in Information & Communication Technology",
    institution: "SASTRA Deemed University, Thanjavur",
    gpa: "8.25/10",
    timeline: "July 2018 – May 2022",
    publications: "Published two research papers on Physical Activity Adherence and Personalized Advisory Systems."
  }
};
