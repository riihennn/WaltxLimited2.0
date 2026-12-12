import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WorkDetailClient from "@/components/work/WorkDetailClient";
import { projects } from "@/data/siteData";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return { title: "Platform Not Found | WaltX Limited" };
  return {
    title: `${project.title} | WaltX Limited — UAE Leisure`,
    description: project.subTitle.replace(/<[^>]*>/g, " ").trim(),
  };
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const idx = projects.findIndex((p) => p.slug === slug);
  if (idx === -1) notFound();

  const project = projects[idx];
  const prevProject = idx > 0 ? projects[idx - 1] : null;
  const nextProject = idx < projects.length - 1 ? projects[idx + 1] : null;

  return (
    <main>
      <WorkDetailClient
        project={project}
        prevProject={prevProject}
        nextProject={nextProject}
      />
    </main>
  );
}
