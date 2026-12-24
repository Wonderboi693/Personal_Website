import type { SkillDiscipline } from '../types/portfolio';

interface TechnicalSkillsProps {
  skills: SkillDiscipline[];
}

const INDEX_ACCENTS = [
  'text-slate-blue',
  'text-lavender-ink',
  'text-sage-ink',
] as const;

export function TechnicalSkills({ skills }: TechnicalSkillsProps) {
  return (
    <section
      id="skills"
      className="mx-auto max-w-[1140px] px-5 py-12 md:px-10 md:py-16 flex flex-col gap-7"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.06em] text-slate-blue">
          <span>04 / STACK</span>
          <span className="h-px w-8 bg-pastel" aria-hidden="true" />
        </div>
        <h2 className="font-display text-[34px] md:text-[42px] font-medium leading-[1.1] tracking-[-0.025em] text-ink">
          Technical stack
        </h2>
      </div>

      <div className="paper-surface divide-y divide-hairline rounded-[6px] overflow-hidden">
        {skills.map((skill, idx) => (
          <div
            key={skill.index}
            className="grid grid-cols-1 gap-2 px-5 py-5 md:grid-cols-[44px_230px_minmax(0,1fr)] md:items-baseline md:gap-6 md:px-8 hover:bg-white/60 transition-colors"
          >
            <span
              className={`font-mono text-[12px] font-medium ${
                INDEX_ACCENTS[idx % INDEX_ACCENTS.length]
              }`}
            >
              {skill.index}
            </span>
            <span className="font-display text-[19px] font-medium text-ink">
              {skill.discipline}
            </span>
            <span className="font-mono text-[13px] leading-[1.7] text-ink-body">
              {skill.items}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
