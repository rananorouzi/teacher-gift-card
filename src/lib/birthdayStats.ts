export type BirthdayStat = {
  label: string;
  value: string;
  hint: string;
};

export function getBirthdayStats(wallCount: number, loading: boolean): BirthdayStat[] {
  return [
    {
      label: "Viestejä seinällä",
      value: loading ? "…" : String(wallCount),
      hint: "Fiilis skaalautuu tän mukana.",
    },
    {
      label: "Opettajan karisma",
      value: "11/10",
      hint: "Laskettu tieteellisesti (about).",
    },
    {
      label: "Tunnelman taso",
      value: "Korkea",
      hint: "Hymyilet varmaan lukies tätä.",
    },
  ];
}
