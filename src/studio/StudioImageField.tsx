import { ImageIcon } from 'lucide-react'
import { useEffect, useState, type Ref } from 'react'
import styles from './Studio.module.css'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const imageLimit = 2 * 1024 * 1024

export function readImage(image: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(image)
  })
}

export function StudioImageField({ name, label, image, onPreview, required, inputRef }: {
  name: string
  label: string
  image?: string
  onPreview: (url: string) => void
  required?: boolean
  inputRef?: Ref<HTMLInputElement>
}) {
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    onPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file, onPreview])

  return <div className={styles.imagePicker} data-avatar={name === 'authorImage' || undefined}>
    <div className={styles.imageThumb} aria-hidden="true">
      {image ? <img src={image} alt="" /> : <ImageIcon size={24} strokeWidth={1.5} />}
    </div>
    <div className={styles.imagePickerCopy}>
      <p className={file ? styles.imageFileName : styles.hint} title={file?.name}>{file?.name ?? (image ? 'Image attached' : 'JPEG, PNG or WebP up to 2 MB')}</p>
      <label className={styles.imagePickButton}>
        <span>{image ? 'Replace image' : 'Choose image'}</span>
        <input ref={inputRef} className={styles.visuallyHidden} name={name} aria-label={label} type="file" required={required} accept={imageTypes.join(',')} onChange={event => {
          const selected = event.target.files?.[0]
          const invalid = selected && (selected.size > imageLimit || !imageTypes.includes(selected.type))
          const message = invalid ? 'Choose a JPEG, PNG or WebP up to 2 MB.' : ''
          event.target.setCustomValidity(message)
          setError(message)
          if (!invalid) {
            if (!selected) onPreview('')
            setFile(selected)
          }
        }} />
      </label>
      {error && <p role="alert" className={styles.hint}>{error}</p>}
    </div>
  </div>
}

