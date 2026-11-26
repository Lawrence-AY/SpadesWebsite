import images from './image-manifest.js';

export function responsiveImage(source, alt, sizes) {
  const image = images[source];
  const preferred = image.variants.find(item => item.width >= 800) || image.variants.at(-1);
  return `<img src="${preferred.path}" srcset="${image.variants.map(item => `${item.path} ${item.width}w`).join(', ')}" sizes="${sizes}" width="${image.width}" height="${image.height}" alt="${alt}" loading="lazy" decoding="async">`;
}
