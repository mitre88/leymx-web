import type { Block } from "@/lib/laws";

/** "I.", "II.-", "a)", "1.", "A." at the start of a paragraph: the number of a fraction or clause. */
const marker = /^((?:[IVXLCDM]+|\d{1,3})\s?(?:\.\s?-?|-|\))|[a-zñ]\)|[A-Z]\)|[A-Z]\.(?=\s[A-ZÁÉÍÓÚ¿(]))\s+/;

function Paragraph({ text }: { text: string }) {
  const found = text.match(marker);
  if (!found) return <p>{text}</p>;
  return (
    <p className="clause">
      <span className="clause-mark">{found[1].trim()}</span>
      {text.slice(found[0].length)}
    </p>
  );
}

/** The text of an article as published, with its amendment notes set apart. */
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.t === "p") {
      out.push(<Paragraph key={i} text={block.x} />);
    } else if (block.t === "n") {
      out.push(
        <p key={i} className="note">
          {block.x}
        </p>
      );
    } else {
      const rows: string[][] = [];
      const start = i;
      while (i < blocks.length && blocks[i].t === "r") rows.push(blocks[i++].x as string[]);
      i--;
      out.push(
        <div key={start} className="table-wrap" tabIndex={0} role="group" aria-label="Tabla del artículo">
          <table>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
  return <div className="reader">{out}</div>;
}
