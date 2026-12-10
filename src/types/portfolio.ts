export interface ProfileInfo {
  brandName: string;
  brandLogoUrl?: string;
  greeting: string;
  name: string;
  role: string;
  location: string;
  availability: string;
  email: string;
  phone: string;
  website: string;
  linkedin: string;
  github: string;
  twitter?: string;
  facebook?: string;
  instagram?: string;
  showFooterSocials?: boolean;
  headline: string;
  bio: string;
  aboutKicker: string;
  aboutHeadline: string;
  aboutBio: string;
  portraitUrl: string;
  aboutImageUrl?: string;
  achievementImageUrl?: string;
  originalPdfUrl?: string;
}

export interface KeyMetric {
  id: string;
  value: string;
  label: string;
  context: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  employmentType: string;
  badgeText?: string;
  summary: string;
  highlights: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  client: string;
  role: string;
  summary: string;
  outcome: string;
  stack: string[];
  imageUrl?: string;
  liveUrl?: string;
  repoUrl?: string;
  featured?: boolean;
}

export interface SkillMeter {
  id: string;
  name: string;
  level: number;
  category: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  period: string;
  honors?: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  title: string;
  organization: string;
  phone: string;
}

export interface PersonalDetails {
  fatherName: string;
  motherName: string;
  presentAddress: string;
  permanentAddress: string;
  dateOfBirth: string;
  nationality: string;
  religion: string;
  maritalStatus: string;
  bloodGroup: string;
  height: string;
}

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
  company: string;
}

export interface PortfolioData {
  profile: ProfileInfo;
  metrics: KeyMetric[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skillMeters: SkillMeter[];
  skills: SkillGroup[];
  education: EducationItem[];
  certifications: CertificationItem[];
  languages?: string[];
  qualities?: string[];
  references?: ReferenceItem[];
  personalInfo?: PersonalDetails;
  testimonial?: TestimonialItem;
}
