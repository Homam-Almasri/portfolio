let avif = true;

/** On a slow line the picture that is seen first has the line to itself; the others wait for it here. */
let ahead: Promise<unknown> = Promise.resolve();
export const goFirst = (picture: Promise<unknown>) => void (ahead = picture);
export const afterFirst = () => ahead;

/** The first of these files that this browser can read, decoded away from the page's own thread so that nothing stutters. */
export async function loadPicture(urls: string[], cut = false, first = false): Promise<ImageBitmap | HTMLImageElement | null> {
  for (const url of urls) {
    const light = url.endsWith(".avif");
    if (light && !avif) continue;
    try {
      const blob = await (await fetch(url, { priority: first ? "high" : "auto" })).blob();
      return await createImageBitmap(blob, { premultiplyAlpha: cut ? "premultiply" : "none", colorSpaceConversion: "none" });
    } catch {
      if (light) {
        avif = false;
        continue;
      }
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    }
  }
  return null;
}
