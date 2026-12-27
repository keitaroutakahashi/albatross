type Props = {
  text: string;
  as?: "h2" | "h3";
};

export const SectionSubtitle = ({ text, as: Heading = "h3" }: Props) => {
  return (
    <Heading className="flex items-center gap-2 py-2 font-bold before:block before:w-1 before:h-5 before:bg-primary before:shrink-0 before:rounded-sm">
      {text}
    </Heading>
  );
};
