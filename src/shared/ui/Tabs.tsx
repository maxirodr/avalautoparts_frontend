import { useId, type ReactNode } from 'react'
import { Button } from './Button'
import './tabs.css'

export interface Tab<TValue extends string> {
  value: TValue
  label: string
}

interface TabsProps<TValue extends string> {
  label: string
  tabs: readonly Tab<TValue>[]
  value: TValue
  onChange: (value: TValue) => void
  /** Lo que se ve en la solapa elegida. */
  children: ReactNode
}

/** Solapas grandes, a un toque: cada parte de una tarea sin bajar con el dedo. */
export function Tabs<TValue extends string>(props: TabsProps<TValue>) {
  const { label, tabs, value, onChange, children } = props
  const id = useId()
  return (
    <div className="tabs">
      <div className="tabs__list" role="tablist" aria-label={label}>
        {tabs.map((tab) => (
          <Button
            key={tab.value}
            role="tab"
            id={`${id}-${tab.value}`}
            className="tabs__tab"
            aria-selected={tab.value === value}
            aria-controls={`${id}-panel`}
            onClick={() => {
              onChange(tab.value)
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>
      <div
        className="tabs__panel"
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${value}`}
      >
        {children}
      </div>
    </div>
  )
}
