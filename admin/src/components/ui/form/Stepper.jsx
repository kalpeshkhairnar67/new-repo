export const Stepper = ({steps, cur}) => (
  <div className="mb-6 flex gap-2 text-xs">
    {steps.map((s, i) => (
      <div
        key={s}
        className={`flex-1 border-b-2 pb-2 ${i === cur ? 'border-primary font-semibold text-primary' : i < cur ? 'border-accent text-accent' : 'border-gray-200 text-gray-400'}`}
      >
        {i + 1}. {s}
      </div>
    ))}
  </div>
)
