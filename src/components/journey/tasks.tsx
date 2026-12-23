import {
  addTaskAction,
  removeTaskAction,
  toggleTaskAction,
} from '@/app/[locale]/routes/[slug]/journey/actions'
import { buttonClass, inputClass } from '@/components/ui'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { JourneyTaskView } from '@/server/journeys/read'

/** Private tasks, for one stage when `stepId` is given and for the whole journey otherwise. */
export function Tasks({
  tasks,
  journeyId,
  stepId,
  slug,
  dictionary: t,
}: {
  tasks: readonly JourneyTaskView[]
  journeyId: string
  stepId?: string
  slug: string
  dictionary: Dictionary
}) {
  return (
    <section>
      <h3 className="text-body font-semibold text-ink-900">{t.journey.tasksTitle}</h3>

      {tasks.length === 0 ? null : (
        <ul className="mt-1 divide-y divide-hairline">
          {tasks.map((task) => {
            const done = task.doneAt !== null
            return (
              <li key={task.id} className="flex items-start gap-1">
                <form action={toggleTaskAction} className="-ml-3 shrink-0">
                  <input type="hidden" name="taskId" value={task.id} />
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="done" value={done ? 'no' : 'yes'} />
                  <button
                    type="submit"
                    aria-label={task.label}
                    aria-pressed={done}
                    className="vx-press group flex size-11 items-center justify-center rounded-control"
                  >
                    <span
                      style={{
                        borderRadius: 'calc(var(--radius-control) - 0.375rem)',
                      }}
                      className={`flex size-5 items-center justify-center border-2 transition-colors ${done ? 'border-brand-700 bg-brand-700 text-surface' : 'border-control bg-surface text-transparent group-hover:border-brand-700 group-hover:text-brand-700'}`}
                    >
                      <Check />
                    </span>
                  </button>
                </form>
                <span
                  className={`min-w-0 flex-1 py-2.5 text-body wrap-break-word ${done ? 'text-ink-500 line-through' : 'text-ink-900'}`}
                >
                  {task.label}
                </span>
                <form action={removeTaskAction} className="shrink-0">
                  <input type="hidden" name="taskId" value={task.id} />
                  <input type="hidden" name="slug" value={slug} />
                  <button
                    type="submit"
                    aria-label={`${t.journey.removeTask}: ${task.label}`}
                    className="vx-press min-h-11 rounded-control px-2 text-meta text-ink-500 hover:text-ink-900 hover:underline"
                  >
                    {t.journey.removeTask}
                  </button>
                </form>
              </li>
            )
          })}
        </ul>
      )}

      <form action={addTaskAction} className="mt-2 flex items-end gap-2">
        <input type="hidden" name="journeyId" value={journeyId} />
        <input type="hidden" name="slug" value={slug} />
        {stepId === undefined ? null : <input type="hidden" name="stepId" value={stepId} />}
        <input
          type="text"
          name="label"
          required
          aria-label={t.journey.newTask}
          placeholder={t.journey.newTask}
          className={inputClass('default', 'min-w-0 flex-1')}
        />
        <button
          type="submit"
          className={buttonClass('secondary', {
            className: 'vx-press shrink-0',
          })}
        >
          {t.journey.addTask}
        </button>
      </form>
    </section>
  )
}

export function Check() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3 8.5 3.2 3L13 4.5" />
    </svg>
  )
}
