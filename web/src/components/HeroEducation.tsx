import type { EducationConfig, ProfileConfig } from '../types/portfolio';

interface HeroEducationProps {
  profile: ProfileConfig;
  education: EducationConfig;
}

export function HeroEducation({ profile, education }: HeroEducationProps) {
  return (
    <section id="overview" className="mx-auto max-w-[1280px] px-6 md:px-20 pt-[63px] pb-[58px]">
      <div className="flex flex-col lg:flex-row lg:items-center gap-10 lg:gap-[58px]">
        {/* Left: Personal summary */}
        <div className="flex-1 flex flex-col gap-[17px]">
          <span className="font-mono text-[13px] leading-[17px] text-[#D3FA83] tracking-wide">
            {profile.eyebrow}
          </span>
          <h1 className="text-[48px] sm:text-[60px] lg:text-[70px] font-semibold leading-[1.03] tracking-[-0.0571em] text-[#F0F3EF]">
            {profile.name}
          </h1>
          <p className="text-[21px] sm:text-[23px] font-semibold leading-[30px] text-[#F0F3EF]">
            {profile.role}
          </p>
          <p className="text-[17px] font-normal leading-[27px] text-[#ADB8C0] max-w-[650px]">
            {profile.summary}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-[6px] bg-[#D3FA83] px-[15px] py-[12px] text-[13px] font-semibold leading-[17px] text-[#10151C] hover:brightness-95 transition"
            >
              <span>{profile.primary_cta}</span>
              <span>↓</span>
            </a>
            <a
              href="#skills"
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#303945] px-[15px] py-[12px] text-[13px] font-normal leading-[17px] text-[#F0F3EF] hover:border-[#ADB8C0] transition"
            >
              <span>{profile.secondary_cta}</span>
              <span>↓</span>
            </a>
          </div>
        </div>

        {/* Right: Education card */}
        <aside
          id="education"
          className="w-full lg:w-[366px] shrink-0 rounded-[10px] border border-[#303945] bg-[#151B23] p-6 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-[12px] leading-[16px] text-[#D3FA83]">
              {education.eyebrow}
            </span>
            <h2 className="text-[29px] font-semibold leading-[37px] text-[#F0F3EF]">
              {education.title}
            </h2>
          </div>

          <div className="h-px w-full bg-[#303945]" />

          <div className="flex flex-col gap-[5px]">
            <h3 className="text-[17px] font-semibold leading-[23px] text-[#F0F3EF]">
              {education.degree}
            </h3>
            <p className="text-[15px] font-normal leading-[22px] text-[#ADB8C0]">
              {education.institution}
            </p>
            <p className="font-mono text-[12px] leading-[18px] text-[#ADB8C0]">
              {education.period}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
