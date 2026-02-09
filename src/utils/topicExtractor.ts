import type { Project } from '@/data/mockData';

const CATEGORY_RULES: Array<{ category: string; keywords: string[] }> = [
  { category: 'Strategy', keywords: ['strategie', 'roadmap', 'workshop'] },
  { category: 'Creative/Concept', keywords: ['konzept', 'concept', 'creative', 'campaign'] },
  { category: 'Production/Execution', keywords: ['produktion', 'execution', 'rollout'] },
  { category: 'Audit/Assessment', keywords: ['analyse', 'audit', 'review'] },
  { category: 'Pilot/Test', keywords: ['test', 'pilot', 'proof'] },
];

export const categorizeProject = (title: string): string => {
  const normalized = title.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((keyword) => normalized.includes(keyword))) {
      return rule.category;
    }
  }
  return 'General';
};

export const getCategoryList = (projects: Project[]): string[] => {
  const categories = new Set<string>();
  projects.forEach((project) => categories.add(categorizeProject(project.jobname)));
  return Array.from(categories);
};
