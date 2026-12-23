"use client";

import Image from "next/image";
import { useState } from "react";

type GalleryImage = { url: string; publicId: string };

export function ProductGallery({
  images,
  productName,
}: {
  images: GalleryImage[];
  productName: string;
}) {
  const [selected, setSelected] = useState(0);
  const currentImage = images[selected];

  return (
    <div className="store-gallery">
      <div className="store-gallery-main">
        {currentImage ? (
          <Image
            alt={`${productName} - view ${selected + 1}`}
            fill
            preload
            sizes="(max-width: 800px) 100vw, 55vw"
            src={currentImage.url}
          />
        ) : (
          <span className="store-image-empty">Image coming soon</span>
        )}
      </div>
      {images.length > 1 ? (
        <fieldset className="store-gallery-thumbnails">
          <legend className="store-visually-hidden">Product images</legend>
          {images.map((image, index) => (
            <button
              aria-label={`Show image ${index + 1} of ${images.length}`}
              aria-pressed={selected === index}
              className={`store-gallery-thumbnail${selected === index ? " is-selected" : ""}`}
              key={image.publicId}
              onClick={() => setSelected(index)}
              type="button"
            >
              <Image alt="" fill quality={75} sizes="96px" src={image.url} />
            </button>
          ))}
        </fieldset>
      ) : null}
    </div>
  );
}
