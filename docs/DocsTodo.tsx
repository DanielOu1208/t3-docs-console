import { DocsIcon } from "./DocsIcon";
import { useDocsStore } from "./docsStore";

/** The agent's to-do list as a small card. It shows the current task until you open it. */
export function DocsTodo() {
  const plan = useDocsStore((state) => state.stage?.plan);
  const open = useDocsStore((state) => state.todoOpen);
  const toggle = useDocsStore((state) => state.toggleTodo);
  const current =
    plan?.steps.find((step) => step.status === "running") ??
    plan?.steps.find((step) => step.status === "pending");
  // A finished list stays in the thread until the agent writes another one.
  if (plan == null || current === undefined) return null;
  const done = plan.steps.filter((step) => step.status === "completed").length;
  return (
    <div role="group" aria-label="To-do list" className="docs-card docs-todo">
      <button type="button" aria-expanded={open} data-scroll-anchor-ignore onClick={toggle}>
        <DocsIcon name="checklist" />
        <b>
          {done} of {plan.steps.length} done
        </b>
        <DocsIcon name={open ? "keyboard_arrow_up" : "keyboard_arrow_down"} />
        {open ? null : <span dir="auto">{current.text}</span>}
      </button>
      {open ? (
        <ul>
          {plan.steps.map((step) => (
            <li key={step.id} data-state={step.status}>
              <DocsIcon
                name={step.status === "completed" ? "check_box" : "check_box_outline_blank"}
              />
              <span dir="auto">{step.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
