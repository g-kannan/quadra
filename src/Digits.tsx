// DM Sans digits vary in width, so a running clock would shift about. Give
// each digit the same space.
export default function Digits({ value }: { value: string }) {
  return [...value].map((character, index) => (
    <span key={index} className={/\d/.test(character) ? "digit" : undefined}>
      {character}
    </span>
  ));
}
