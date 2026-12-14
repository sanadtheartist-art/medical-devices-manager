export function PageIntro({ title, text }: { title: string; text: string }) {
  return (
    <header className="page-intro">
      <h2>{title}</h2>
      <p>{text}</p>
    </header>
  );
}
