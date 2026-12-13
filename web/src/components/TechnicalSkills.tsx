import { Fragment } from 'react';
import type { SkillDiscipline } from '../types/portfolio';

interface TechnicalSkillsProps {
  skills: SkillDiscipline[];
}

export function TechnicalSkills({ skills }: TechnicalSkillsProps) {
  return (
    <section id="skills" className="mx-auto max-w-[1280px] px-6 md:px-20 pt-[54px] pb-[50px] flex flex-col gap-6">
      <div className="flex flex-col gap-[7px]">
        <span className="font-mono text-[12px] leading-[16px] text-[#D3FA83]">
          04 / TOOLKIT
        </span>
        <h2 className="text-[34px] md:text-[41px] font-semibold leading-[1.17] tracking-[-0.0439em] text-[#F0F3EF]">
          Technical skills
        </h2>
        <p className="text-[15px] font-normal leading-[24px] text-[#ADB8C0]">
          Methods and tools I use to build, evaluate, and document AI systems.
        </p>
      </div>

      <div className="rounded-[10px] border border-[#303945] bg-[#151B23] overflow-hidden">
        {skills.map((skill, idx) => (
          <Fragment key={skill.index}>
            {idx > 0 && <div className="h-px w-full bg-[#303945]" />}
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-5 px-[22px] py-[14px]">
              <span className="font-mono text-[12px] leading-[18px] text-[#D3FA83] shrink-0">
                {skill.index}
              </span>
              <span className="md:w-[253px] shrink-0 text-[15px] font-semibold leading-[22px] text-[#F0F3EF]">
                {skill.discipline}
              </span>
              <span className="text-[14px] font-normal leading-[21px] text-[#ADB8C0]">
                {skill.items}
              </span>
            </div>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
