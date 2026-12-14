import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { fallbackUrl, imageSrcSet, imageUrl, isDirectSource, ratioClasses } from '../lib/images'

/**
 * Image-first placeholder. Renders a 32px blurred layer, then a responsive
 * Unsplash image. If Unsplash is unreachable it falls back to Picsum once.
 */
export default function SmartImage({
  id,
  alt,
  ratio = '4/5',
  sizes = '(min-width: 1200px) 33vw, (min-width: 768px) 50vw, 100vw',
  priority = false,
  className = '',
  imgClassName = '',
  grayscale = false,
  hero = false,
  cursor = true,
  widthHint = 1200,
  bgClass = 'bg-fill',
  onClick,
  ...rest
}) {
  const imgRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dead, setDead] = useState(false)

  useEffect(() => {
    if (imgRef.current?.complete) setLoaded(true)
  }, [])

  if (!id) return null

  const direct = isDirectSource(id)
  const src = failed && !direct ? fallbackUrl(id, ratio, widthHint) : imageUrl(id, widthHint)
  const srcSet = failed || direct ? undefined : imageSrcSet(id)
  const lowRes = direct ? undefined : imageUrl(id, 32, 20)

  return (
    <div
      className={clsx('relative overflow-hidden', bgClass, ratioClasses[ratio], className)}
      data-cursor={cursor ? 'view' : undefined}
      data-hero-media={hero ? '' : undefined}
      onClick={onClick}
      {...rest}
    >
      {lowRes && !failed && !loaded && (
        <img
          src={lowRes}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
        />
      )}
      {!dead && (
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchpriority={priority ? 'high' : undefined}
          decoding="async"
          draggable="false"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (direct) setDead(true)
            else if (!failed) setFailed(true)
            else setDead(true)
          }}
          className={clsx(
            'absolute inset-0 h-full w-full select-none object-cover transition-[opacity,transform] duration-500 ease-editorial',
            grayscale && 'grayscale',
            loaded ? 'opacity-100' : 'opacity-0',
            imgClassName
          )}
        />
      )}
    </div>
  )
}
