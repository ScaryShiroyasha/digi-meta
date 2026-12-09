/**
 * Control segmentado: un grupo de opciones excluyentes (como radios) con
 * aspecto de botones. Usa <input type="radio"> de verdad, así que funciona
 * con teclado (flechas) y con lectores de pantalla sin código extra.
 */
interface SegmentedProps<T extends string> {
  name: string
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

export function Segmented<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
  className = '',
}: SegmentedProps<T>) {
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className="sr-only">{label}</legend>
      <div className="inline-flex rounded-md border border-linea-2 p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative cursor-pointer rounded-[4px] px-3 py-1.5 text-sm text-tinta-2 transition-colors hover:text-tinta has-[:checked]:bg-acento has-[:checked]:font-semibold has-[:checked]:text-noche has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-acento has-[:focus-visible]:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
