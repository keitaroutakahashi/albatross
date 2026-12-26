type Props = {
  title: string;
  subtitle: string;
  /** 紺の背景に置くか */
  onDark?: boolean;
};

export const SectionTitle = ({ title, subtitle, onDark = false }: Props) => (
  <div className="flex items-center gap-x-3">
    <span className="h-px flex-1 bg-linear-to-r from-transparent to-secondary" />
    <h2 className="text-center">
      <span
        className={`block font-(family-name:--font-roboto) text-3xl font-black tracking-widest ${onDark ? "text-white" : "text-primary"}`}
      >
        {title}
      </span>
      <span className="block text-xs font-bold tracking-widest text-secondary">
        {subtitle}
      </span>
    </h2>
    <span className="h-px flex-1 bg-linear-to-l from-transparent to-secondary" />
  </div>
);
