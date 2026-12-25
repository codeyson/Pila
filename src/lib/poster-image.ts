/**
 * Paints the QR poster on the page into a PNG, for phones without a printer.
 * It copies what the browser laid out (text, drawings and rules), so the image
 * always matches the printed poster. No library, and nothing leaves the phone.
 */
const WIDTH = 1240; // A4 at 150 dpi

export async function posterImage(sheet: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  const box = sheet.getBoundingClientRect();
  const scale = WIDTH / box.width;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = Math.round(box.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.fillStyle = getComputedStyle(sheet).backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.translate(-box.left, -box.top);

  for (const element of sheet.querySelectorAll<HTMLElement>(":not(svg *)")) {
    if (element instanceof SVGSVGElement) await paintSvg(ctx, element, scale);
    else paintRules(ctx, element);
  }
  const texts = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) paintText(ctx, texts.currentNode as Text);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/png"),
  );
}

function paintRules(ctx: CanvasRenderingContext2D, element: HTMLElement) {
  const style = getComputedStyle(element);
  const top = parseFloat(style.borderTopWidth);
  const bottom = parseFloat(style.borderBottomWidth);
  if (!top && !bottom) return;
  const box = element.getBoundingClientRect();
  ctx.fillStyle = style.borderTopColor;
  ctx.fillRect(box.left, box.top, box.width, top);
  ctx.fillStyle = style.borderBottomColor;
  ctx.fillRect(box.left, box.bottom - bottom, box.width, bottom);
}

async function paintSvg(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, scale: number) {
  const box = svg.getBoundingClientRect();
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(box.width * scale));
  copy.setAttribute("height", String(box.height * scale));
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  ctx.drawImage(image, box.left, box.top, box.width, box.height);
}

/** Draws a text node line by line, where the browser broke it. */
function paintText(ctx: CanvasRenderingContext2D, node: Text) {
  const style = getComputedStyle(node.parentElement!);
  const size = parseFloat(style.fontSize);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.textBaseline = "alphabetic";
  // Safari before 18.4 has no letterSpacing here, so each line is fitted to its real width below.
  if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;

  const lines: { text: string; box: DOMRect }[] = [];
  const range = document.createRange();
  const text = node.data;
  for (let i = 0; i < text.length; i++) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const box = range.getBoundingClientRect();
    if (!box.width) continue; // Collapsed spaces.
    const line = lines.at(-1);
    if (line && Math.abs(line.box.top - box.top) < size / 2) {
      line.text += text[i];
      line.box = new DOMRect(line.box.left, line.box.top, box.right - line.box.left, line.box.height);
    } else lines.push({ text: text[i], box });
  }
  for (const { text: words, box } of lines) {
    const metrics = ctx.measureText(words);
    const ascent = metrics.fontBoundingBoxAscent;
    const baseline = box.top + (box.height - ascent - metrics.fontBoundingBoxDescent) / 2 + ascent;
    ctx.fillText(words, box.left, baseline, box.width + 1);
  }
}
