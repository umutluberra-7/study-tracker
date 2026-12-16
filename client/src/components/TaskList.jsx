import { Link } from 'react-router';

export default function TaskList({
  tasks,
  onStatusChange,
  onDelete,
  busy,
}) {
  if (tasks.length === 0) {
    return <p className="muted">No tasks found.</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id} className="task-item">
          <strong>{task.title}</strong>

          {task.course && (
            <Link to={`/courses/${task.course.id}`}>
              {task.course.code}: {task.course.name}
            </Link>
          )}

          <span>
            Due: {task.dueDate
              ? task.dueDate.slice(0, 10)
              : 'No due date'}
          </span>

          <select
            aria-label={`Status of ${task.title}`}
            value={task.status}
            disabled={busy}
            onChange={(e) =>
              onStatusChange(task.id, e.target.value)
            }
          >
            <option value="todo">Todo</option>
            <option value="doing">Doing</option>
            <option value="done">Done</option>
          </select>

          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(task.id)}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
