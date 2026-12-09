interface SideProjectCandidate {
  title: string;
  featured: boolean;
  /** The CV company whose role already presents this project. */
  cvRole?: string;
}

/**
 * The CV's side projects: visible projects in Projects order (featured first), minus those
 * a CV role already presents. A `cvRole` that names no listed company fails the build.
 */
export function selectSideProjects<Project extends SideProjectCandidate>(
  projects: readonly Project[],
  companies: readonly string[],
): Project[] {
  const unknown = projects.filter(({ cvRole }) => cvRole && !companies.includes(cvRole));
  if (unknown.length > 0) {
    const names = unknown.map(({ title, cvRole }) => `"${title}" (${cvRole})`).join(', ');
    throw new Error(`Project cvRole must name a CV company: ${names}.`);
  }
  return projects
    .filter(({ cvRole }) => !cvRole)
    .sort((a, b) => Number(b.featured) - Number(a.featured));
}
